import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import { tubeW, type ModelKit, type V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { tilted } from '../../../stable';
import { splashWater } from '../../../buildingWater';
import { P0, P1, P2, cloth, dark } from '../kit';
import { adze, basket, chips, cocoLamp, cocotier, facet, fern, gourd, hen, lash, log, palmRoof, pig, smokeAt, soil, stone, tapaBand, torch, up } from '../pieces';
import { sheet } from './well';

/**
 * La pierre des Mahina (1 × 1) façon maquette (lots 12a et 13j, 24 et 25 déc. 2026), âges 0 à 2.
 * - Les Premiers Rivages, le pierrier aux herminettes : un orgue de basalte en éventail. On décolle une colonne au levier, et
 *   celui qui s'y pend a les pieds en l'air. Devant, le maître tailleur assis dans ses éclats, et ses lames rangées de la plus
 *   petite à la plus grande, haute comme un homme. L'enfant s'est coiffé d'un panier contre les éclats.
 * - L'Âge des Récifs, les dominos : on avait dressé les colonnes de basalte l'une à côté de l'autre, bien rangées. Quelqu'un
 *   s'est appuyé sur la première. Au bout de la rangée, le maître dort contre la dernière. Un tailleur, le dos tourné, en met
 *   une autre bien d'aplomb.
 * - L'Âge des Grands Voyages, la carrière de corail : une dalle blanche découpée en damier, l'eau du lagon monte dans les trous
 *   et les enfants y plongent. La chèvre liée de noir et de rouge soulève un bloc, un homme debout dessus. On taille les frises,
 *   le four à chaux brûle à ciel ouvert, et le cochon noir est à moitié blanc de chaux.
 * Le bord de la case reste libre à droite et à gauche du devant : les habitants viennent y travailler.
 */
const PI = Math.PI, EARTH = 0x9a8a72, DUST = 0xe4dcc8, FLAKE = 0x77726c;
const rope = (p: Parts, a: V3, b: V3, r = 0.0032, c: number = P0.sennit) => tubeW(p, a, b, r, c, false, 3);
const child = (K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO) => folk(K, f.sub(x, z, ry, 0.74), 0, 0, 0, c, o);
/** Lame d'herminette dressée sur son talon, haute de `h`, le tranchant poli en haut, appuyée à la perche */
function blade(f: Lean, x: number, z: number, h: number, c: number, ry = 0) {
  const g = f.sub(x, z, ry);
  g.add(new THREE.CylinderGeometry(h * 0.3, h * 0.15, h * 0.8, 4, 1, true).rotateY(PI / 4).scale(1, 1, 0.5).translate(0, h * 0.4, 0), 0, 0, 0, c, false, 0, -0.22);
  g.add(new THREE.CylinderGeometry(h * 0.33, h * 0.3, h * 0.2, 4, 1, true).rotateY(PI / 4).scale(1, 1, 0.5).translate(0, h * 0.9, 0), 0, 0, 0, 0xa8a49e, false, 0, -0.22);
  g.add(new THREE.CircleGeometry(h * 0.33, 4, PI / 4).rotateX(-PI / 2).scale(1, 1, 0.5).translate(0, h, 0), 0, 0, 0, 0xc8c4bc, false, 0, -0.22);
}

// ---------- Les Premiers Rivages ----------

function adzes(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), th = [P0.thatch, P0.thatchD, P0.thatchL][v], B = [P0.basalt, 0x544c48, 0x44464a][v];
  soil(f, [[-0.04, 0.12, 0.34], [0.26, 0.2, 0.2], [-0.3, 0.16, 0.18]], EARTH, 101);
  // l'orgue de basalte : des colonnes à six pans en éventail, plus hautes au fond, cassées net devant
  const r = 0.052, top = (x: number, z: number) => Math.max(0.05, 0.5 - Math.abs(x + 0.2) * 0.42 - (z + 0.42) * 0.95);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
    const x = -0.43 + i * 0.09 + (j % 2) * 0.045, z = -0.42 + j * 0.079; if (x > 0.2 - j * 0.03) continue;
    const h = top(x, z) + (H(i * 7 + j, 3) - 0.5) * 0.08, c = [B, dark(B, 0.78), dark(B, 1.32), dark(B, 1.1)][Math.floor(H(i + j * 11, 5) * 4)];
    f.add(new THREE.CylinderGeometry(r, r, h, 6, 1, true).translate(0, h / 2, 0), x, 0, z, c, false, -(x + 0.12) * 0.24);
    f.add(new THREE.CircleGeometry(r, 6, PI / 6).rotateX(-PI / 2).translate(0, h, 0), x, 0, z, dark(B, 1.42), false, -(x + 0.12) * 0.24);
  }
  // la colonne qu'on décolle, le levier et l'homme qui s'y pend : ils basculent ensemble
  const piv = f.w(0.17, 0, -0.3), s = f.on(K.sway(piv, [0, 0, 1], 0.045, 0.9), piv), lean = -0.3;
  s.add(new THREE.CylinderGeometry(r, r, 0.46, 6, 3, true).translate(0, 0.23, 0), 0.2, 0, -0.3, dark(B, 1.12), false, lean); s.add(new THREE.CircleGeometry(r, 6, PI / 6).rotateX(-PI / 2).translate(0, 0.46, 0), 0.2, 0, -0.3, dark(B, 1.5), false, lean);
  const l0: V3 = [0.185, 0.16, -0.27], l1: V3 = [-0.13, 0.68, -0.2]; s.tube(l0, l1, 0.0115, P0.bamboo, false, 6); for (const t of [0.35, 0.62, 0.85]) s.tube([l0[0] + (l1[0] - l0[0]) * t, l0[1] + (l1[1] - l0[1]) * t, l0[2] + (l1[2] - l0[2]) * t], [l0[0] + (l1[0] - l0[0]) * (t + 0.02), l0[1] + (l1[1] - l0[1]) * (t + 0.02), l0[2] + (l1[2] - l0[2]) * (t + 0.02)], 0.0135, dark(P0.bamboo, 0.75), false, 6);
  folk(K, s, -0.13, -0.17, 0.5, cloth(0, 1 + v), { y: 0.455, step: 0.05, L: [-0.018, 0.685, -0.02], R: [0.022, 0.672, -0.02] });
  // son compagnon sur la marche, qui pousse, et celui d'en bas qui tire la corde nouée à la tête de la colonne
  folk(K, f, 0.0, -0.215, PI / 2 + 0.2, cloth(0, 3), { y: 0.25, step: 0.04, L: [-0.02, 0.4, 0.05], R: [0.02, 0.38, 0.055] });
  const puller = folk(K, f, 0.43, -0.03, PI + 0.42, cloth(0, 0), { step: 0.055, L: [-0.012, 0.15, 0.06], R: [0.014, 0.135, 0.05] }); rope(p, f.w(0.335, 0.42, -0.3), puller.w(0, 0.145, 0.055)); rope(p, puller.w(0, 0.14, 0.05), puller.w(0.03, 0.006, -0.04)); lash(s, [0.2, 0, -0.3], [0.2 + 0.46 * 0.2955, 0.44, -0.3], 0.92, r, [P0.sennit, P0.sennit]);
  // les colonnes tombées, en tronçons, et la grosse pierre qu'on fait éclater au feu et à l'eau
  for (const [x, z, L, a] of [[0.41, -0.32, 0.2, 1.5], [0.4, -0.2, 0.15, 0.4]]) { const g = f.sub(x, z, a); g.add(new THREE.CylinderGeometry(r, r, L, 6).rotateZ(PI / 2), 0, r * 0.85, 0, dark(B, 1.08)); }
  const bx = -0.36, bz = 0.1; stone(f, bx, 0.02, bz, 0.075, dark(B, 1.15), 7, 0.95);
  for (let i = 0; i < 6; i++) { const a = i * 1.05; f.tube([bx + Math.cos(a) * 0.11, 0.008, bz + Math.sin(a) * 0.1], [bx + Math.cos(a) * 0.05, 0.034, bz + Math.sin(a) * 0.05], 0.009, i % 2 ? P0.postD : P0.post, false, 4); f.cone(0.017, 0.05 + (i % 3) * 0.016, 4, bx + Math.cos(a + 0.5) * 0.074, 0.008, bz + Math.sin(a + 0.5) * 0.068, i % 2 ? P0.fire : 0xff8a3a, true); }
  for (const u of [-0.02, 0.025]) f.tube([bx + u, 0.03, bz + 0.066], [bx + u * 0.4, 0.098, bz + 0.03], 0.0045, 0xff7a2a, true, 3);
  smokeAt(K, f, bx, 0.13, bz, 1);
  folk(K, f, bx + 0.135, bz + 0.03, -PI / 2, cloth(0, 2), { step: 0.03, L: [-0.018, 0.16, 0.06], R: [0.02, 0.17, 0.055], work: { s: 1, amp: 0.3, freq: 0.7, tool: (h, q) => { h.add(new THREE.OctahedronGeometry(0.03), q[0] - 0.016, q[1] + 0.01, q[2] + 0.02, 0x8a5a30); h.wall(0.011, 0.014, 0.026, 6, q[0] - 0.016, q[1] + 0.03, q[2] + 0.02, 0x6a4424); } } });
  // le maître tailleur sous son auvent, dans son cercle d'éclats
  const mx = 0.25, mz = 0.29, sx = 0.27, sz = 0.13;
  for (const [a, b] of [[-0.11, -0.06], [0.11, -0.06], [-0.11, 0.07], [0.11, 0.07]]) f.tube([sx + a, 0, sz + b], [sx + a * 0.9, 0.22, sz + b * 0.9], 0.0075, P0.post, false, 4);
  palmRoof(f, sx, 0.205, sz, 0.12, 0.09, 0.08, { c: th, rows: 3, segs: 5, ridge: false }); f.tube([sx - 0.09, 0.288, sz], [sx + 0.09, 0.288, sz], 0.007, P0.postD, false, 4);
  f.box(0.13, 0.004, 0.11, mx, 0, mz, P1.mat); stone(f, mx + 0.03, 0, mz + 0.105, 0.034, B, 11, 0.8);
  folk(K, f, mx, mz + 0.02, 0.35, cloth(0, 4), { sit: true, y: 0.02, beard: [0xd8d4cc, 0.03], hair: 0xd8d4cc, L: [-0.005, 0.066, 0.075], R: [0.03, 0.12, 0.05], work: { s: 1, amp: 0.55, freq: 1.7, tool: (h, q) => h.add(new THREE.OctahedronGeometry(0.014), q[0], q[1], q[2] + 0.006, 0x8f8a82) } });
  chips(f, mx - 0.01, mz + 0.12, 0.11, 34, FLAKE, 103, 0.013); chips(f, mx - 0.07, mz + 0.08, 0.13, 18, dark(FLAKE, 0.75), 105, 0.012);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; f.add(new THREE.TetrahedronGeometry(0.014 + (i % 3) * 0.004), mx + 0.11 + Math.cos(a) * 0.03, 0.008 + (i > 4 ? 0.016 : 0), mz + 0.155 + Math.sin(a) * 0.025, i % 2 ? B : FLAKE, false, i, 0, i); }
  // les lames, de la plus petite à la plus grande, adossées à leur perche, et l'acheteur qui se mesure à la dernière
  const hs = [0.034, 0.045, 0.06, 0.08, 0.106, 0.14, 0.185]; let x = 0.09;
  for (const [i, h] of hs.entries()) { x -= h * 0.36; blade(f, x, 0.4, h, [dark(B, 1.1), 0x5c5a5e, dark(B, 1.3)][i % 3]); x -= h * 0.36 + 0.006; }
  f.box(0.5, 0.005, 0.085, -0.16, 0, 0.405, P1.mat); for (const [u, h] of [[-0.41, 0.15], [-0.17, 0.08], [0.08, 0.03]]) f.tube([u, 0, 0.372], [u, h + 0.012, 0.372], 0.0055, P0.postD, false, 4); f.tube([-0.41, 0.146, 0.372], [-0.17, 0.078, 0.372], 0.005, P0.bamboo, false, 4); f.tube([-0.17, 0.078, 0.372], [0.08, 0.03, 0.372], 0.005, P0.bamboo, false, 4);
  folk(K, f, -0.46, 0.33, 1.0, cloth(0, 5), { L: [-0.03, 0.2, 0.03], R: [0.03, 0.12, 0.06] });
  // l'enfant coiffé d'un panier contre les éclats, le tas trié, le cochon sur la pierre tiède
  const kid = child(K, f, 0.02, 0.27, 1.5, cloth(0, 1), { L: [-0.05, 0.19, 0.02], R: [0.05, 0.19, 0.02] }); kid.wall(0.03, 0.041, 0.05, 7, 0, 0.142, 0, P1.mat); kid.add(new THREE.CircleGeometry(0.03, 7).rotateX(-PI / 2), 0, 0.192, 0, dark(P1.mat, 0.85));
  basket(f, 0.0, 0, 0.18, 0.03, FLAKE); pig(f, -0.13, 0.0, 0.06, 0.4, 0x3a302c, 0.85);
  adze(f, 0.36, 0.004, 0.42, 0.7); adze(f, 0.42, 0.004, 0.39, 1.1); for (let i = 0; i < 3; i++) f.tube([sx + 0.075 - i * 0.075, 0.2, sz + 0.07], [sx + 0.075 - i * 0.075, 0.125, sz + 0.074], 0.0042, P0.post, false, 4), f.box(0.026, 0.014, 0.014, sx + 0.083 - i * 0.075, 0.12, sz + 0.074, i % 2 ? B : 0x6a666a);
  // les fougères dans les fentes, l'oiseau des tempêtes sur la plus haute colonne, la torche
  fern(f, 0.45, 0.12, 0.07, 3); fern(f, -0.47, -0.08, 0.07, 5); for (const [u, w] of [[-0.33, -0.2], [-0.05, -0.36], [-0.42, -0.33]]) { const q = new Lean(p, u, w, 0, 1, 0.012 + top(u, w) - 0.01); fern(q, 0, 0, 0.055, u * 50); }
  const bird = new Lean(p, -0.24, -0.42, 0.7, 1, 0.012 + top(-0.24, -0.42) + 0.02); bird.add(new THREE.OctahedronGeometry(0.02).scale(0.7, 0.8, 1.5), 0, 0.02, 0, 0xf0ece4); bird.add(new THREE.OctahedronGeometry(0.011), 0, 0.036, 0.024, 0xf0ece4); bird.cone(0.004, 0.018, 3, 0, 0.034, 0.036, P0.fire); bird.box(0.01, 0.003, 0.05, 0, 0.018, -0.045, 0x3a3634);
  // la seconde passe : les joints des colonnes, l'échelle de bambou, les coins et les maillets, les fougères du revers
  for (let k = 0; k < 9; k++) { const j = 1 + (k % 3), i = (k * 3 + j) % 6, u = -0.43 + i * 0.09 + (j % 2) * 0.045, w = -0.42 + j * 0.079, h = top(u, w) * (0.4 + (k % 3) * 0.16); f.wall(r * 1.02, r * 1.02, 0.007, 6, u + (u + 0.12) * 0.24 * h, h, w, dark(B, 0.55)); }
  for (const s of [-1, 1]) f.tube([-0.2 + s * 0.026, 0, 0.01], [-0.23 + s * 0.022, 0.27, -0.15], 0.0065, P0.bamboo, false, 4); for (let i = 1; i < 6; i++) f.tube([-0.226 - i * 0.005, i * 0.045, 0.01 - i * 0.0267], [-0.174 - i * 0.005, i * 0.045, 0.01 - i * 0.0267], 0.005, P0.post, false, 3);
  for (let i = 0; i < 4; i++) f.tube([0.09 + i * 0.02, 0.006, -0.02 + (i % 2) * 0.014], [0.13 + i * 0.02, 0.01, 0.07], 0.007, i % 2 ? P0.post : P0.bamboo, false, 4);
  for (const [u, w, z1] of [[-0.45, -0.47, 0.06], [-0.1, -0.48, 0.05], [0.12, -0.47, 0.06]]) fern(f, u, w, z1, u * 40 + 9); chips(f, -0.2, 0.2, 0.2, 14, dark(FLAKE, 0.85), 107, 0.013); chips(f, 0.38, -0.12, 0.1, 10, FLAKE, 109);
  torch(f, 0.46, 0, 0.3, 0.22); hen(f, -0.05, 0.47, 0.3); gourd(f, -0.22, 0, 0.2); gourd(f, -0.18, 0, 0.225, 0.75, 0x9a6a30);
  if (!K.far) return;
  const q = new Lean(K.far());
  soil(q, [[0, 0.12, 0.38]], EARTH, 101);
  for (const [x1, z1, h, R] of [[-0.36, -0.38, 0.4, 0.1], [-0.2, -0.4, 0.48, 0.1], [-0.04, -0.4, 0.4, 0.1], [0.08, -0.38, 0.32, 0.09], [-0.3, -0.24, 0.29, 0.1], [-0.1, -0.24, 0.27, 0.1]]) { q.wall(R * 0.95, R, h, 6, x1, 0, z1, x1 * 100 % 2 ? B : dark(B, 1.12)); q.add(new THREE.CircleGeometry(R * 0.95, 6, PI / 6).rotateX(-PI / 2), x1, h, z1, dark(B, 1.42)); }
  q.tube([0.2, 0, -0.3], [0.34, 0.44, -0.3], 0.055, dark(B, 1.12), false, 6); q.tube(l0, l1, 0.012, P0.bamboo, false, 3);
  palmRoof(q, sx, 0.205, sz, 0.12, 0.1, 0.08, { c: th, far: true }); q.box(0.16, 0.2, 0.1, sx, 0, sz, dark(P0.post, 0.7)); q.box(0.06, 0.11, 0.07, mx, 0, mz, 0x9a6a44); q.cone(0.08, 0.1, 5, bx, 0, bz, P0.fire, true);
  for (const [u, w, y] of [[-0.13, -0.17, 0.455], [0.43, -0.03, 0], [-0.22, 0.13, 0], [-0.46, 0.33, 0]]) q.box(0.05, 0.17, 0.04, u, y, w, 0x9a6a44);
  for (const [u, h] of [[-0.3, 0.17], [-0.18, 0.13], [-0.08, 0.09]]) q.box(h * 0.4, h, h * 0.2, u, 0, 0.4, dark(B, 1.15));
}

// ---------- L'Âge des Grands Voyages ----------

/** Étoile de corail fossile sur une face taillée tournée vers +z */
const fossil = (f: Lean, x: number, y: number, z: number, r: number, i: number) => { for (let k = 0; k < 5; k++) { const a = i + k * 1.257, b = a + 0.5; facet(f, [[x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(b) * r * 0.7, y + Math.sin(b) * r * 0.7, z]], 0xb0a48c); } };

function coral(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), W1 = [0xefe9da, 0xf1e6d2, 0xe8e6de][v], W2 = dark(W1, 0.9), W3 = dark(W1, 0.8), awn = [P2.sail, 0xb8683a, 0x5a6a86][v], ties = [P2.lashBlack, P2.lashRed, P2.lashBlack];
  soil(f, [[0.02, 0.18, 0.31], [-0.29, 0.3, 0.2], [0.3, 0.3, 0.19]], DUST, 121);
  // la dalle découpée en damier : chaque carreau à sa hauteur, le bassin là où l'on a déjà tout pris
  const c = 0.118, n = 8, m = 5, hh = [
    [3, 3, 3, 3, 3, 3, 2, 2],
    [3, 0, 0, 0, 3, 3, 2, 2],
    [3, 0, 0, 0, 2, 2, 2, 1],
    [2, 0, 0, 0, 2, 1, 1, 1],
    [1, 2, 2, 2, 1, 1, 0, 0]], Y = [0, 0.055, 0.11, 0.175], at = (i: number, j: number): [number, number] => [-0.413 + i * c, -0.425 + j * c];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const h = hh[j][i], [x, z] = at(i, j); if (!h) continue;
    const y = Y[h] + (H(i + j * 9, 2) - 0.5) * 0.012; f.shell('b', c - 0.007, y, c - 0.007, x, 0, z, [W1, W2, W1, dark(W1, 0.96)][Math.floor(H(i * 3 + j, 6) * 4)]);
    if (h > 1 && (j === m - 1 || hh[j + 1][i] < h) && H(i, j + 3) > 0.35) fossil(f, x + (H(i, j) - 0.5) * 0.05, y - 0.03, z + c / 2 - 0.002, 0.017, i + j);
  }
  f.box(c * 8, 0.012, c * 4.4, 0, 0, -0.2, W3);
  // l'eau du lagon qui monte dans le trou, l'enfant qui nage, celui qui saute, les ronds dans l'eau
  const [wx, wz] = at(2, 2), wy = 0.078; sheet(f, wx, wy, wz, c * 3 + 0.004, c * 3 + 0.004, 0x3f7f9c); f.p.water(splashWater(0.07, 8), f.X(wx + 0.02, wz + 0.05), f.base + wy + 0.003, f.Z(wx + 0.02, wz + 0.05), 0x6f9fb4, f.ry);
  const sw = f.sub(wx - 0.08, wz - 0.06, 1.1); sw.shell('b', 0.034, 0.03, 0.034, 0, wy + 0.004, 0, 0x9a6a44); sw.shell('b', 0.037, 0.012, 0.037, 0, wy + 0.032, 0, 0x2a221e); for (const s of [-1, 1]) sw.tube([s * 0.02, wy + 0.004, 0.0], [s * 0.05, wy + 0.012, 0.03], 0.009, 0x9a6a44, false, 4);
  child(K, f, wx - 0.05, wz + 0.02, 2.2, cloth(2, 1), { y: 0.4, step: 0.05, L: [-0.06, 0.6, 0.0], R: [0.06, 0.6, 0.0] });
  child(K, f, wx + 0.02, wz - 0.225, 0.1, cloth(2, 3), { y: 0.246, L: [-0.02, 0.35, 0.05], R: [0.02, 0.35, 0.05] });
  // la chèvre liée de noir et de rouge, le bloc qui monte et l'homme debout dessus
  const T: V3 = [0.19, 0.66, -0.06], F0: V3[] = [[0.02, Y[2], -0.16], [0.4, Y[1], -0.18], [0.19, 0, 0.21]];
  for (const a of F0) { f.tube(a, [T[0] + (T[0] - a[0]) * 0.13, T[1] + (T[1] - a[1]) * 0.13, T[2] + (T[2] - a[2]) * 0.13], 0.0125, P0.post, false, 6); lash(f, a, T, 0.93, 0.0125, ties, 0.012); lash(f, a, T, 0.4, 0.0125, [P0.sennit]); }
  f.tube([T[0], T[1] - 0.02, T[2]], [T[0], T[1] + 0.016, T[2]], 0.021, P2.lashBlack, false, 6); f.tube([T[0], T[1] - 0.008, T[2]], [T[0], T[1] + 0.004, T[2]], 0.0225, P2.lashRed, false, 6); f.tube([T[0] - 0.03, T[1] - 0.045, T[2]], [T[0] + 0.03, T[1] - 0.045, T[2]], 0.017, P1.carved, false, 7);
  const pv = f.w(T[0], T[1] - 0.05, T[2]), b = f.on(K.sway(pv, [0.4, 0, 1], 0.07, 0.55), pv), by = 0.2;
  b.box(0.13, 0.085, 0.11, T[0], by, T[2], W1, false, 0, 0.3); for (const s of [-1, 1]) b.tube([T[0] + s * 0.062, by + 0.085, T[2] - s * 0.02], [T[0], by + 0.27, T[2]], 0.004, P0.sennit, false, 3); b.tube([T[0], by + 0.26, T[2]], [T[0], T[1] - 0.05, T[2]], 0.005, P0.sennit, false, 4);
  const br = b.sub(T[0], T[2], 0.3); br.box(0.136, 0.012, 0.012, 0, by - 0.005, 0.02, P0.sennit); br.box(0.012, 0.09, 0.116, -0.03, by - 0.002, 0, P0.sennit);
  folk(K, b, T[0] - 0.02, T[2] + 0.018, 0.35, cloth(2, 2 + v), { y: by + 0.086, L: [-0.05, by + 0.29, 0.02], R: [0.03, by + 0.24, -0.012] });
  // les deux haleurs qui se renversent en arrière sur la corde
  const h1 = folk(K, f, 0.03, 0.29, 2.5, cloth(2, 0), { step: 0.06, L: [-0.012, 0.16, 0.055], R: [0.014, 0.145, 0.045] }), h2 = folk(K, f, -0.04, 0.38, 2.5, cloth(2, 4), { step: 0.06, hat: 'cone', L: [-0.012, 0.135, 0.055], R: [0.014, 0.12, 0.045] });
  const r1 = h1.w(0, 0.152, 0.05), r2 = h2.w(0, 0.128, 0.05); rope(p, f.w(T[0], T[1] - 0.036, T[2] + 0.012), r1, 0.004); rope(p, r1, r2, 0.004); rope(p, r2, h2.w(0.03, 0.008, -0.05), 0.004);
  // l'atelier des frises sous sa natte tendue : les blocs gravés, le tailleur au ciseau
  const ax = 0.34, az = 0.33;
  const P4: V3[] = [[ax - 0.12, 0.23, az - 0.15], [ax + 0.12, 0.21, az - 0.15], [ax + 0.12, 0.25, az + 0.03], [ax - 0.12, 0.27, az + 0.03]]; for (const q of P4) f.tube([q[0], 0, q[2]], [q[0], q[1] + 0.015, q[2]], 0.0065, P0.post, false, 4);
  const mid: V3 = [ax, 0.212, az - 0.06]; for (let i = 0; i < 4; i++) facet(f, [P4[i], mid, P4[(i + 1) % 4]], i % 2 ? awn : dark(awn, 0.9), true);
  for (const [x, y, z, ry] of [[ax + 0.05, 0, az + 0.07, 0], [ax + 0.05, 0.075, az + 0.07, 0.08], [ax + 0.04, 0, az - 0.07, 0.1]]) { const g = f.sub(x, z, ry), q = new Lean(p, g.x0, g.z0, g.ry, 1, 0.012 + y); q.box(0.11, 0.07, 0.07, 0, 0.001, 0, W1); tapaBand(q, 0, 0.018, 0.0365, 0.1, 0.034, { kind: 'dents', base: W1, a: 0xa89a80, b: 0x7a6a54 }); }
  folk(K, f, ax - 0.075, az + 0.07, PI / 2 - 0.15, cloth(2, 1), { L: [-0.01, 0.12, 0.055], R: [0.03, 0.15, 0.045], work: { s: 1, amp: 0.45, freq: 2.1, tool: (h, q) => { h.tube([q[0], q[1] - 0.01, q[2]], [q[0], q[1] + 0.04, q[2] + 0.02], 0.0042, P0.post, false, 4); h.box(0.022, 0.022, 0.036, q[0], q[1] + 0.032, q[2] + 0.022, P1.carved); } } });
  // le four à chaux à ciel ouvert : les bûches en croix, le corail qui rougeoie dessus, la chaux en tas
  const kx = -0.35, kz = 0.27;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.04, A: V3 = j % 2 ? [kx + u, 0.02 + j * 0.028, kz - 0.085] : [kx - 0.085, 0.02 + j * 0.028, kz + u], B: V3 = j % 2 ? [kx + u, 0.02 + j * 0.028, kz + 0.085] : [kx + 0.085, 0.02 + j * 0.028, kz + u]; f.tube(A, B, 0.015, [P0.post, 0x3a2c24, dark(P0.post, 0.75)][(i + j) % 3], false, 5); }
  for (let i = 0; i < 13; i++) { const a = i * 2.4, d = 0.021 * Math.sqrt(i); stone(f, kx + Math.cos(a) * d, 0.084 + (i < 5 ? 0.024 : 0), kz + Math.sin(a) * d, 0.024, i % 3 ? W1 : 0xffb070, i, 0.9); }
  for (let i = 0; i < 7; i++) { const a = i * 0.9; f.cone(0.015, 0.05 + (i % 3) * 0.02, 4, kx + Math.cos(a) * 0.075, 0.05 + (i % 2) * 0.03, kz + Math.sin(a) * 0.075, i % 2 ? 0xff8a3a : P0.fire, true); }
  f.box(0.13, 0.03, 0.13, kx, 0.03, kz, 0xff6a2a, true); smokeAt(K, f, kx, 0.22, kz, 1);
  f.cone(0.062, 0.055, 9, -0.2, 0, 0.42, 0xfaf8f2); chips(f, -0.2, 0.42, 0.09, 14, 0xfaf8f2, 123); basket(f, -0.3, 0, 0.435, 0.027, 0xfaf8f2);
  folk(K, f, -0.45, 0.4, 2.2, cloth(2, 5), { L: [-0.02, 0.14, 0.06], R: [0.022, 0.12, 0.06], work: { s: 1, amp: 0.25, freq: 0.8, tool: (h, q) => h.tube([q[0] - 0.01, q[1] + 0.05, q[2] - 0.05], [q[0] - 0.02, q[1] - 0.04, q[2] + 0.1], 0.005, P0.bamboo, false, 4) } });
  // le cochon noir passé dans la chaux : l'arrière tout blanc, ses traces derrière lui
  pig(f, -0.1, 0, 0.47, 0.15, 0x3a302c, 1.1); f.sub(-0.1, 0.47, 0.15).box(0.052, 0.05, 0.056, -0.028, 0.018, 0, 0xfaf8f2); for (let i = 0; i < 5; i++) f.add(new THREE.CircleGeometry(0.007, 5).rotateX(-PI / 2), -0.15 - i * 0.014, 0.004, 0.462 + (i % 2) * 0.014, 0xfaf8f2);
  // les blocs taillés, prêts à partir, sur leur traîneau ; les lampes de coco dans leurs niches ; la torche ; le cocotier
  const sl = f.sub(0.12, 0.44, 0.1); for (const s of [-1, 1]) sl.tube([-0.1, 0.012, s * 0.035], [0.1, 0.012, s * 0.035], 0.0105, P0.postD, false, 5); for (const u of [-0.05, 0.05]) sl.box(0.02, 0.01, 0.09, u, 0.02, 0, P0.post);
  sl.box(0.09, 0.05, 0.07, -0.045, 0.03, 0, W1); sl.box(0.08, 0.05, 0.07, 0.045, 0.03, 0, W2);
  for (const i of [1, 2, 3]) { const [x, z] = at(i, 4); f.plate(0.04, 0.044, 0.004, x, 0.03, z + c / 2 - 0.002, 0x6a5a48); f.cone(0.008, 0.022, 4, x, 0.036, z + c / 2 + 0.006, 0xffc070, true); }
  { const [x, z] = at(7, 0); cocotier(new Lean(p, 0, 0, 0, 1, 0.012 + Y[2]), x - 0.07, z + 0.12, 0.62, 15, { lean: 0.05, ry: 2.8, crown: 0.19 }); }
  torch(f, -0.47, 0, 0.14, 0.2); torch(f, 0.47, 0, 0.12, 0.24); adze(f, 0.07, 0.004, 0.47, 0.4); hen(f, 0.03, 0.42, 1); gourd(f, 0.46, 0, 0.2); cocoLamp(f, ax - 0.03, 0.17, az + 0.03, 0.05);
  for (let k = 0; k < 7; k++) stone(f, [0.41, 0.45, 0.38, -0.46, 0.09, 0.3, -0.24][k], 0, [0.04, 0.0, 0.0, 0.2, 0.16, 0.17, 0.18][k], 0.018 + (k % 3) * 0.007, k % 2 ? W1 : W3, k + 3);
  log(f, [-0.47, 0.018, 0.46], [-0.36, 0.018, 0.475], 0.016); log(f, [-0.48, 0.018, 0.49], [-0.37, 0.018, 0.5], 0.014);
  // la seconde passe : les pas mouillés autour du bassin, les pagnes des baigneurs, l'échelle, les traits de scie, les coraux du revers
  for (let i = 0; i < 9; i++) { const a = i * 0.34; f.add(new THREE.CircleGeometry(0.008, 5).rotateX(-PI / 2), wx - 0.13 + i * 0.042, Y[3] + 0.0075, at(0, 0)[1] + 0.012 + Math.sin(a * 5) * 0.02, W3); }
  f.box(0.045, 0.012, 0.03, at(5, 0)[0], Y[3] + 0.006, at(0, 0)[1] - 0.02, cloth(2, 3), false, 0, 0.4); f.box(0.04, 0.01, 0.034, at(5, 0)[0] + 0.012, Y[3] + 0.016, at(0, 0)[1] - 0.015, cloth(2, 1), false, 0, -0.3);
  const e0 = -0.48; for (const s of [-1, 1]) f.tube([e0 - 0.012, 0, -0.18 + s * 0.028], [e0 + 0.05, 0.24, -0.18 + s * 0.024], 0.0065, P0.bamboo, false, 4); for (let i = 1; i < 5; i++) f.tube([e0 - 0.012 + i * 0.012, i * 0.047, -0.208], [e0 - 0.012 + i * 0.012, i * 0.047, -0.152], 0.0048, P0.post, false, 3);
  for (const [i, j] of [[5, 2], [6, 2], [4, 3], [6, 3], [5, 0], [6, 1]]) { const [x, z] = at(i, j), y = Y[hh[j][i]] + 0.0068; for (const u of [-0.02, 0.022]) f.add(new THREE.PlaneGeometry(0.004, c * 0.72).rotateX(-PI / 2), x + u, y, z, W3); }
  const bk = f.sub(0, at(0, 0)[1] - c / 2 + 0.002, PI); for (let i = 0; i < 6; i++) fossil(bk, -0.38 + i * 0.15, 0.05 + (i % 3) * 0.04, 0.003, 0.02, i);
  const sd = f.sub(at(7, 0)[0] + c / 2 - 0.002, -0.3, PI / 2); for (let i = 0; i < 3; i++) fossil(sd, -0.1 + i * 0.11, 0.05 + (i % 2) * 0.03, 0.003, 0.018, i + 2);
  for (const [i, j, g] of [[7, 1, 0.022], [5, 1, 0.018]]) { const [x, z] = at(i, j); stone(new Lean(p, 0, 0, 0, 1, 0.012 + Y[hh[j][i]]), x, 0, z, g, W2, i); }
  basket(f, 0.44, 0, 0.44, 0.026, W1); adze(f, 0.36, 0.004, 0.47, 0.9); hen(f, -0.27, 0.36, 2.4, 0xe8dcc8);
  if (!K.far) return;
  const q = new Lean(K.far());
  soil(q, [[0, 0.18, 0.3]], DUST, 121); q.shell('b', c * 8, Y[3], c, 0, 0, at(0, 0)[1], W1); q.shell('b', c, Y[3], c * 3, at(0, 0)[0], 0, wz, W2); q.shell('b', c * 2, Y[3], c, at(4.5, 1)[0], 0, at(0, 1)[1], W1); q.shell('b', c * 4, Y[2], c * 2, at(5.5, 0)[0], 0, at(0, 2)[1], W2); q.shell('b', c * 3, Y[2], c, wx, 0, at(0, 4)[1], W1); q.box(c * 3, 0.012, c * 3, wx, 0.066, wz, 0x3f7f9c);
  for (const a of F0) q.tube(a, T, 0.013, P0.post, false, 3); q.box(0.13, 0.085, 0.11, T[0], by, T[2], W1); q.box(0.05, 0.17, 0.04, T[0], by + 0.085, T[2], 0x9a6a44);
  facet(q, P4.slice().reverse(), awn, true); q.box(0.2, 0.12, 0.1, ax, 0, az, W1); q.box(0.16, 0.08, 0.16, kx, 0, kz, 0x4a382c); q.cone(0.07, 0.1, 5, kx, 0.08, kz, P0.fire, true);
  for (const [u, w] of [[0.03, 0.29], [-0.04, 0.38], [-0.45, 0.4]]) q.box(0.05, 0.17, 0.04, u, 0, w, 0x9a6a44);
  { const [x, z] = at(7, 0); cocotier(new Lean(q.p, 0, 0, 0, 1, 0.012 + Y[2]), x - 0.07, z + 0.12, 0.62, 15, { lean: 0.05, ry: 2.8, crown: 0.16, far: true }); }
}

// ---------- L'Âge des Récifs : les dominos ----------

/** La rangée de colonnes, de la première tombée à celle du maître : combien, l'écart, le penché de chacune (en degrés) */
const LEAN = [81, 73, 65, 56, 47, 37, 27, 17, 8, 1, 0], GAP = 0.069;
/** Point de la case vu de face : `u` vers la droite de l'écran, `v` vers le devant */
const uv = (u: number, w: number): [number, number] => [0.81 * u + 0.59 * w, -0.59 * u + 0.81 * w];
const ALONG = 0.63;
/** Le pied de la colonne `i` : la rangée ondule un peu */
const foot = (i: number): [number, number] => uv(-0.36 + i * GAP, 0.03 + 0.03 * Math.sin(i * 0.55));

function dominoes(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), B = [P0.basalt, 0x544c48, 0x44464a][v], leaf = [0x5f9440, 0x6f9a3c, 0x548a4a][v], CORAL = 0xe8e0cc, RH = 0.32, RR = 0.034, POL = [0x8e867c, 0x9a8c7c, 0x848a90][v];
  soil(f, [[0, 0.06, 0.36], [-0.3, 0.1, 0.18], [0.3, -0.12, 0.2], [0.05, -0.32, 0.2]], EARTH, 1381);

  // la falaise : des orgues tout droits, en gradins, les plus beaux déjà détachés
  { const r = 0.046, row = r * Math.sqrt(3), top = (x: number, z: number, i: number) => { const e = Math.min(1, (0.16 - x) / 0.2), b = Math.max(0, -z - 0.14) * 1.35; return Math.max(0, Math.min(0.62, 0.1 + b + e * 0.12) + (H(i, 3) - 0.5) * 0.11); }; let n = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = -0.445 + i * row + (j % 2 ? row / 2 : 0), z = -0.445 + j * r * 1.5; n++; if (x > 0.16 || z > -0.18 + (x < -0.2 ? 0.02 : -0.02)) continue; if (n === 23 || n === 13) { f.add(new THREE.CircleGeometry(r, 6).rotateX(-PI / 2), x, 0.05, z, dark(B, 0.7)); f.wall(r, r, 0.05, 6, x, 0, z, dark(B, 0.8)); continue; }
      const h = Math.abs(x + 0.13) < 0.045 && Math.abs(z + 0.29) < 0.05 ? 0.36 : Math.max(0.09, top(x, z, n)), c = [B, dark(B, 1.16), dark(B, 0.86), 0x6a6660][n % 4]; f.wall(r * 0.985, r * 0.985, h, 6, x, 0, z, c); f.add(new THREE.CircleGeometry(r * 0.985, 6).rotateX(-PI / 2), x, h, z, h > 0.52 ? 0x7f9a4e : dark(c, 1.35)); if (h > 0.5 && n % 2) fern(new Lean(f.p, f.x0, f.z0, f.ry, f.k, f.base + h), x, z, 0.04, n, leaf); } }
  // la colonne qu'on était en train de décoller : son lien, le levier, les cales
  { const x = 0.17, z = -0.25; tilted(f, x, 0, z, -PI / 2, -0.12, (h) => { h.wall(0.034, 0.034, 0.36, 6, 0, 0, 0, dark(B, 1.2)); h.add(new THREE.CircleGeometry(0.034, 6).rotateX(-PI / 2), 0, 0.36, 0, dark(B, 1.5)); for (const y of [0.24, 0.27]) h.wall(0.037, 0.037, 0.014, 6, 0, y, 0, P0.sennit); }); f.tube([0.24, 0.02, -0.3], [0.3, 0.3, -0.18], 0.011, P0.post, false, 5); log(f, [0.2, 0.02, -0.34], [0.3, 0.02, -0.28], 0.02); for (const s of [-1, 1]) f.box(0.03, 0.02, 0.03, x + s * 0.03, 0, z + 0.05, P0.postD); }

  // la rangée : la première est par terre, la dernière tient encore. Chacune a son anneau de corail
  LEAN.forEach((a, i) => { const [x, z] = foot(i); tilted(f, x + 0.81 * RR, 0.002, z - 0.59 * RR, ALONG, (-a * PI) / 180, (h) => { const c = i % 2 ? POL : dark(POL, 0.86); h.wall(RR, RR, RH, 6, -RR, 0, 0, c); h.add(new THREE.CircleGeometry(RR, 6).rotateX(-PI / 2), -RR, RH, 0, dark(c, 1.35)); h.add(new THREE.CircleGeometry(RR, 6).rotateX(PI / 2), -RR, 0, 0, dark(c, 0.7)); h.wall(RR * 1.1, RR * 1.1, 0.026, 6, -RR, RH * 0.72, 0, CORAL); h.wall(RR * 1.08, RR * 1.08, 0.012, 6, -RR, RH * 0.6, 0, P0.tapaBrown); }); });
  // le cordeau tendu entre deux piquets : c'était bien aligné
  { const [ax, az] = uv(-0.42, 0.105), [bx, bz] = uv(0.38, 0.105); for (const [x, z] of [[ax, az], [bx, bz]]) f.wall(0.005, 0.007, 0.07, 4, x, 0, z, P0.post); rope(p, f.w(ax, 0.06, az), f.w(bx, 0.06, bz), 0.0026, 0xd8a860); }
  // la poussière que ça soulève
  for (let i = 0; i < 7; i++) { const [x, z] = uv(-0.34 + i * 0.055, 0.1 + H(i, 2) * 0.05); f.ball(0.018 + H(i, 5) * 0.014, x, 0.004, z, i % 2 ? 0xd8c8a4 : 0xc8b690, false, 1.2, 0.7, 1); }

  // au bout, le maître dort, le dos contre la dernière
  { const [x, z] = uv(-0.36 + 10 * GAP + 0.075, 0.03 + 0.03 * Math.sin(5.5)), g = f.sub(x, z, ALONG); folk(K, g, 0, 0, PI / 2, cloth(1, 0), { sit: true, y: 0.004, hair: 0xe8e4dc, beard: [0xe8e4dc, 0.05], L: [-0.03, 0.055, 0.045], R: [0.02, 0.06, 0.045] }); g.cyl(0.05, 0.052, 0.006, 8, 0.012, 0.118, 0, P1.mat); g.wall(0.012, 0.03, 0.022, 7, 0.012, 0.122, 0, P1.mat); g.add(new THREE.CircleGeometry(0.012, 7).rotateX(-PI / 2), 0.012, 0.144, 0, P1.mat); }
  // celui qui s'est appuyé, celle qui court, celui qui retient, le petit ravi, et celui qui crie sans réveiller personne
  { const [ax, az] = uv(-0.44, 0.0), [bx, bz] = uv(0.05, 0.29), [ex, ez] = uv(0.3, 0.25), [gx, gz] = uv(-0.2, 0.33);
    folk(K, f, ax, az, ALONG + PI / 2 - 0.3, cloth(1, 3), { L: [-0.036, 0.165, 0.022], R: [0.036, 0.165, 0.022] }); folk(K, f, bx, bz, ALONG + PI / 2, cloth(1, 4), { long: true, step: 0.06, L: [-0.02, 0.15, 0.09], R: [0.03, 0.17, 0.09] });
    folk(K, f, -0.13, -0.29, 0.75, cloth(1, 2), { y: 0.36, L: [-0.036, 0.545, 0.0], R: [0.036, 0.545, 0.0] }); folk(K, f, ex, ez, ALONG + PI / 2 + 1.0, cloth(1, 5), { L: [-0.022, 0.155, 0.045], R: [0.022, 0.155, 0.045] });
    child(K, f, gx, gz, 3.3, cloth(1, 1), { L: [-0.05, 0.25, 0.02], R: [0.05, 0.26, 0.02], work: { s: 1, amp: 0.5, freq: 1.8, axis: [0, 0, 1] } }); hen(f, 0.2, 0.42, 2.0, 0xf0e8dc); }
  // l'échelle par où il est monté, les cailloux et les fougères au pied des orgues, les phaétons que le bruit a dérangés
  { const a: [number, number, number] = [-0.27, 0, -0.09], b: [number, number, number] = [-0.215, 0.38, -0.178]; for (const s of [-1, 1]) f.tube([a[0] + s * 0.032, a[1], a[2]], [b[0] + s * 0.026, b[1], b[2]], 0.008, P0.post, false, 5); for (let i = 1; i < 7; i++) { const t = i / 7, x = a[0] + (b[0] - a[0]) * t, y = b[1] * t, z = a[2] + (b[2] - a[2]) * t; f.tube([x - 0.036, y, z + 0.006], [x + 0.036, y, z + 0.006], 0.0055, i % 2 ? P0.sennit : P0.postD, false, 4); } }
  for (const [x, z, r] of [[-0.47, -0.2, 0.034], [-0.4, -0.16, 0.026], [-0.3, -0.15, 0.03], [0.0, -0.21, 0.026], [0.19, -0.42, 0.034], [-0.48, -0.36, 0.03], [-0.2, -0.485, 0.03], [0.02, -0.48, 0.026]]) stone(f, x, 0, z, r, dark(B, 1.3), Math.round(x * 70 + 40), 0.8);
  for (const [x, z, s] of [[-0.46, -0.13, 0.045], [-0.34, -0.485, 0.05], [-0.08, -0.485, 0.045], [-0.47, 0.3, 0.035], [0.47, 0.18, 0.035]]) fern(f, x, z, s, Math.round(x * 60 + z * 90), leaf);
  [[-0.26, 0.6, -0.16, 0.5, 1], [-0.08, 0.66, -0.3, -0.4, 0.9], [0.08, 0.56, -0.22, 0.9, 0.85]].forEach(([x, y, z, r, s], i) => { const fly = (q: Parts) => { const g = up(f.on(q, [0, 0, 0]).sub(x, z, r, s), y / s); g.ball(0.022, 0, 0, 0, 0xf4f0e6, false, 0.8, 0.7, 1.7); g.box(0.008, 0.007, 0.024, 0, -0.002, 0.044, 0xd8643a); for (const u of [-1, 1]) { facet(g, [[0, 0.006, 0.022], [u * 0.06, 0.03, 0.01], [u * 0.105, 0.022, -0.02], [0, 0.004, -0.014]], u > 0 ? 0xffffff : 0xe4e0d6, true); facet(g, [[u * 0.002, 0, -0.03], [u * 0.007, 0.004, -0.12], [0, 0, -0.03]], 0xd8643a, true); } }; if (K.fan) K.fan(fly, f.w(x, y, z), [Math.sin(r), 0, Math.cos(r)], 0.22, 0.5, i * 0.37, 0.025); else fly(p); });
  // au dos, les lianes qui retombent sur les orgues
  for (const [x, y, l] of [[-0.41, 0.6, 0.36], [-0.25, 0.58, 0.24], [-0.09, 0.52, 0.4], [0.07, 0.46, 0.22]]) { const z = -0.497; f.tube([x, y, z + 0.02], [x + 0.012, y - l, z], 0.004, dark(leaf, 0.7), false, 3); for (let i = 0; i < 6; i++) { const t = y - (l * (i + 0.6)) / 6, u = i % 2 ? 1 : -1; facet(f, [[x + 0.006, t, z], [x + u * 0.03, t + 0.012, z - 0.006], [x + u * 0.045, t - 0.016, z - 0.002], [x + u * 0.014, t - 0.018, z]], i % 3 ? leaf : dark(leaf, 0.82), true); } }
  // celui-là a le dos tourné : il n'a rien vu, il en met une autre bien d'aplomb
  { f.wall(RR, RR, 0.24, 6, -0.42, 0, -0.09, POL); f.add(new THREE.CircleGeometry(RR, 6).rotateX(-PI / 2), -0.42, 0.24, -0.09, dark(POL, 1.12)); folk(K, f, -0.35, -0.035, -PI / 2 - 0.65, cloth(1, 6), { hair: 0x3a2a24, L: [-0.04, 0.16, 0.055], R: [0.04, 0.12, 0.06] }); f.tube([-0.385, 0.25, -0.065], [-0.385, 0.05, -0.065], 0.0025, P0.tapa, false, 3); f.box(0.012, 0.02, 0.012, -0.385, 0.03, -0.065, P0.basaltL); }
  // sur le traîneau, un petit applaudit. Son frère tend l'oreille contre la dernière colonne. Les anneaux de corail attendent dans leur panier
  child(K, up(f, 0.115), 0.31, -0.4, 0.5, cloth(1, 4), { sit: true, long: true, L: [-0.008, 0.115, 0.07], R: [0.012, 0.115, 0.07] });
  { const [x, z] = uv(0.44, -0.12); basket(f, x, 0, z, 0.036, CORAL); for (let i = 0; i < 3; i++) f.wall(0.024, 0.024, 0.01, 7, x + (i - 1) * 0.012, 0.045 + i * 0.01, z, i % 2 ? P0.tapa : CORAL); }
  pig(f, -0.3, 0, 0.37, 2.2, 0x4a3c36, 0.62);
  // le traîneau chargé, les outils, les éclats
  { const g = f.sub(0.33, -0.41, 0.1); for (const s of [-1, 1]) log(g, [-0.13, 0.016, s * 0.045], [0.14, 0.018, s * 0.045], 0.015, P0.postD); for (const [y, z] of [[0.06, -0.034], [0.06, 0.034], [0.112, 0]]) { g.add(new THREE.CylinderGeometry(RR, RR, 0.27, 6, 1, true).rotateZ(PI / 2), 0, y, z, y > 0.1 ? POL : dark(POL, 0.86)); for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(RR, 6).rotateY((s * PI) / 2), s * 0.135, y, z, dark(POL, 1.12)); g.add(new THREE.CylinderGeometry(RR * 1.1, RR * 1.1, 0.026, 6, 1, true).rotateZ(PI / 2), 0.06, y, z, CORAL); } for (const x of [-0.08, 0.02]) { rope(g.p, g.w(x, 0.03, 0.07), g.w(x, 0.145, 0.012)); rope(g.p, g.w(x, 0.145, 0.012), g.w(x, 0.145, -0.012)); rope(g.p, g.w(x, 0.145, -0.012), g.w(x, 0.03, -0.07)); } }
  chips(f, -0.1, -0.12, 0.12, 9, FLAKE, 1382); { const g = f.sub(-0.13, -0.1, 0.63); g.box(0.2, 0.005, 0.09, 0, 0, 0, P1.mat); for (let i = 0; i < 3; i++) adze(g, -0.05 + i * 0.055, 0.005, 0, 1.6, i % 2 ? P0.basaltL : P0.basalt, 0.8); } gourd(f, 0.47, 0, -0.12, 1); basket(f, -0.47, 0, 0.05, 0.03, FLAKE);
  torch(f, -0.46, 0, 0.14, 0.24); torch(f, 0.48, 0, -0.28, 0.26); torch(f, 0.215, 0, -0.475, 0.3); torch(f, -0.02, 0, 0.47, 0.2); cocotier(f, 0.44, -0.44, 0.56, 1383, { leaf, lean: 0.03, ry: 0.5, crown: 0.2 });

  if (!K.far) return;
  const q = new Lean(K.far()); q.add(new THREE.CircleGeometry(0.4, 8).rotateX(-PI / 2).scale(1.1, 1, 0.85), 0, 0.003, 0.05, EARTH);
  for (const [x, z, w, d, h, c] of [[-0.37, -0.4, 0.22, 0.17, 0.58, B], [-0.16, -0.41, 0.2, 0.15, 0.5, dark(B, 1.15)], [0.04, -0.42, 0.2, 0.13, 0.42, B], [-0.33, -0.27, 0.28, 0.12, 0.34, dark(B, 1.15)], [-0.07, -0.29, 0.24, 0.12, 0.28, dark(B, 0.9)]]) q.shell('b', w, h, d, x, 0, z, c);
  LEAN.forEach((a, i) => { const [x, z] = foot(i); tilted(q, x + 0.81 * RR, 0.002, z - 0.59 * RR, ALONG, (-a * PI) / 180, (h) => h.box(0.054, RH, 0.054, -RR, 0, 0, i % 2 ? POL : dark(POL, 0.86))); });
  for (const [u, w, c, h] of [[-0.44, 0, 3, 0.17], [0.05, 0.29, 4, 0.17], [0.3, 0.25, 5, 0.17], [-0.2, 0.33, 1, 0.12], [0.405, 0.03, 0, 0.12], [-0.27, -0.235, 6, 0.17]]) { const [x, z] = uv(u, w); q.box(0.05, h, 0.045, x, 0, z, cloth(1, c)); } q.shell('b', 0.27, 0.12, 0.11, 0.33, 0, -0.41, dark(POL, 0.9), false, 0, 0.1); q.box(0.05, 0.17, 0.045, -0.13, 0.34, -0.29, cloth(1, 2));
  for (const [x, z, h] of [[-0.46, 0.14, 0.24], [0.48, -0.28, 0.26], [0.215, -0.475, 0.3], [-0.02, 0.47, 0.2]]) { q.wall(0.01, 0.012, h, 3, x, 0, z, P0.postD); q.cone(0.022, 0.06, 4, x, h, z, 0xffa040, true); } cocotier(q, 0.41, -0.41, 0.56, 1383, { leaf, lean: 0.02, ry: 0.5, far: true, crown: 0.09 });
}

export const MODELS: MahinaMaquettes = { quarry: { size: 1, ages: { 0: adzes, 1: dominoes, 2: coral } } };
