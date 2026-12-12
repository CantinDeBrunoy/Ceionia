import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { Fr, LEAF, P0, P1, P3, P4, P5, bush, dark } from './kit';
import { dog, gourds, hen, rolledMats, shellLamp } from './vie';

/**
 * Vague 14 des Mahina : le dallage et les bancs, restés européens (marbre gris clair, bancs de pierre) jusqu'au 12 déc. 2026.
 * Le dallage, case de 1 × 1 posée bord à bord (le sol de la case, de -0,5 à 0,5) : des pierres plates dans l'herbe, puis le
 * paepae de dalles de basalte sombre posées à plat sur un lit de gravier de corail clair, un plancher de bois sur ses
 * lambourdes à l'Industriel, des dalles de basalte taillées et joints de corail au Moderne, des dalles de nacre tressées à
 * liseré violet au Futuriste. Les bancs : un rondin sur deux pierres, une planche brute sur deux souches, une planche épaisse
 * sur deux blocs de basalte, un banc de bois à dossier, une longue planche de bois lamellé, une coque de nacre ; avec leurs
 * abords (nattes tressées, calebasses, tapa jeté, plantes). Paires et noms : `src/civ-mahina/vague14.ts`
 */

const PI = Math.PI;
const Y = 0.008;
const CORAL = P1.coral, CORAL_D = P1.coralD, GRASS = 0x6a9a42;
/** Le basalte du sol : gris-brun, plus clair que celui des murs (posé à plat, il prend la lumière) ; la natte de pandanus */
const FLOOR = 0x7a756c, FLOOR_L = 0x8e887e, PANDANUS = 0xdcc898;
/** Un bruit de 0 à 1, stable, d'une pièce `i` de la case `v` */
const H = (i: number, v: number) => hash2(i * 13 + 7, v * 31 + 3);
/** Une nuance d'une couleur (± k) */
const vary = (c: number, i: number, v: number, k = 0.12) => dark(c, 1 - k / 2 + H(i, v) * k);

// ---------- Le dallage ----------

/** Une dalle de basalte posée à plat : un polygone irrégulier de 5 à 7 côtés, sa face un peu plus claire */
function slab(F: Fr, u: number, w: number, r: number, i: number, v: number, c = FLOOR) {
  const n = 5 + Math.floor(H(i, v + 9) * 3), rot = H(i, v + 4) * PI;
  F.add(new THREE.CylinderGeometry(r, r * 1.04, 0.014, n).scale(1, 1, 0.8 + H(i, v + 5) * 0.35), u, Y - 0.002, w, vary(c, i, v, 0.18), rot);
}

/** Le lit de gravier de corail : le fond clair et ses grains */
function gravel(F: Fr, v: number, n = 26) {
  F.box(1, Y, 1, 0, 0, 0, CORAL_D);
  for (let i = 0; i < n; i++) F.box(0.012, 0.004, 0.012, -0.48 + H(i, v + 20) * 0.96, Y, -0.48 + H(i, v + 21) * 0.96, i % 3 ? CORAL : 0xf0ead8, H(i, v) * PI);
}

function paving0(F: Fr, v: number) {
  // (pas de lit : les pierres plates sont posées dans l'herbe, qui pousse entre elles, quelques galets de corail)
  for (let i = 0; i < 9; i++) slab(F, -0.33 + (i % 3) * 0.33 + (H(i, v) - 0.5) * 0.08, -0.33 + Math.floor(i / 3) * 0.33 + (H(i, v + 1) - 0.5) * 0.08, 0.12 + H(i, 3) * 0.03, i, v, FLOOR_L);
  for (let i = 0; i < 6; i++) F.add(new THREE.ConeGeometry(0.02, 0.04, 3), -0.45 + H(i, v + 6) * 0.9, Y, -0.45 + H(i, v + 7) * 0.9, GRASS);
  for (let i = 0; i < 4; i++) F.sphere(0.012, -0.4 + H(i, v + 8) * 0.8, Y, -0.4 + H(i, v + 9) * 0.8, CORAL, 0.6);
}

/** Le paepae : dalles de basalte en quinconce sur le gravier de corail ; `big` : plus grandes et plus régulières (les pā) */
function paepae(F: Fr, v: number, big: boolean) {
  gravel(F, v);
  const n = big ? 3 : 4, step = 1 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = i + j * n, off = big ? 0 : (j % 2 ? 0.5 : 0) * step;
    const u = -0.5 + (i + 0.5) * step + off, w = -0.5 + (j + 0.5) * step;
    if (u > 0.5) continue;
    slab(F, u + (H(k, v) - 0.5) * 0.02, w + (H(k, v + 1) - 0.5) * 0.02, step * (big ? 0.56 : 0.6), k, v, k % 3 ? FLOOR : FLOOR_L);
  }
  // (aux pā, une pierre dressée de bordure, une case sur trois : on reconnaît le paepae à ses rives)
  if (big && v % 3 === 0) F.box(0.12, 0.03, 0.05, 0.36, Y, -0.44, P0.basaltL, 0.1);
}

/** Le plancher de bois de l'Industriel : planches sur deux lambourdes, leurs clous, une planche plus claire, remplacée */
function boards(F: Fr, v: number) {
  F.box(1, Y, 1, 0, 0, 0, dark(P0.postD, 0.8));
  for (const w of [-0.3, 0.3]) F.box(1, 0.01, 0.05, 0, Y, w, P0.postD);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const u = -0.5 + (i + 0.5) / n, c = i === v % n ? P1.mat : vary(P0.post, i, v, 0.2);
    F.box(1 / n - 0.008, 0.012, 1, u, Y + 0.008, 0, c);
    for (const w of [-0.3, 0.3]) for (const s of [-1, 1]) F.box(0.006, 0.003, 0.006, u + s * 0.03, Y + 0.02, w, 0x3a3a3c);
  }
}

/** Les dalles du Moderne : basalte taillé au carré, joints de corail, une dalle gravée d'un motif de tapa */
function cutBasalt(F: Fr, v: number) {
  F.box(1, Y, 1, 0, 0, 0, CORAL);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) F.box(0.235, 0.012, 0.235, -0.375 + i * 0.25, Y, -0.375 + j * 0.25, vary(FLOOR, i + j * 4, v, 0.14));
  if (v % 2 === 0) {
    const u = -0.125, w = 0.125;
    for (let k = 0; k < 4; k++) F.add(new THREE.CircleGeometry(0.022, 3).rotateX(-PI / 2), u - 0.075 + k * 0.05, Y + 0.0125, w, P1.ochre, 0);
    F.box(0.2, 0.002, 0.006, u, Y + 0.0125, w + 0.04, P1.ochre);
  }
  for (let k = 0; k < 3; k++) F.add(new THREE.ConeGeometry(0.008, 0.04, 3), 0.125 + k * 0.006, Y, -0.002 - k * 0.005, GRASS);
}

/** Les dalles de nacre du Futuriste : chevrons tressés de nacre claire et grise, les joints lumineux violets */
function nacreSlabs(F: Fr, v: number) {
  F.box(1, Y, 1, 0, 0, 0, P5.neon, 0, 'neon');
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const u = -0.333 + i * 0.333, w = -0.333 + j * 0.333, c = (i + j + v) % 2 ? P5.shell : P5.shellD;
    F.box(0.32, 0.014, 0.32, u, Y, w, c);
    for (let k = 0; k < 3; k++) F.box(0.2, 0.003, 0.02, u, Y + 0.014, w - 0.08 + k * 0.08, k % 2 ? P5.weave : dark(c, 0.92), (i + j) % 2 ? 0.5 : -0.5);
  }
}

// ---------- Les bancs ----------

/** Une pierre de basalte ronde posée au sol (pied de banc), sa face un peu plus claire */
function stone(F: Fr, u: number, w: number, r: number, i: number, c = P0.basaltL) {
  F.add(new THREE.DodecahedronGeometry(r, 0).scale(1, 0.75, 1), u, r * 0.6, w, vary(c, i, 7, 0.2), i * 1.3);
}

/** Une souche : le fût, son dessus clair et ses cernes */
function stump(F: Fr, u: number, w: number, h: number, r = 0.045) {
  F.cyl(r, r * 1.15, h, 7, u, 0, w, P0.postD);
  F.cyl(r * 0.96, r * 0.96, 0.004, 7, u, h, w, 0xd8b88a);
  F.add(new THREE.TorusGeometry(r * 0.55, 0.002, 3, 7).rotateX(PI / 2), u, h + 0.004, w, 0xa8885a);
}

/** Une natte tressée de pandanus posée au sol, ses rangs de trame et sa bordure */
function mat(F: Fr, u: number, w: number, wd: number, d: number, ry = 0, c = PANDANUS) {
  const G = F.sub(u, 0, w, ry);
  G.box(wd, 0.006, d, 0, 0.004, 0, c);
  // (la trame en damier : des rangs en long, d'autres en travers)
  for (let k = 0; k < 4; k++) G.box(wd, 0.0065, 0.008, 0, 0.004, -d / 2 + (k + 0.5) * (d / 4), dark(c, 0.86));
  for (let k = 0; k < 6; k++) G.box(0.008, 0.0068, d, -wd / 2 + (k + 0.5) * (wd / 6), 0.004, 0, dark(c, 0.92));
  G.box(wd + 0.01, 0.007, 0.01, 0, 0.004, d / 2, dark(c, 0.7));
}

/** Une étoffe de tapa jetée à plat sur le banc : crème, sa frise brune en dents, son bord qui retombe devant */
function cloth(F: Fr, u: number, y: number, wd: number, d: number, v: number) {
  F.box(wd, 0.004, d, u, y, 0, P0.tapa);
  for (let k = 0; k < 4; k++) F.add(new THREE.CircleGeometry(0.009, 3).rotateX(-PI / 2), u - wd / 2 + (k + 0.5) * (wd / 4), y + 0.0025, 0, v % 2 ? P0.tapaBrown : P0.tapaBlack, 0);
  F.box(wd, 0.03, 0.004, u, y - 0.03, d / 2, P0.tapa);
  F.box(wd, 0.006, 0.0045, u, y - 0.012, d / 2, P0.tapaBrown);
}

/** La coupe de coco (le bol de bois dur pour l'eau ou le kava) */
function cup(F: Fr, u: number, w: number) {
  F.add(new THREE.SphereGeometry(0.022, 7, 4, 0, PI * 2, PI / 2, PI / 2), u, 0.022, w, P1.carved);
  F.cyl(0.019, 0.019, 0.003, 7, u, 0.019, w, 0x7a5a3a);
}

function bench0(F: Fr, v: number) {
  // le rondin de cocotier sur deux pierres, une natte au pied, la coupe de coco, des calebasses
  for (const s of [-1, 1]) stone(F, s * 0.16, 0, 0.045, s + 2);
  F.add(new THREE.CylinderGeometry(0.036, 0.04, 0.44, 7).rotateZ(PI / 2), 0, 0.085, 0, P0.post, 0, false, 0);
  for (let k = 0; k < 5; k++) F.add(new THREE.TorusGeometry(0.039, 0.003, 3, 7).rotateY(PI / 2), -0.16 + k * 0.08, 0.085, 0, dark(P0.post, 0.78));
  for (const s of [-1, 1]) F.cyl(0.035, 0.035, 0.004, 7, s * 0.222, 0.067, 0, 0xd8b88a);
  mat(F, 0, 0.17, 0.36, 0.14);
  cup(F, 0.12, 0.17);
  gourds(F, -0.3, -0.12, 2, v + 1);
  bush(F, 0.34, -0.14, 0.7, 0xf2c84a);
}

function bench1(F: Fr, v: number) {
  // la planche brute sur deux souches, l'écorce encore aux bords ; une natte roulée, le tapa jeté, une calebasse
  for (const s of [-1, 1]) stump(F, s * 0.15, 0, 0.08);
  F.box(0.44, 0.022, 0.13, 0, 0.08, 0, P0.post);
  for (const s of [-1, 1]) F.box(0.44, 0.016, 0.012, 0, 0.082, s * 0.068, P0.postD);
  F.box(0.004, 0.023, 0.13, 0.08, 0.08, 0, dark(P0.post, 0.8));
  cloth(F, -0.05, 0.104, 0.12, 0.13, v);
  rolledMats(F, 0.3, -0.14, 0.4, 2);
  gourds(F, -0.3, 0.14, 2, v + 3);
  for (const [u, w] of [[-0.36, -0.12], [0.36, 0.16]]) F.add(new THREE.ConeGeometry(0.018, 0.05, 3), u, 0, w, GRASS);
  // (une poule qui picore sous le banc, une fois sur deux)
  if (v % 2 === 0) hen(F, 0.12, 0.16, 0.8);
}

function bench2(F: Fr, v: number) {
  // la planche épaisse sur deux blocs de basalte taillés, son motif gravé ; nattes au pied, le bol du kava, un tiare en fleur
  for (const s of [-1, 1]) { F.box(0.07, 0.08, 0.12, s * 0.15, 0, 0, P0.basalt); F.box(0.074, 0.006, 0.124, s * 0.15, 0.078, 0, P0.basaltL); }
  F.box(0.46, 0.03, 0.15, 0, 0.086, 0, P1.carved);
  for (let k = 0; k < 6; k++) F.add(new THREE.CircleGeometry(0.01, 3), -0.15 + k * 0.06, 0.1, 0.0755, dark(P1.carved, 0.7), 0, false, k % 2 ? PI / 2 : -PI / 2);
  mat(F, 0, 0.2, 0.4, 0.13);
  mat(F, -0.04, -0.2, 0.3, 0.1, 0.1, dark(PANDANUS, 0.92));
  cup(F, 0.3, 0.16);
  F.box(0.006, 0.05, 0.006, 0.3, 0, 0.16, 0x7a5a3a);
  gourds(F, -0.32, 0.12, 3, v + 5);
  bush(F, 0.36, -0.16, 0.8, 0xf6f2e6);
  if (v % 2) hen(F, -0.14, 0.2, -0.6, 0x2a221e);
}

function bench3(F: Fr, v: number) {
  // le banc de bois à dossier des missions : planches sur deux souches, dossier de deux traverses, un coussin de natte ;
  // la torche de bambou, une caisse de coprah
  for (const s of [-1, 1]) { stump(F, s * 0.16, 0, 0.075, 0.04); F.box(0.03, 0.15, 0.03, s * 0.19, 0.075, -0.055, P0.postD); }
  for (let k = 0; k < 3; k++) F.box(0.44, 0.012, 0.038, 0, 0.08, -0.04 + k * 0.042, vary(P0.post, k, v, 0.2));
  for (const y of [0.15, 0.2]) F.box(0.42, 0.03, 0.014, 0, y, -0.058, vary(P0.post, Math.round(y * 100), v, 0.2));
  F.box(0.14, 0.012, 0.1, -0.08, 0.094, 0.01, P1.mat);
  F.cyl(0.008, 0.01, 0.36, 5, 0.34, 0, -0.16, P0.bamboo);
  F.cyl(0.016, 0.012, 0.04, 6, 0.34, 0.36, -0.16, P0.thatchD);
  F.flame(0.34, 0.41, -0.16, 0.6);
  F.box(0.12, 0.08, 0.09, -0.33, 0, 0.12, P3.copra);
  F.box(0.124, 0.008, 0.094, -0.33, 0.07, 0.12, dark(P3.copra, 0.75));
}

function bench4(F: Fr, v: number) {
  // la longue planche de bois lamellé sur deux blocs de basalte, un coussin à motif de tapa ; la planche de surf appuyée,
  // la plante en pot de terre
  for (const s of [-1, 1]) F.box(0.08, 0.08, 0.13, s * 0.15, 0, 0, P0.basalt);
  F.box(0.48, 0.026, 0.15, 0, 0.08, 0, P4.glulam);
  for (let k = 0; k < 3; k++) F.box(0.48, 0.0265, 0.004, 0, 0.08, -0.05 + k * 0.05, P4.glulamD);
  cloth(F, 0.1, 0.108, 0.12, 0.15, v);
  const G = F.sub(0.33, 0, -0.06, 0.2);
  G.add(new THREE.CapsuleGeometry(0.03, 0.22, 2, 6).scale(1, 1, 0.25), 0, 0.15, 0, [0xf4f0e8, 0xe0b04a, 0x3e6aa8][v % 3], 0, false, 0.15);
  F.cyl(0.045, 0.035, 0.07, 8, -0.33, 0, -0.18, 0xb8683a);
  bush(F, -0.33, -0.18, 0.9, 0xd8503a);
  F.sphere(0.03, -0.33, 0.12, -0.18, LEAF);
  // le chien couché à l'ombre du banc
  dog(F, 0.06, 0.17, 0.3, 0xc8a070, true);
}

function bench5(F: Fr, v: number) {
  // la coque de nacre sur deux pierres de basalte, son liseré violet, le coussin tressé ; la lampe de nacre à côté
  for (const s of [-1, 1]) stone(F, s * 0.15, 0, 0.05, s + 4, P0.basalt);
  F.add(new THREE.CylinderGeometry(0.08, 0.08, 0.46, 10, 1, true, PI * 0.15, PI * 0.7).rotateZ(PI / 2).scale(1, 0.5, 1), 0, 0.12, 0, P5.shell);
  F.box(0.44, 0.012, 0.11, 0, 0.088, 0, P5.shellD);
  F.box(0.44, 0.004, 0.004, 0, 0.096, 0.056, P5.neon, 0, 'neon');
  F.box(0.18, 0.012, 0.09, (v % 2 ? 1 : -1) * 0.1, 0.1, 0, P5.weave);
  shellLamp(F, 0.33, -0.12, 0.24);
  mat(F, -0.05, 0.19, 0.3, 0.1, 0, P5.weave);
}

export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts): boolean {
  const v = o.v ?? 0;
  switch (kind) {
    case 'paving':
      if (age === 0) paving0(F, v);
      else if (age <= 2) paepae(F, v, age === 2);
      else if (age === 3) boards(F, v);
      else if (age === 4) cutBasalt(F, v);
      else nacreSlabs(F, v);
      return true;
    case 'bench':
      [bench0, bench1, bench2, bench3, bench4, bench5][Math.min(5, age)](F, v);
      return true;
    default:
      return false;
  }
}
