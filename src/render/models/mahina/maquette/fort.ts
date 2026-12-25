import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Glow, Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H, neonWord } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { jeep } from '../../../garrison';
import { tilted } from '../../../stable';
import { TEAM_A } from '../../../teamPaint';
import { P0, P1, P3, P4, P5, cloth, dark } from '../kit';
import { canoeHull, cocotier, coconutCrab, facet, fern, hen, hullRoof, nacreShell, palmRoof, pig, pod, smokeAt, soil, soup, starRing, solarSail, tapaBand, tapaRing, tinRoof, up, vaa } from '../pieces';
import { BLACK, BRASS, LIT, NIGHT, REDX, colors, gasLamp, kid, lamp4, lamp5, rope, still, troop } from './frontForge';
import { dot, elder, sitDog } from './temple';
import { foam, pool, spout } from './well';

/**
 * Le fort de la tête de pont des Mahina (6 × 6, un seul par partie) façon maquette (lot 13l, 25 déc. 2026), âges 3 à 5, la porte
 * vers +z. À chaque âge la même enceinte basse et arrondie (`rampart` : son chemin de ronde, ses casemates éclairées tournées
 * vers la cour), ses quatre tours rondes et notre drapeau ; la cour est toute à une seule histoire.
 * - Âge 3, le château de sable : les sapeurs ont bâti dans la cour un château plus haut que le vrai. Un seau grand comme une
 *   case, pendu à sa grue à vapeur, démoule la dernière tour ; et un petit vient de taper dans son ballon.
 * - Âge 4, l'îlot imprenable : la cour est un bassin d'exercice. Chaque matin toute l'armée débarque sur l'îlot, de partout à la
 *   fois ; une grand-mère y tricote. 365 à 0, elle n'a que ses savates.
 * - Âge 5, la corde à sauter : deux gamines, en haut de leurs tours de nacre, balancent une corde grande comme le fort. Toute la
 *   garnison saute en mesure (la corde et les sauts partagent l'horloge des foules), le général attend le bon moment.
 */
const PI = Math.PI;

// ---------- L'enceinte ----------

/** Demi-longueur et rayon du stade de l'enceinte, demi-largeur de la porte, longueur du chemin de ronde */
const HM = 0.45, RR = 2.28, GATE = 0.3, LEN = 2 * (HM - GATE) + 2 * PI * RR + 2 * HM;
/** Un point de l'enceinte : `t` de 0 (à droite de la porte) à 1 (à sa gauche), écarté de `d` vers le large ; [x, z, normale] */
function along(t: number, d: number): [number, number, number, number] {
  const a = HM - GATE, q = PI * RR; let s = t * LEN, x = 0, z = 0, nx = 0, nz = 1;
  if (s < a) { x = GATE + s; z = RR; } else if ((s -= a) < q) { const w = PI / 2 - s / RR; nx = Math.cos(w); nz = Math.sin(w); x = HM + RR * nx; z = RR * nz; }
  else if ((s -= q) < 2 * HM) { x = HM - s; z = -RR; nz = -1; } else if ((s -= 2 * HM) < q) { const w = -PI / 2 - s / RR; nx = Math.cos(w); nz = Math.sin(w); x = -HM + RR * nx; z = RR * nz; }
  else { x = -HM + (s - q); z = RR; }
  return [x + nx * d, z + nz * d, nx, nz];
}
/** Repère posé sur l'enceinte, face à la cour (`out` : face au large), monté de `y` */
function onRing(f: Lean, t: number, d: number, y = 0, out = false): Lean { const [x, z, nx, nz] = along(t, d); return up(f, y).sub(x, z, out ? Math.atan2(nx, nz) : Math.atan2(-nx, -nz)); }
/** Bande de l'enceinte d'un profil [écart, hauteur] au suivant ; `wave` : la hauteur ondule de tant */
function band(f: Lean, a: [number, number], b: [number, number], n: number, c: number, o: { wa?: number; wb?: number; glow?: Glow; t0?: number; t1?: number } = {}) {
  const P: number[] = [], t0 = o.t0 ?? 0, t1 = o.t1 ?? 1, at = (i: number, q: [number, number], w = 0): V3 => { const [x, z] = along(t0 + ((t1 - t0) * i) / n, q[0]); return [x, q[1] + w * (0.5 - 0.5 * Math.cos((i / n) * PI * 2 * Math.round(n / 4))), z]; };
  for (let i = 0; i < n; i++) { const A = at(i, a, o.wa), B = at(i + 1, a, o.wa), C = at(i + 1, b, o.wb), D = at(i, b, o.wb); P.push(...A, ...B, ...C, ...A, ...C, ...D); }
  soup(f, P, 0, 0, 0, c, o.glow ?? false);
}
interface Works { teeth?: [number, number]; wall: number; trim: number; walk: number; in: number; door: number }
/** L'enceinte : fruit, crête en vagues, chemin de ronde, mur de la cour et ses casemates éclairées. ~900 triangles, 130 de loin */
function rampart(f: Lean, W: Works, far: boolean, wave = 0.07) {
  const n = far ? 18 : 64, h = 0.3, w = far ? 0 : wave;
  band(f, [0.11, 0], [0.03, h + (far ? wave / 2 : 0)], n, W.wall, { wb: w });
  if (far) { if (W.teeth) band(f, [0.08, 0.17], [0.066, 0.215], n, 0x8a5c42); band(f, [0.03, h + wave / 2], [-0.2, h - 0.04], n, W.walk); band(f, [-0.2, h - 0.04], [-0.2, 0], n, W.in); return; }
  band(f, [0.03, h], [-0.035, h], n, dark(W.wall, 1.05), { wa: w, wb: w }); band(f, [-0.035, h], [-0.035, h - 0.07], n, dark(W.wall, 0.86), { wa: w });
  band(f, [-0.035, h - 0.07], [-0.21, h - 0.07], 32, W.walk); band(f, [-0.225, h - 0.055], [-0.225, h - 0.085], 32, W.trim); band(f, [-0.2, h - 0.055], [-0.225, h - 0.055], 32, W.trim);
  band(f, [-0.21, h - 0.085], [-0.21, 0], 32, W.in);
  if (W.teeth) for (let k = 0; k < 64; k++) { const a = along((k + 0.06) / 64, 0.074), b = along((k + 0.94) / 64, 0.074), c = along((k + 0.5) / 64, 0.064); facet(f, [[a[0], 0.17, a[1]], [b[0], 0.17, b[1]], [c[0], 0.225, c[1]]], W.teeth[k % 2]); }
  for (let k = 0; k < 18; k++) {
    const g = onRing(f, (k + 0.5) / 18, -0.212); g.plate(0.15, 0.19, 0.01, 0, 0, 0.004, W.trim); g.plate(0.112, 0.165, 0.01, 0, 0, 0.007, k % 3 === 1 ? W.door : LIT, k % 3 !== 1); g.shell('tb', 0.006, 0.165, 0.004, 0, 0, 0.014, W.door);
  }
}
/** Les places des quatre tours (dans l'épaisseur du mur) */
const TOWERS = [0.128, 0.372, 0.628, 0.872];
/** Pièce de rempart, la bouche vers le large : fût, bouche, affût. 60 triangles */
function gun(f: Lean, t: number, c: number, carriage: number) {
  const g = onRing(f, t, -0.1, 0.23, true); g.box(0.07, 0.035, 0.12, 0, 0.012, -0.03, carriage); g.add(new THREE.CylinderGeometry(0.022, 0.028, 0.24, 7, 1, true).rotateX(PI / 2 - 0.12), 0, 0.075, 0.05, c); g.add(new THREE.CircleGeometry(0.018, 7), 0, 0.089, 0.168, 0x1c1a1c); g.ball(0.026, 0, 0.06, -0.07, c); g.add(new THREE.TorusGeometry(0.026, 0.006, 3, 7).rotateX(-0.12), 0, 0.088, 0.16, BRASS);
}
/** Un soldat sur le chemin de ronde ; `out` : il regarde le large */
const watch = (K: ModelKit, f: Lean, t: number, o: FolkO = {}, out = false) => troop(K, onRing(f, t, -0.12, 0.23, out), 0, 0, 0, o);

/** Le sol de la cour, jusqu'au pied du mur et sous la porte */
function yard(f: Lean, c: number, far: boolean) { pod(f, 0, -0.005, 0, 2 * HM, [[RR - 0.18, 0], [0, 0.001]], c, { segs: far ? 5 : 9 }); f.shell('bfdrl', 0.6, 0.004, 0.75, 0, -0.008, RR + 0.02, c); }

// ---------- Âge 3 : le château de sable ----------

const DRY = 0xeccf92, SHADE = 0xd9b878, WET = 0xbf9a62, SHELLS = [0xfaf4ea, 0xf0b8a8, 0xe8d8f0, 0xf6e0b0];
/** Coquille Saint-Jacques en éventail, plaquée face à +z. 5 triangles */
function scallop(f: Lean, x: number, y: number, z: number, s: number, c: number, ry = 0) { const g = up(f.sub(x, z, ry), y); for (let k = 0; k < 5; k++) { const a = 0.35 + (k / 5) * 2.44, b = 0.35 + ((k + 1) / 5) * 2.44; facet(g, [[0, 0, 0.008], [Math.cos(a) * s, Math.sin(a) * s, 0.004], [Math.cos(b) * s, Math.sin(b) * s, 0.004]], k % 2 ? c : dark(c, 0.86)); } }
/** Couronne de créneaux en pâtés */
function crown(f: Lean, r: number, y: number, n: number, c: number, s = 0.06) { for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; f.sub(Math.sin(a) * r, Math.cos(a) * r, a).shell('b', s, s * 0.9, s * 0.7, 0, y, 0, k % 2 ? c : dark(c, 0.95)); } }
/** Tour démoulée du seau : plus large en bas, la trace des deux cercles du seau, ses créneaux, sa fenêtre. 130 triangles, 28 de loin */
function pail(f: Lean, x: number, y: number, z: number, k: number, c: number, far: boolean, lit = true) {
  const g = up(f, y).sub(x, z, 0, k), n = far ? 7 : 12; g.cup(0.19, 0.25, 0.46, n, 0, 0, 0, c); if (far) return;
  for (const [h, r] of [[0.1, 0.241], [0.32, 0.212]]) g.wall(r, r + 0.004, 0.026, n, 0, h, 0, dark(c, 0.86)); crown(g, 0.165, 0.46, 7, c);
  if (lit) for (const a of [0.2, 2.3, 4.4]) { const q = g.sub(Math.sin(a) * 0.224, Math.cos(a) * 0.224, a); q.plate(0.044, 0.08, 0.01, 0, 0.19, -0.002, LIT, 'neon'); scallop(q, 0, 0.275, 0.004, 0.03, SHELLS[0]); }
}
/** La courtine entre deux tours, ses créneaux et ses coquillages */
function curtain(f: Lean, a: [number, number], b: [number, number], y: number, h: number, c: number, far: boolean) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = up(f, y).sub((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])); g.shell('brl', L, h, 0.15, 0, 0, 0, c); if (far) return;
  const n = Math.round((L - 0.4) / 0.12); for (let i = 0; i < n; i++) g.shell('b', 0.062, 0.05, 0.15, (i - (n - 1) / 2) * 0.12, h, 0, dark(c, i % 2 ? 1 : 0.95));
  for (const s of [-1, 1]) { const q = g.sub(0, 0, s > 0 ? 0 : PI); for (let i = 0; i < n - 1; i++) scallop(q, (i - (n - 2) / 2) * 0.12, h * 0.55, 0.076, 0.034, SHELLS[(i + (s > 0 ? 0 : 2)) % 4]); }
}
/** Le château de sable, au centre de (x, z) : sa douve, quatre tours, le donjon à trois étages et sa rampe */
function sandcastle(f: Lean, far: boolean) {
  const n = far ? 9 : 18, y = 0.09, C: [number, number][] = [[-0.76, 0.62], [0.76, 0.62], [0.76, -0.62], [-0.76, -0.62]];
  f.wall(1.28, 1.46, 0.045, n, 0, 0, 0, SHADE); f.wall(1.2, 1.28, 0.012, n, 0, 0.034, 0, WET); pool(f, 0, 0.036, 0, 1.25, n); f.cup(1.03, 1.14, 0.075, n, 0, 0.015, 0, DRY);
  for (let k = 0; k < 4; k++) { const a = C[k], b = C[(k + 1) % 4]; if (k === 0) { curtain(f, a, [-0.12, 0.62], y, 0.22, DRY, far); curtain(f, [0.12, 0.62], b, y, 0.22, DRY, far); } else curtain(f, a, b, y, 0.22, DRY, far); }
  C.forEach(([x, z], k) => pail(f, x, y, z, k === 1 ? 1 : 1.02, k === 1 ? WET : DRY, far, k !== 1));
  // la porte : son arche, la grande coquille, le bâton de glace en guise de pont-levis
  f.shell('b', 0.38, 0.32, 0.2, 0, y, 0.62, DRY); f.plate(0.15, 0.2, 0.01, 0, y, 0.722, LIT, 'neon'); f.box(0.17, 0.014, 0.42, 0, 0.082, 0.96, 0xe2c898);
  if (!far) { scallop(f, 0, y + 0.2, 0.728, 0.1, SHELLS[1]); for (const s of [-1, 0, 1]) f.shell('b', 0.08, 0.05, 0.2, s * 0.14, y + 0.32, 0.62, DRY); for (const s of [-1, 1]) f.ball(0.036, s * 0.12, y + 0.04, 0.74, SHELLS[0]); f.cyl(0.085, 0.085, 0.014, 8, 0, 0.082, 1.17, 0xe2c898); f.cyl(0.085, 0.085, 0.014, 8, 0, 0.082, 0.75, 0xe2c898); }
  // le donjon : trois étages, chacun ses créneaux, ses fenêtres et sa ceinture de coquillages ; la pointe coulée à la main
  const D = up(f.sub(0, -0.1), y), T: V3[] = [[0.42, 0, 0.42], [0.3, 0.42, 0.32], [0.18, 0.74, 0.24]];
  T.forEach(([r, b, h], i) => {
    D.cup(r * 0.9, r, h, far ? 8 : 14, 0, b, 0, i === 1 ? SHADE : DRY); if (far) return;
    crown(D, r * 0.82, b + h, 10 - i * 2, i === 1 ? SHADE : DRY, 0.062 - i * 0.008); D.wall(r * 0.915, r * 0.925, 0.024, 14, 0, b + h - 0.05, 0, dark(DRY, 0.84));
    const m = 8 - i * 2; for (let k = 0; k < m; k++) { const a = ((k + (i % 2 ? 0.5 : 0)) / m) * PI * 2, q = D.sub(Math.sin(a) * r * 0.95, Math.cos(a) * r * 0.95, a); q.plate(0.05, 0.085, 0.014, 0, b + h * 0.36, 0, LIT, i === 1 ? true : 'neon'); scallop(q, 0, b + h * 0.36 + 0.09, 0.006, 0.036, SHELLS[(k + i) % 4]); }
  });
  if (far) { D.cone(0.13, 0.26, 6, 0, 0.98, 0, DRY); return; }
  for (let k = 0; k < 5; k++) D.add(new THREE.IcosahedronGeometry(0.115 - k * 0.02, 0).scale(1, 0.62, 1), (k % 2 ? 1 : -1) * 0.01, 1.0 + k * 0.05, 0, k % 2 ? WET : SHADE, false, 0, 0, k);
  D.tube([0, 1.2, 0], [0, 1.4, 0], 0.006, P0.bamboo, false, 4); facet(D, [[0, 1.39, 0], [0, 1.28, 0], [0.17, 1.325, 0.03]], REDX, true);
  // les petites tours coulées, goutte à goutte
  for (const [x, z, s] of [[-0.42, 0.32, 1], [0.4, 0.36, 0.8], [-0.5, -0.36, 1.15], [0.5, -0.34, 1]] as V3[]) for (let k = 0; k < 4; k++) f.add(new THREE.IcosahedronGeometry((0.075 - k * 0.015) * s, 0).scale(1, 0.75, 1), x + (k % 2 ? 0.01 : -0.01), y + (0.03 + k * 0.065) * s, z, k % 2 ? WET : SHADE, false, 0, 0, k * 1.3);
}
/** Seau de plage géant, l'ouverture en bas, pendu par ses deux oreilles en (x, y, z) (y : le bord). 150 triangles, 40 de loin */
function bucket(f: Lean, x: number, y: number, z: number, c: number, far: boolean) {
  tilted(f, x, y, z, 0.5, 0.09, (g) => {
    const n = far ? 8 : 14; g.wall(0.215, 0.285, 0.5, n, 0, 0, 0, c); g.add(new THREE.CircleGeometry(0.215, n).rotateX(-PI / 2), 0, 0.5, 0, dark(c, 0.86)); g.add(new THREE.CircleGeometry(0.27, n).rotateX(PI / 2), 0, 0.02, 0, 0x4a2018); if (far) return;
    g.wall(0.262, 0.272, 0.09, n, 0, 0.12, 0, P3.lime); g.wall(0.296, 0.298, 0.032, n, 0, -0.004, 0, dark(c, 0.72)); g.wall(0.224, 0.228, 0.024, n, 0, 0.47, 0, dark(c, 0.72));
    for (let k = 0; k < 14; k++) { const a = ((k + 0.5) / 14) * PI * 2; const q = g.sub(Math.sin(a) * 0.272, Math.cos(a) * 0.272, a); facet(q, [[-0.05, 0.125, 0.004], [0.05, 0.125, 0.004], [0, 0.205, -0.006]], k % 2 ? P0.tapaBrown : P0.tapaBlack); }
    for (const s of [-1, 1]) { g.box(0.03, 0.07, 0.05, s * 0.222, 0.43, 0, BRASS); g.tube([s * 0.226, 0.48, 0], [0, 0.74, 0], 0.007, BLACK, false, 4); }
  });
}
/** La grue à vapeur sur ses quatre roues, sa flèche jusqu'à `hook` (repère de `f`) */
function crane(K: ModelKit | null, f: Lean, x: number, z: number, hook: V3, c: number, far: boolean) {
  const ry = Math.atan2(-(hook[2] - z), hook[0] - x), g = f.sub(x, z, ry), L = Math.hypot(hook[0] - x, hook[2] - z), y = hook[1];
  g.box(0.56, 0.06, 0.34, -0.06, 0.07, 0, 0x4a4a50); g.box(0.26, 0.24, 0.28, -0.02, 0.13, 0, c); g.box(0.32, 0.024, 0.34, -0.02, 0.37, 0, dark(c, 0.7)); g.add(new THREE.CylinderGeometry(0.105, 0.105, 0.24, far ? 6 : 10).translate(0, 0.12, 0), -0.24, 0.13, 0, 0x3a3a40); g.cyl(0.028, 0.034, 0.26, far ? 4 : 7, -0.24, 0.37, 0, BLACK);
  const J = (t: number, s: number): V3 => [0.12 + (L - 0.12) * t, 0.2 + (y - 0.2) * t, s * 0.06 * (1 - t)];
  for (const s of [-1, 1]) g.tube(J(0, s), J(1, s), 0.013, c, false, far ? 3 : 4); g.tube([-0.12, 0.4, 0], J(1, 0), 0.005, BLACK, false, 3); if (far || !K) return;
  for (let k = 0; k < 7; k++) g.tube(J(k / 7, k % 2 ? 1 : -1), J((k + 1) / 7, k % 2 ? -1 : 1), 0.005, dark(c, 0.8), false, 3);
  for (const u of [-0.24, 0.1]) for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 10).rotateX(PI / 2), u, 0.075, s * 0.18, 0x2e2e34); g.add(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 6).rotateX(PI / 2), u, 0.075, s * 0.181, BRASS); }
  for (const h of [0.2, 0.32]) g.wall(0.108, 0.108, 0.014, 10, -0.24, h, 0, BRASS); g.wall(0.04, 0.03, 0.03, 7, -0.24, 0.62, 0, BLACK); g.plate(0.05, 0.05, 0.01, 0, 0.17, 0, LIT, true, 0, 0);
  for (const s of [-1, 1]) g.plate(0.17, 0.1, 0.006, -0.02, 0.24, 0, LIT, true, 0, s > 0 ? 0 : PI); g.plate(0.17, 0.11, 0.006, -0.02, 0.24, 0.139, 0x2a2a30); g.add(new THREE.CircleGeometry(0.05, 7).rotateY(-PI / 2), -0.347, 0.24, 0, LIT, true);
  g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.024, 8).rotateX(PI / 2), L, y, 0, BRASS); troop(K, g, -0.02, 0.1, 0, { y: 0.14, R: [0.05, 0.27, 0.06] }); smokeAt(K, g, -0.24, 0.68, 0, 2);
}
/** Pelle de plage géante, plantée en (x, z), penchée de `rz` vers -x tourné de `ry`. 80 triangles, 22 de loin */
function spade(f: Lean, x: number, z: number, ry: number, rz: number, c: number, far: boolean) {
  tilted(f, x, 0, z, ry, rz, (g) => { g.shell('b', 0.26, 0.26, 0.022, 0, -0.06, 0, c); for (const s of [-1, 1]) g.box(0.024, 0.26, 0.05, s * 0.13, -0.06, 0.018, dark(c, 0.82)); g.tube([0, 0.2, 0], [0, 0.82, 0], 0.022, 0xe8c078, false, far ? 4 : 6); g.tube([-0.09, 0.98, 0], [0.09, 0.98, 0], 0.02, c, false, far ? 3 : 5); if (far) return; for (const s of [-1, 1]) g.tube([0, 0.82, 0], [s * 0.085, 0.98, 0], 0.017, c, false, 5); g.wall(0.03, 0.03, 0.05, 6, 0, 0.19, 0, dark(c, 0.8)); });
}
/** Garde en plein plongeon, de (x, z) vers la cible, les bras devant */
function diver(K: ModelKit, f: Lean, x: number, y: number, z: number, to: [number, number], lie = -1.35) { tilted(f, x, y, z, Math.atan2(-(to[1] - z), to[0] - x), lie, (g) => { troop(still(K), g, 0, 0, PI / 2, { L: [-0.03, 0.265, 0.035], R: [0.03, 0.265, 0.035], step: 0.024 }); }); }

/** Tour ronde de l'âge 3 : chaux, frise de tapa, son chapeau de tôle sur quatre poteaux, sa lanterne. 200 triangles, 40 de loin */
function tower3(f: Lean, t: number, roof: number, far: boolean) {
  const g = onRing(f, t, -0.09, 0, true), n = far ? 7 : 12; g.cup(0.27, 0.33, 0.5, n, 0, 0, 0, P3.lime); if (far) { g.cone(0.36, 0.2, 6, 0, 0.72, 0, roof); g.wall(0.1, 0.1, 0.22, 4, 0, 0.5, 0, LIT, true); return g; }
  tapaRing(g, 0, 0.36, 0, 0, 0.285, 0.055, { segs: 7 }); g.wall(0.3, 0.29, 0.05, n, 0, 0.5, 0, P3.limeD); g.wall(0.27, 0.27, 0.05, n, 0, 0.5, 0, P3.limeD);
  for (const a of [-0.7, 0.7, 2.6, 3.7]) { const q = g.sub(Math.sin(a) * 0.306, Math.cos(a) * 0.306, a); q.plate(0.05, 0.1, 0.01, 0, 0.19, 0, LIT, true); }
  for (let k = 0; k < 4; k++) { const a = (k + 0.5) * (PI / 2); g.tube([Math.sin(a) * 0.24, 0.5, Math.cos(a) * 0.24], [Math.sin(a) * 0.24, 0.76, Math.cos(a) * 0.24], 0.011, P1.carved, false, 4); }
  tinRoof(g, 0, 0.75, 0, 0, 0.36, 0.2, roof, { segs: 6, rust: 0.06 }); g.box(0.04, 0.05, 0.04, 0, 0.7, 0, LIT, true); return g;
}

function sandFort(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), roof = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], pail1 = [0xd8432e, 0x3e6ea8, 0xe0962c][v], shov = [0x3e6ea8, 0xe0962c, 0xd8432e][v], C = f.sub(-0.32, -0.36), W: Works = { wall: P3.lime, trim: P3.limeD, walk: 0xcdbd9c, in: dark(P3.lime, 0.93), door: roof, teeth: [P0.tapaBrown, P0.tapaBlack] };
  yard(f, 0xe6d2a6, false); soil(up(f, 0.006), [[0.2, 1.6, 0.42], [-1.6, 1.1, 0.42], [1.65, 0.5, 0.5], [-1.8, -0.4, 0.4]], 0xd8c090, 131); soil(f, [[0, 2.66, 0.32], [-1.5, 2.6, 0.3]], 0xe6d2a6, 133);
  rampart(f, W, false); for (const t of [0.05, 0.2, 0.3, 0.5, 0.7, 0.8, 0.95]) gun(f, t, 0x3e4046, P3.paintGreen);
  TOWERS.forEach((t, i) => { const g = tower3(f, t, roof, false); troop(K, up(g, 0.5), 0, 0.1, PI, i === 0 ? { R: [0.03, 0.17, 0.08], L: [-0.02, 0.17, 0.1] } : i === 2 ? { R: [0.06, 0.2, 0.02] } : {}); });
  // la porte : ses deux piles de chaux, la vieille pirogue de guerre retournée en guise de linteau, ses battants ouverts
  for (const s of [-1, 1]) { f.box(0.17, 0.5, 0.4, s * 0.375, 0, RR - 0.08, P3.lime); f.box(0.2, 0.03, 0.43, s * 0.375, 0.5, RR - 0.08, P3.limeD); f.box(0.02, 0.36, 0.26, s * 0.29, 0.01, RR - 0.32, P3.paintGreen, false, 0, s * 0.35); f.box(0.05, 0.06, 0.05, s * 0.375, 0.24, RR + 0.145, LIT, true); f.box(0.06, 0.012, 0.06, s * 0.375, 0.3, RR + 0.145, BLACK); }
  tilted(f, 0, 0.73, RR - 0.08, 0, PI, (g) => canoeHull(g, 0, 0, 0, 1.5, 0.17, 0.16, 0x8a5c3a, { inside: P1.carvedD })); f.box(0.62, 0.05, 0.05, 0, 0.5, RR - 0.08, P1.carved);
  colors(up(f, 0.53), 0.375, RR - 0.12, 0.62, 3); troop(K, f, -0.52, RR + 0.24, 0.1, { R: [0.06, 0.1, 0.03] }); f.tube([-0.46, 0, RR + 0.27], [-0.46, 0.27, RR + 0.27], 0.005, 0x4a4a50, false, 4);
  // le château, la tour qu'on démoule, la grue
  sandcastle(C, false); const hook: V3 = [0.46, 1.42, 0.27]; bucket(f, 0.45, 0.67, 0.26, pail1, false); crane(K, f, 1.62, -0.42, hook, P3.paintGreen, false); f.tube(hook, [0.45, 1.36, 0.26], 0.006, BLACK, false, 3);
  // le petit et son ballon, la garde qui plonge, l'officier à genoux
  const bx = 0.12, bz = 0.92; f.add(new THREE.IcosahedronGeometry(0.095, 1), bx, 0.56, bz, REDX); f.add(new THREE.TorusGeometry(0.094, 0.014, 4, 12).rotateX(0.6), bx, 0.56, bz, P3.lime);
  kid(K, f, 0.62, 1.74, PI + 0.5, 0xe0b04a, { L: [-0.012, 0.155, 0.035], R: [0.012, 0.155, 0.035], step: 0.05 });
  for (const [x, y, z] of [[-0.62, 0.3, 1.2], [0.74, 0.34, 1.12], [0.42, 0.16, 1.42], [-0.3, 0.12, 1.5]] as V3[]) diver(K, f, x, y, z, [bx, bz]);
  troop(K, f, -0.9, 1.52, 2.5, { L: [-0.03, 0.2, 0.0], R: [0.03, 0.2, 0.0], sit: true, y: 0.03 });
  // le tas de sable et la grande pelle, deux sapeurs, leur brouette
  const S = f.sub(-1.5, 1.2); S.add(new THREE.ConeGeometry(0.34, 0.24, 9, 1, true).translate(0, 0.12, 0), 0, 0, 0, DRY); S.add(new THREE.ConeGeometry(0.2, 0.13, 7, 1, true).translate(0, 0.065, 0), 0.3, 0, 0.1, SHADE); spade(S, -0.05, 0, 0.5, 0.2, shov, false);
  shoveler(K, S, 0.44, 0.34, -2.4); shoveler(K, S, -0.42, 0.2, 1.8); barrow(S, 0.5, -0.12, 0.6, P3.paintGreen);
  // la pompe à bras et ses deux jets : il faut que le sable reste mouillé
  const Q = f.sub(-2.02, -0.42, PI / 2); Q.box(0.2, 0.04, 0.34, 0, 0.05, 0, P3.paintRust); Q.cup(0.07, 0.07, 0.16, 8, 0, 0.09, 0, BRASS); for (const s of [-1, 1]) Q.add(new THREE.CylinderGeometry(0.05, 0.05, 0.025, 8).rotateZ(PI / 2), s * 0.11, 0.05, 0.1, P1.carvedD); Q.tube([-0.24, 0.27, 0], [0.24, 0.24, 0], 0.01, P1.carved, false, 4); Q.tube([0, 0.2, 0], [0, 0.27, 0], 0.012, BRASS, false, 4);
  troop(K, Q, -0.27, 0, PI / 2, { L: [-0.02, 0.25, 0.05], R: [0.02, 0.25, 0.05] }); troop(K, Q, 0.27, 0, -PI / 2, { L: [-0.02, 0.2, 0.05], R: [0.02, 0.2, 0.05] });
  for (const [x, z, ty] of [[-1.72, -0.12, 0.62], [-1.62, -0.86, 0.86]] as V3[]) { const ry = Math.atan2(-0.45 - x, -0.4 - z), g = troop(K, f, x, z, ry, { L: [-0.012, 0.13, 0.06], R: [0.014, 0.135, 0.075], step: 0.03 }); g.tube([0, 0.125, 0.04], [0, 0.17, 0.15], 0.009, BRASS, false, 5); rope(f, [x, 0.09, z], [-1.98, 0.06, -0.42], 0.04, 0.008, 0x8a6a4a); const e = g.w(0, 0.17, 0.15); spout(f, [e[0], e[1] - 0.012, e[2]], [x + (-0.45 - x) * 0.72, ty, z + (-0.4 - z) * 0.72], 0.2, 0.009, 5, 4); }
  // sur le château : ses deux sentinelles, le crabe qui a pris possession des lieux, l'échelle et le poseur de coquillages, la poule
  for (const s of [-1, 1]) troop(K, C, s * 0.24, 0.86, 0, { y: 0.08, R: [0.05, 0.17, 0.03] }); for (const s of [-1, 1]) C.tube([s * 0.24 + 0.05, 0.08, 0.89], [s * 0.24 + 0.05, 0.36, 0.89], 0.0045, 0x4a4a50, false, 3);
  coconutCrab(up(C, 0.098), 0, 1.05, 0.1); hen(up(C, 0.57), -0.76, -0.62, 0.6, 0xf2ece0);
  const E = C.sub(-0.13, 0.22, -0.3); for (const s of [-1, 1]) E.tube([s * 0.035, 0.09, 0.22], [s * 0.035, 0.66, 0.05], 0.007, P0.bamboo, false, 4); for (let k = 0; k < 7; k++) E.tube([-0.035, 0.16 + k * 0.073, 0.2 - k * 0.022], [0.035, 0.16 + k * 0.073, 0.2 - k * 0.022], 0.005, P0.bamboo, false, 3);
  const e1 = troop(K, E, 0, 0.17, PI, { y: 0.33, L: [-0.05, 0.53, 0.03], R: [0.05, 0.53, 0.03] }); scallop(e1, 0, 0.5, 0.05, 0.085, SHELLS[2], 0); scallop(e1, 0, 0.5, 0.045, 0.085, SHELLS[2], PI);
  const e2 = troop(K, C, 0.36, 0.62, 2.6, { y: 0.31, R: [0.03, 0.42, 0.07] }); e2.tube([0.03, 0.42, 0.07], [0.03, 0.47, 0.12], 0.005, P0.bamboo, false, 3);
  // le chien creuse sous la muraille, le sable vole
  const G = f.sub(-1.16, 0.62, 0.9); dig(G);
  // les architectes en chapeau de papier et leur plan ; le colonel, à quatre pattes, démoule ses pâtés avec un tout petit seau
  const A = f.sub(1.18, 1.36, -2.3); A.box(0.3, 0.012, 0.2, 0, 0.13, 0, 0xf4ecd6); for (const s of [-1, 1]) A.box(0.02, 0.13, 0.18, s * 0.11, 0, 0, P0.postD); for (const [x, z, w, d] of [[0, 0.05, 0.16, 0.006], [0, -0.05, 0.16, 0.006], [-0.08, 0, 0.006, 0.1], [0.08, 0, 0.006, 0.1]] as [number, number, number, number][]) A.shell('brlfd', w, 0.001, d, x, 0.143, z, P3.paintBlue);
  for (const [x, c] of [[-0.1, 0xd87890], [0.1, 0x6a9a4a]] as [number, number][]) { const g = kid(K, A, x, -0.17, 0, c, x < 0 ? { R: [0.02, 0.16, 0.1] } : { L: [0.02, 0.1, 0.03], R: [-0.02, 0.115, 0.032] }); paper(g, 0.183); }
  troop(K, A, 0.02, 0.22, PI, { hat: 'cap', hatColor: P3.lime, L: [-0.02, 0.17, 0.03] });
  for (let k = 0; k < 4; k++) pail(f, 1.62 + k * 0.13, 0, 1.02 - k * 0.15, 0.21, k ? DRY : WET, true); const O = troop(K, f, 1.46, 0.92, 0.9, { sit: true, y: 0.02, hat: 'cap', hatColor: P3.lime, R: [0.05, 0.1, 0.1], L: [-0.03, 0.08, 0.09] }); O.wall(0.02, 0.027, 0.045, 7, 0.05, 0.1, 0.12, pail1); O.tube([0.034, 0.145, 0.12], [0.066, 0.145, 0.12], 0.003, BLACK, false, 3);
  // l'étoile de mer du seau à moules, oubliée ; le chef de manœuvre et ses deux fanions
  for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2, g = up(f, 0.004).sub(2.02, 0.12, a); facet(g, [[0, 0.05, 0], [-0.06, 0, 0.075], [0, 0.03, 0.21]], 0xe8b03a); facet(g, [[0, 0.05, 0], [0, 0.03, 0.21], [0.06, 0, 0.075]], 0xc8902a); }
  const B = troop(K, f, 1.05, 0.62, -1.9, { L: [-0.08, 0.2, 0.02], R: [0.08, 0.2, 0.02] }); for (const s of [-1, 1]) { B.tube([s * 0.08, 0.2, 0.02], [s * 0.12, 0.3, 0.02], 0.004, P0.bamboo, false, 3); facet(B, [[s * 0.12, 0.3, 0.02], [s * 0.1, 0.25, 0.02], [s * 0.18, 0.25, 0.02]], REDX, true); }
  // le chemin de ronde : personne ne regarde la mer
  watch(K, f, 0.24, { L: [-0.03, 0.17, 0.05], R: [0.03, 0.17, 0.06] }); watch(K, f, 0.45, { R: [0.06, 0.12, 0.05] }); watch(K, f, 0.55, { sit: true, y: 0.045 }); watch(K, f, 0.76, { L: [-0.05, 0.22, 0.02], R: [0.05, 0.22, 0.02] });
  // le linge, les réverbères, les cocotiers, la pirogue de guerre tirée devant les murs
  linen(f, 0.9, -1.72, 0.1, 0.62, [NIGHT, P3.lime, NIGHT, 0xc83a2a, P3.lime]);
  for (const [x, z] of [[-0.95, 1.86], [0.95, 1.82], [2.2, -0.75], [-2.3, 0.35], [-0.95, -1.95], [0.55, 2.78]]) gasLamp(f, x, z, 0.36);
  [[-2.62, 2.48, 0.72], [2.66, 2.46, 0.82], [-2.6, -2.5, 0.8], [2.64, -2.52, 0.7], [1.75, -1.42, 0.95], [-1.55, -1.62, 0.8]].forEach(([x, z, h], i) => cocotier(f, x, z, h, 31 + i * 7, { lean: 0.1, ry: Math.atan2(z, -x) }));
  vaa(f, -1.46, 0.01, 2.5, 1.0, { ry: -0.36, c: 0x8e4a30 }); fern(f, 2.3, 2.66, 0.13, 4); fern(f, -2.75, 1.9, 0.12, 5); fern(f, 2.82, -1.7, 0.12, 6);
  far3(K, v);
}
/** Sapeur à la pelle, tourné vers +z */
function shoveler(K: ModelKit, f: Lean, x: number, z: number, ry: number) { const g = troop(K, f, x, z, ry, { L: [-0.02, 0.1, 0.06], R: [0.03, 0.15, 0.03], step: 0.03 }); g.tube([0.035, 0.18, 0], [-0.03, 0.05, 0.12], 0.005, P0.bamboo, false, 3); g.box(0.04, 0.008, 0.05, -0.036, 0.035, 0.14, 0x5a5a60); }
/** Brouette pleine */
function barrow(f: Lean, x: number, z: number, ry: number, c: number) { const g = f.sub(x, z, ry); g.shell('b', 0.12, 0.06, 0.15, 0, 0.05, 0, c); g.add(new THREE.OctahedronGeometry(0.07).scale(0.85, 0.7, 1), 0, 0.11, 0, DRY); g.add(new THREE.CylinderGeometry(0.035, 0.035, 0.015, 7).rotateZ(PI / 2), 0, 0.035, 0.1, 0x3a3a40); for (const s of [-1, 1]) { g.tube([s * 0.05, 0.07, -0.05], [s * 0.05, 0.085, -0.18], 0.005, P0.postD, false, 3); g.shell('tb', 0.01, 0.05, 0.01, s * 0.045, 0, -0.05, P0.postD); } }
/** Chapeau de papier plié */
function paper(g: Lean, y: number) { for (const s of [-1, 1]) facet(g, [[-0.04, y, 0], [0, y, s * 0.026], [0, y + 0.045, 0]], s > 0 ? 0xf4ecd6 : 0xd8d0ba, true); for (const s of [-1, 1]) facet(g, [[0.04, y, 0], [0, y, s * 0.026], [0, y + 0.045, 0]], s > 0 ? 0xe8e0ca : 0xd8d0ba, true); }
/** Chien qui creuse, tourné vers +z : l'arrière-train en l'air, le sable derrière lui */
function dig(g: Lean, c = 0xb8865a) { const d = dark(c, 0.72); g.add(new THREE.BoxGeometry(0.045, 0.045, 0.1).rotateX(0.5), 0, 0.055, 0, c); g.add(new THREE.BoxGeometry(0.034, 0.032, 0.04).rotateX(0.7), 0, 0.03, 0.062, c); for (const s of [-1, 1]) { g.shell('tb', 0.012, 0.06, 0.014, s * 0.014, 0, -0.035, c); g.box(0.01, 0.012, 0.014, s * 0.02, 0.05, 0.05, d); } g.tube([0, 0.085, -0.045], [0.012, 0.13, -0.06], 0.006, d, false, 3); g.add(new THREE.ConeGeometry(0.07, 0.05, 6, 1, true), 0.02, 0.025, -0.16, SHADE); for (let k = 0; k < 7; k++) g.add(new THREE.TetrahedronGeometry(0.011), (H(k, 3) - 0.5) * 0.1, 0.06 + H(k, 4) * 0.12, -0.07 - H(k, 5) * 0.1, DRY, false, k, k); }
/** Corde à linge et ses vareuses */
function linen(f: Lean, x: number, z: number, ry: number, L: number, cols: number[]) { const g = f.sub(x, z, ry); for (const s of [-1, 1]) g.tube([s * L / 2, 0, 0], [s * L / 2, 0.3, 0], 0.008, P0.bamboo, false, 4); rope(g, [-L / 2, 0.29, 0], [L / 2, 0.29, 0], 0.02, 0.0028); cols.forEach((c, i) => { const u = ((i + 0.5) / cols.length - 0.5) * L * 0.92, w = L / cols.length * 0.36; facet(g, [[u - w, 0.272, 0], [u - w, 0.15, 0.012], [u + w, 0.15, 0.012], [u + w, 0.272, 0]], c, true); }); }
function far3(K: ModelKit, v: number) {
  if (!K.far) return; const f = new Lean(K.far()), roof = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], W: Works = { wall: P3.lime, trim: P3.limeD, walk: 0xcdbd9c, in: dark(P3.lime, 0.93), door: roof, teeth: [P0.tapaBrown, P0.tapaBlack] };
  const pail1 = [0xd8432e, 0x3e6ea8, 0xe0962c][v], shov = [0x3e6ea8, 0xe0962c, 0xd8432e][v], hook: V3 = [0.46, 1.42, 0.27];
  yard(f, 0xe6d2a6, true); rampart(f, W, true); for (const t of TOWERS) tower3(f, t, roof, true); sandcastle(f.sub(-0.32, -0.36), true); bucket(f, 0.45, 0.67, 0.26, pail1, true); crane(null, f, 1.62, -0.42, hook, P3.paintGreen, true);
  f.cone(0.34, 0.24, 6, -1.5, 0, 1.2, DRY); spade(f, -1.55, 1.2, 0.5, 0.2, shov, true); f.add(new THREE.OctahedronGeometry(0.11), 0.12, 0.56, 0.92, REDX);
  for (const s of [-1, 1]) f.shell('b', 0.18, 0.52, 0.4, s * 0.375, 0, RR - 0.08, P3.lime); f.shell('b', 1.3, 0.1, 0.24, 0, 0.55, RR - 0.08, 0x8a5c3a); f.shell('b', 0.26, 0.16, 0.01, 0.52, 0.96, RR - 0.12, TEAM_A);
  [[-2.62, 2.48, 0.72], [2.66, 2.46, 0.82], [-2.6, -2.5, 0.8], [2.64, -2.52, 0.7], [1.75, -1.42, 0.95], [-1.55, -1.62, 0.8]].forEach(([x, z, h], i) => cocotier(f, x, z, h, 31 + i * 7, { lean: 0.1, ry: Math.atan2(z, -x), far: true })); canoeHull(f, -1.46, 0.01, 2.5, 1.0, 0.075, 0.12, 0x8e4a30, { ry: -0.36, far: true });
  for (const [x, z] of [[-0.7, 1.25], [0.75, 1.15], [0.42, 1.5], [-0.35, 1.55], [-1.1, 1.5], [1.2, 1.35], [1.46, 0.92], [-1.8, -0.2], [-1.65, -0.85], [1.05, 0.62]]) dot(f, x, 0, z, NIGHT);
}

// ---------- Âge 4 : l'îlot imprenable ----------

const FOAM = 0xe6f0f0, BAG = 0xcbb898, SCARF = 0xd8402e, DEEP = 0x4f8098, GREY = 0x6a747a;
/** Sillage derrière une embarcation qui va vers +z : deux moustaches et trois bouillons */
function wake(g: Lean, w: number, L: number) { const y = 0.03; for (const s of [-1, 1]) { facet(g, [[s * w, y, 0.1], [s * w, y, 0.02], [s * (w + L * 0.42), y, -L], [s * (w + L * 0.36), y, -L * 0.7]], FOAM, true); facet(g, [[s * w * 0.4, y, -0.05], [s * w * 0.9, y, -L * 0.45], [s * w * 0.2, y, -L * 0.6]], FOAM, true); } }
/** Tongue de caoutchouc, la pointe vers +z. 26 triangles */
function flop(g: Lean, y: number, c: number, s = 1) { g.shell('', 0.05 * s, 0.014 * s, 0.13 * s, 0, y, 0, c); for (const q of [-1, 1]) g.tube([0, y + 0.034 * s, 0.03 * s], [q * 0.024 * s, y + 0.012 * s, -0.02 * s], 0.005 * s, 0xf4ecd6, false, 3); }
/** Un coeur plat, face à +z. 4 triangles */
function heart(g: Lean, x: number, y: number, z: number, r: number, c: number) { facet(g, [[x, y - r, z], [x + r, y + r * 0.2, z], [x + r * 0.55, y + r * 0.85, z], [x, y + r * 0.42, z]], c); facet(g, [[x, y - r, z], [x, y + r * 0.42, z], [x - r * 0.55, y + r * 0.85, z], [x - r, y + r * 0.2, z]], c); }
/** L'écharpe rouge des prisonniers : on la reçoit en arrivant */
const scarf = (g: Lean, y: number) => { g.wall(0.026, 0.028, 0.02, 6, 0, y + 0.128, 0, SCARF); g.plate(0.018, 0.07, 0.004, 0.014, y + 0.066, 0.02, SCARF); };
/** Prisonnier de la grand-mère : son écharpe, son tablier s'il fait la vaisselle */
const captive = (K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO & { cap?: boolean } = {}) => { const g = troop(K, f, x, z, ry, o); scarf(g, (o.y ?? 0) - (o.sit ? 0.058 : 0)); return g; };
/** Rameur assis dans une embarcation, sa pagaie sur le côté `s` */
function rower(K: ModelKit, g: Lean, x: number, y: number, z: number, s: number, o: FolkO = {}) { const q = troop(K, g, x, z, 0, { sit: true, y, legs: 0x2c3448, L: [s < 0 ? -0.06 : -0.01, y + 0.06, 0.06], R: [s > 0 ? 0.06 : 0.01, y + 0.06, 0.06], ...o }); q.tube([s * 0.02, y + 0.11, 0.05], [s * 0.11, y - 0.05, 0.05], 0.0045, P0.bamboo, false, 3); q.box(0.006, 0.05, 0.028, s * 0.115, y - 0.085, 0.05, P0.bamboo); return q; }
/** Sac de sable, le long de x : une boîte pincée en haut. 12 triangles */
const sack = (g: Lean, w: number, x: number, y: number, c: number, ry = 0) => { const b = new THREE.CylinderGeometry(0.48, 0.71, 0.06, 4, 1, true).rotateY(PI / 4).scale(w, 1, 0.115); g.add(b, x, y + 0.03, 0, c, false, 0, 0, ry); g.shell('brlfd', w * 0.68, 0.001, 0.078, x, y + 0.0595, 0, dark(c, 1.06), false, 0, ry); };
/** Tour ronde de l'âge 4 : coque de béton, couronne de sacs, parasol de bois lamellé, son projecteur tourné vers l'îlot */
function tower4(f: Lean, t: number, far: boolean) {
  const g = onRing(f, t, -0.09, 0, true), n = far ? 7 : 12; g.cup(0.26, 0.33, 0.5, n, 0, 0, 0, P4.concrete); if (far) { g.wall(0.3, 0.3, 0.06, 6, 0, 0.5, 0, BAG); hullRoof(g, 0, 0.78, 0, 0, 0.34, 0.14, { far: true }); g.box(0.12, 0.08, 0.02, 0, 0.62, -0.2, 0xfff0c0, 'neon'); return g; }
  g.wall(0.3, 0.29, 0.03, n, 0, 0.47, 0, P4.concreteD); for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; sack(g.sub(Math.sin(a) * 0.255, Math.cos(a) * 0.255, a), 0.17, 0, 0.5, k % 2 ? BAG : dark(BAG, 0.9)); }
  for (let k = 0; k < 4; k++) { const a = (k + 0.5) * (PI / 2); g.tube([Math.sin(a) * 0.2, 0.5, Math.cos(a) * 0.2], [Math.sin(a) * 0.27, 0.8, Math.cos(a) * 0.27], 0.011, P4.glulam, false, 4); }
  hullRoof(g, 0, 0.79, 0, 0, 0.36, 0.13, { segs: 5, edge: P4.glulam }); for (const a of [-0.8, 0.8, 2.5, 3.8]) { const q = g.sub(Math.sin(a) * 0.3, Math.cos(a) * 0.3, a); q.plate(0.12, 0.05, 0.01, 0, 0.26, 0, LIT, true); }
  tilted(g, 0, 0.585, -0.2, PI / 2, -0.5, (q) => { q.add(new THREE.CylinderGeometry(0.055, 0.04, 0.07, 9, 1, true).rotateZ(-PI / 2), 0, 0, 0, GREY); q.add(new THREE.CircleGeometry(0.052, 9).rotateY(PI / 2), 0.033, 0, 0, 0xfff0c0, 'neon'); q.add(new THREE.CircleGeometry(0.04, 7).rotateY(-PI / 2), -0.035, 0, 0, dark(GREY, 0.7)); }); return g;
}
/** Les embarcations, le nez vers +z, l'eau à y = 0,02 */
function barge(K: ModelKit | null, g: Lean, c: number) {
  g.shell('t', 0.36, 0.09, 0.56, 0, 0.0, -0.06, c); g.shell('b', 0.33, 0.004, 0.54, 0, 0.03, -0.05, dark(c, 0.62)); for (const s of [-1, 1]) g.box(0.03, 0.05, 0.56, s * 0.18, 0.09, -0.06, dark(c, 1.12)); g.box(0.36, 0.05, 0.03, 0, 0.09, -0.33, dark(c, 1.12)); if (!K) return;
  facet(g, [[-0.16, 0.05, 0.22], [-0.15, 0.015, 0.42], [0.15, 0.015, 0.42], [0.16, 0.05, 0.22]], dark(c, 0.8), true); g.box(0.12, 0.1, 0.08, 0.08, 0.09, -0.29, c); g.plate(0.05, 0.05, 0.006, 0, 0.03, 0.223, P4.concrete); neonWord(g.sub(0.196, -0.05, PI / 2), '366', 0, 0.035, 0.002, 0.7, P4.concrete, P4.concrete, false);
  for (const [x, z] of [[-0.09, 0.1], [0.08, 0.12], [-0.1, -0.05], [0.0, 0.02], [0.1, -0.04], [-0.02, -0.14]]) troop(K, g, x, z, 0, { sit: true, y: 0.045, L: [-0.03, 0.18, 0.02], R: [0.03, 0.18, 0.02] }); troop(K, g, 0.07, -0.27, 0, { y: 0.1, hat: 'helmet', hatColor: GREY });
}
function dinghy(K: ModelKit | null, g: Lean) {
  const P: V3[] = [[-0.1, 0.045, -0.24], [-0.1, 0.045, 0.12], [0, 0.07, 0.28], [0.1, 0.045, 0.12], [0.1, 0.045, -0.24]]; for (let i = 0; i < 4; i++) g.tube(P[i], P[i + 1], 0.042, 0x3a4248, false, K ? 7 : 4); g.tube([-0.1, 0.045, -0.2], [0.1, 0.045, -0.2], 0.036, 0x4a545a, false, K ? 6 : 3); g.shell('b', 0.18, 0.004, 0.36, 0, 0.03, -0.02, 0x23282c); if (!K) return;
  g.box(0.04, 0.09, 0.04, 0, 0.05, -0.27, 0xd8402e); rower(K, g, -0.07, 0.07, 0.05, -1); rower(K, g, 0.07, 0.07, 0.0, 1); rower(K, g, -0.07, 0.07, -0.13, -1); troop(K, g, 0, 0.18, 0, { sit: true, y: 0.09, R: [0.02, 0.22, 0.12] });
}
function submarine(K: ModelKit | null, g: Lean) {
  const c = 0x46525a; g.add(new THREE.CylinderGeometry(0.075, 0.075, 0.44, K ? 9 : 6, 1, true).rotateX(PI / 2), 0, 0.02, 0, c); g.add(new THREE.ConeGeometry(0.075, 0.16, K ? 9 : 6, 1, true).rotateX(PI / 2), 0, 0.02, 0.3, dark(c, 1.15)); g.add(new THREE.ConeGeometry(0.075, 0.2, K ? 9 : 6, 1, true).rotateX(-PI / 2), 0, 0.02, -0.32, c); g.shell('b', 0.07, 0.11, 0.15, 0, 0.08, 0.02, dark(c, 1.1)); if (!K) return;
  g.tube([0.02, 0.19, 0.05], [0.02, 0.36, 0.05], 0.008, GREY, false, 5); g.box(0.022, 0.02, 0.045, 0.02, 0.355, 0.062, GREY); g.plate(0.012, 0.012, 0.004, 0.02, 0.359, 0.086, LIT, true); troop(K, g, -0.005, -0.03, 0, { y: 0.1, R: [0.03, 0.27, 0.06], hat: 'cap', hatColor: P3.lime }); for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.016, 6).rotateY((s * PI) / 2), s * 0.0765, 0.045, 0.12, LIT, true); g.box(0.1, 0.012, 0.03, 0, 0.1, 0.24, dark(c, 0.8));
}
function amphib(K: ModelKit | null, g: Lean) {
  for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.3, K ? 7 : 4).rotateX(PI / 2), s * 0.12, 0.035, 0, 0xe8862e); }
  jeep(g, 0, 0, 0, P3.paintGreen, 0.012); if (!K) return; troop(K, g, -0.035, -0.03, 0, { sit: true, y: 0.095, L: [-0.02, 0.16, 0.06], R: [0.02, 0.16, 0.06] }); troop(K, g, 0.035, -0.08, 0, { y: 0.09, L: [-0.02, 0.25, 0.06], R: [0.02, 0.25, 0.06] });
}
/** Soldat déguisé en cocotier : la palme sur la tête, le tronc jusqu'aux genoux, ses jambes qui avancent dans l'eau */
function palmMan(g: Lean, h: number, seed: number) { for (const s of [-1, 1]) g.tube([s * 0.02, 0.09, 0], [s * 0.022, 0.0, s * 0.045], 0.014, NIGHT, false, 4); cocotier(g, 0, 0, h, seed, { y: 0.08, lean: 0.03, crown: 0.19, ry: 0 }); g.wall(0.034, 0.04, 0.17, 7, 0.0, 0.08, 0, 0x8a7458); g.plate(0.032, 0.02, 0.006, 0, 0.19, 0.034, 0xb87a50); for (const s of [-1, 1]) g.tube([s * 0.03, 0.17, 0], [s * 0.075, 0.14, 0.05], 0.009, NIGHT, false, 4); }

/** L'îlot : sa plage, son herbe, le petit fare, le cocotier */
function islet(f: Lean, far: boolean) {
  const n = far ? 8 : 14; f.cup(0.5, 0.68, 0.06, n, 0, 0, 0, DRY); f.add(new THREE.ConeGeometry(0.4, 0.06, n, 1, true).translate(0, 0.03, 0), -0.04, 0.055, -0.05, 0x8aa84a); cocotier(f, 0.24, -0.16, 0.86, 77, { y: 0.07, lean: 0.16, ry: -0.5, far });
  const g = up(f, 0.085).sub(-0.18, -0.12, 0.35); g.box(0.36, 0.022, 0.3, 0, 0, 0, P4.glulam); if (far) { palmRoof(g, 0, 0.24, 0, 0.1, 0.24, 0.17, { far: true }); return; }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.tube([x * 0.14, 0.02, z * 0.11], [x * 0.14, 0.26, z * 0.11], 0.009, P1.carved, false, 4); g.shell('b', 0.27, 0.2, 0.012, 0, 0.022, -0.11, P0.sennit); palmRoof(g, 0, 0.25, 0, 0.1, 0.23, 0.17, { rows: 3, segs: 5 }); g.box(0.035, 0.04, 0.035, 0.05, 0.17, 0, LIT, 'neon'); g.box(0.16, 0.03, 0.09, -0.04, 0.022, -0.05, 0xd87890); g.box(0.04, 0.016, 0.07, -0.09, 0.05, -0.05, P3.lime);
}
/** Le tableau de marque : la grand-mère d'un côté, le calot de l'autre */
function score(f: Lean, far: boolean) {
  const g = f.sub(0, -1.98); for (const s of [-1, 1]) g.tube([s * 0.72, 0, 0], [s * 0.72, 1.16, 0], 0.022, P4.glulam, false, far ? 3 : 5); g.box(1.72, 0.48, 0.05, 0, 0.62, 0, 0x26343c); if (far) { g.plate(0.62, 0.2, 0.01, -0.28, 0.72, 0.026, 0xffc860, 'neon'); g.plate(0.14, 0.2, 0.01, 0.68, 0.72, 0.026, 0xe8eef0, 'neon'); return; }
  for (const y of [0.6, 1.1]) g.box(1.78, 0.03, 0.07, 0, y, 0, P4.glulam); tapaBand(g, 0, 0.72, -0.026, 1.5, 0.26, { ry: PI, base: 0x3a4a54, a: 0x8a6a4a, b: 0x26343c }); neonWord(g, '365', -0.28, 0.72, 0.03, 2.8, 0xffc860, 0xffc860); neonWord(g, '0', 0.68, 0.72, 0.03, 2.8, 0xe8eef0, 0xe8eef0); g.box(0.02, 0.36, 0.01, 0.14, 0.68, 0.028, P4.glulam);
  // les deux camps, dessinés : le chignon blanc et les lunettes ; le calot
  disc4(g, -0.73, 0.83, 0.07, 0xc89066); disc4(g, -0.73, 0.89, 0.062, P3.lime, 0.001); disc4(g, -0.73, 0.965, 0.034, P3.lime); for (const s of [-1, 1]) disc4(g, -0.73 + s * 0.027, 0.825, 0.019, 0x26343c, 0.003); disc4(g, 0.36, 0.83, 0.07, 0xb87a50); g.plate(0.15, 0.05, 0.006, 0.36, 0.875, 0.031, TEAM_A, false, -0.12); for (const s of [-1, 1]) disc4(g, 0.36 + s * 0.026, 0.83, 0.011, 0x26343c, 0.003);
}
const disc4 = (g: Lean, x: number, y: number, r: number, c: number, dz = 0) => g.add(new THREE.CircleGeometry(r, 9), x, y, 0.03 + dz, c, true);
/** Où sont les assaillants autour de l'îlot : [angle, distance] */
const CREW: [number, number][] = [[0.34, 1.26], [1.06, 1.34], [1.75, 1.32], [2.55, 1.36], [-2.55, 1.3], [-1.72, 1.36], [-0.84, 1.12]];
const place = (f: Lean, k: number) => { const [a, d] = CREW[k]; return f.sub(Math.sin(a) * d, Math.cos(a) * d, a + PI); };

function isletFort(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), hue = [0x5f7a86, 0x7a8452, 0xa8784a][v], W: Works = { wall: P4.concrete, trim: P4.glulam, walk: P4.concreteD, in: 0xdcd6ca, door: P1.nightBlue };
  yard(f, 0xd8d0c0, false); soil(f, [[0, 2.66, 0.32], [1.7, 2.6, 0.3]], 0xd8d0c0, 141); rampart(f, W, false, 0);
  for (let k = 0; k < 60; k++) { if (TOWERS.some((t) => Math.abs((k + 0.5) / 60 - t) < 0.022)) continue; const g = onRing(f, (k + 0.5) / 60, 0, 0.3); sack(g, 0.27, 0, 0, k % 2 ? BAG : dark(BAG, 0.9), (H(k, 7) - 0.5) * 0.14); if (k % 4 && !TOWERS.some((t) => Math.abs((k + 1) / 60 - t) < 0.026)) sack(onRing(f, (k + 1) / 60, 0, 0.352), 0.25, 0, 0, k % 2 ? dark(BAG, 0.95) : dark(BAG, 1.06), (H(k, 9) - 0.5) * 0.2); }
  TOWERS.forEach((t) => { const g = tower4(f, t, false); troop(K, up(g, 0.5), 0.06, 0.06, PI, { hat: 'helmet', hatColor: GREY }); });
  for (const s of [-1, 1]) { f.box(0.18, 0.56, 0.4, s * 0.38, 0, RR - 0.08, P4.concrete); f.plate(0.1, 0.06, 0.01, s * 0.38, 0.36, RR + 0.121, LIT, true); }
  hullRoof(f, 0, 0.58, RR - 0.08, 0.66, 0.24, 0.14, { edge: P4.glulam }); f.box(0.05, 0.13, 0.05, 0.27, 0, RR + 0.24, REDX); for (let k = 0; k < 4; k++) f.box(0.145, 0.022, 0.018, 0.2 - k * 0.145, 0.115, RR + 0.24, k % 2 ? P3.lime : REDX);  { const [x, z] = along(TOWERS[3], -0.09); colors(up(f, 0.89), x, z, 0.46, 4); } troop(K, f, 0.52, RR + 0.3, -0.2, { R: [0.05, 0.19, 0.02] });
  // le bassin et son bord, l'îlot
  f.wall(1.94, 1.94, 0.05, 32, 0, 0, 0, P4.concreteD); f.add(new THREE.RingGeometry(1.88, 1.98, 32).rotateX(-PI / 2), 0, 0.05, 0, P4.concrete); pool(f, 0, 0.02, 0, 1.9, 24, DEEP); pool(f, 0, 0.024, 0, 0.84, 14, 0x7fb0bc);
  for (let k = 0; k < 18; k++) { const a = ((k + 0.5) / 18) * PI * 2; f.add(new THREE.OctahedronGeometry(0.022), Math.sin(a) * 1.93, 0.062, Math.cos(a) * 1.93, 0xffe2a8, 'neon'); }
  islet(f, false); score(f, false);
  // la grand-mère, son fauteuil, son tricot ; ses savates prêtes, celle qui vole
  const G = up(f, 0.075).sub(0.08, 0.2, 0.1); for (const s of [-1, 1]) { G.tube([s * 0.05, 0.012, -0.08], [s * 0.05, 0.003, 0], 0.006, P4.glulamD, false, 3); G.tube([s * 0.05, 0.003, 0], [s * 0.05, 0.016, 0.08], 0.006, P4.glulamD, false, 3); G.tube([s * 0.045, 0.01, -0.03], [s * 0.045, 0.19, -0.055], 0.007, P4.glulam, false, 3); G.tube([s * 0.05, 0.1, -0.04], [s * 0.05, 0.1, 0.045], 0.006, P4.glulam, false, 3); } G.box(0.1, 0.014, 0.09, 0, 0.05, 0, P4.glulam); G.box(0.09, 0.1, 0.01, 0, 0.09, -0.05, SCARF);
  elder(K, G, 0, 0, 0, 0x8a5aa0, { sit: true, bun: true, y: 0.064, skirt: 0x8a5aa0, L: [-0.018, 0.13, 0.05], R: [0.018, 0.13, 0.05] }); for (const s of [-1, 1]) G.tube([s * 0.03, 0.15, 0.03], [-s * 0.02, 0.12, 0.065], 0.0025, P4.steel, false, 3);
  const Z: [number, number, number][] = [[0, 0.115, 0.06], [0.0, 0.05, 0.1], [0.03, 0.004, 0.16], [0.13, -0.004, 0.22], [0.27, -0.012, 0.2], [0.38, -0.03, 0.1]]; for (let k = 0; k + 1 < Z.length; k++) { const a = Z[k], b = Z[k + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (-(b[2] - a[2]) / L) * 0.026, nz = ((b[0] - a[0]) / L) * 0.026, e = k < 2 ? 1 : 0, q = (P: V3, s: number): V3 => (e ? [P[0] + s * 0.026, P[1], P[2]] : [P[0] + s * nx, P[1] + 0.006, P[2] + s * nz]); facet(G, [q(a, -1), q(a, 1), q(b, 1), q(b, -1)], k % 2 ? P3.lime : SCARF, true); }
  for (let k = 0; k < 3; k++) flop(G.sub(-0.14, 0.05 - k * 0.075, 1.4), 0, [0xe8862e, 0x4a8ac0, 0xe05a8a][k]);
  tilted(f, 0.38, 0.34, 1.08, -PI / 2 + 0.34, 0.6, (q) => { flop(q.sub(0, 0, PI / 2), 0, 0xff5a8a, 1.7); });
  // les prisonniers : l'écheveau, la vaisselle, le toit, la lessive
  const c1 = captive(K, G, 0.2, 0.05, -PI / 2, { sit: true, y: 0.012, L: [-0.055, 0.09, 0.06], R: [0.055, 0.09, 0.06] }); for (let k = 0; k < 3; k++) c1.tube([-0.055, 0.08 - k * 0.009, 0.062], [0.055, 0.08 - k * 0.009, 0.062], 0.005, SCARF, false, 3); rope(G, [0.13, 0.09, 0.05], [0.02, 0.12, 0.06], 0.03, 0.0025, SCARF);
  const T = up(f, 0.06).sub(-0.38, 0.26, -0.7); T.cup(0.075, 0.06, 0.07, 9, 0, 0, 0, P4.steel); T.add(new THREE.CircleGeometry(0.066, 8).rotateX(-PI / 2), 0, 0.071, 0, 0xf2f8fa); for (let k = 0; k < 5; k++) T.add(new THREE.CylinderGeometry(0.036, 0.028, 0.008, 7), 0.13, 0.005 + k * 0.011, 0, k % 2 ? P3.lime : 0xd8e0e0); captive(K, T, 0, -0.11, 0, { L: [-0.02, 0.09, 0.09], R: [0.02, 0.09, 0.09], apron: P3.lime }); captive(K, T, 0.13, -0.11, 0, { L: [-0.03, 0.1, 0.05], R: [0.03, 0.11, 0.05], apron: P3.lime });
  captive(K, up(f, 0.085).sub(-0.18, -0.12, 0.35), 0.13, 0.05, -1.9, { y: 0.38, step: 0.02, R: [0.05, 0.45, 0.07] }); linen(up(f, 0.08), 0.02, -0.4, 0.15, 0.42, [NIGHT, 0xd87890, NIGHT]); captive(K, up(f, 0.07), 0.3, -0.36, -2.0, { L: [-0.03, 0.21, 0.04], R: [0.03, 0.21, 0.04] });
  // l'assaut de sept heures : la barge, le canot, la jeep à flotteurs, le sous-marin, les nageurs, la pirogue, les faux cocotiers
  { const g = place(f, 0); barge(K, g, hue); wake(g.sub(0, -0.3), 0.18, 0.34); } { const g = place(f, 1); dinghy(K, g); wake(g.sub(0, -0.24), 0.12, 0.34); } { const g = place(f, 2); amphib(K, g); wake(g.sub(0, -0.12), 0.15, 0.34); } { const g = place(f, 3); submarine(K, g); wake(g.sub(0, -0.3), 0.06, 0.26); }
  { const g = place(f, 4); for (const [x, z] of [[0, 0.1], [-0.16, -0.05], [0.17, -0.07], [0.02, -0.2]]) { g.shell('b', 0.034, 0.032, 0.034, x, 0.022, z, 0xb87a50); g.shell('b', 0.038, 0.014, 0.038, x, 0.052, z, 0x2a2a30); g.shell('b', 0.036, 0.018, 0.008, x, 0.036, z + 0.02, 0xa8d0e0); g.tube([x + 0.022, 0.03, z], [x + 0.026, 0.1, z], 0.0045, 0xe8862e, false, 4); foam(g, x, 0.022, z, 0.06, DEEP, 6); } }
  { const g = place(f, 5); vaa(g, 0, 0.012, 0, 0.72, { ry: -PI / 2, c: 0x8e5a36, paddle: false }); for (let k = 0; k < 4; k++) rower(K, g, 0, 0.05, 0.2 - k * 0.13, k % 2 ? 1 : -1); wake(g.sub(0, -0.28), 0.06, 0.3); }
  { const g = place(f, 6); palmMan(g.sub(0.0, 0.14), 0.3, 5); palmMan(g.sub(-0.24, -0.06), 0.36, 9); palmMan(g.sub(0.2, -0.14), 0.27, 13); }
  // sur le quai : le général et son porte-voix, le plan d'attaque, le marqueur sur son échelle, le premier rang
  const P = f.sub(-2.17, 0.42, 1.35); P.box(0.3, 0.12, 0.24, 0, 0, 0, P4.glulam); P.box(0.14, 0.06, 0.09, 0, 0, 0.16, P4.glulamD); const gen = troop(K, P, 0, 0.02, 0, { y: 0.12, hat: 'cap', hatColor: P3.lime, R: [0.03, 0.245, 0.08], L: [-0.075, 0.27, 0.03], skirt: undefined }); gen.add(new THREE.CylinderGeometry(0.012, 0.042, 0.1, 7, 1, true).rotateX(-PI / 2), 0.012, 0.262, 0.1, SCARF); gen.plate(0.02, 0.016, 0.004, -0.014, 0.235, 0.0185, BRASS);
  const N = f.sub(-2.2, -0.36, 1.25); for (const s of [-1, 1]) N.tube([s * 0.2, 0, 0.03], [s * 0.17, 0.42, -0.02], 0.009, P4.glulam, false, 4); N.box(0.44, 0.28, 0.02, 0, 0.13, 0, 0x2e4038); N.add(new THREE.RingGeometry(0.03, 0.038, 9), 0, 0.27, 0.012, P3.lime); for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2 + 0.3, u = Math.cos(a), w = Math.sin(a); facet(N, [[u * 0.17 - w * 0.004, 0.27 + w * 0.12 + u * 0.004, 0.012], [u * 0.17 + w * 0.004, 0.27 + w * 0.12 - u * 0.004, 0.012], [u * 0.075 + w * 0.004, 0.27 + w * 0.055 - u * 0.004, 0.012], [u * 0.075 - w * 0.004, 0.27 + w * 0.055 + u * 0.004, 0.012]], P3.lime, true); facet(N, [[u * 0.05, 0.27 + w * 0.038, 0.012], [u * 0.085 - w * 0.014, 0.27 + w * 0.062 + u * 0.014, 0.012], [u * 0.085 + w * 0.014, 0.27 + w * 0.062 - u * 0.014, 0.012]], P3.lime, true); } troop(K, N, 0.29, 0.09, -0.6, { R: [-0.05, 0.15, 0.06], L: [-0.03, 0.17, 0.03] });
  const J = f.sub(0.98, -1.9); for (const s of [-1, 1]) J.tube([s * 0.035, 0, 0.12], [s * 0.035, 0.62, 0.02], 0.007, P4.steel, false, 3); for (let k = 0; k < 6; k++) J.tube([-0.035, 0.08 + k * 0.09, 0.107 - k * 0.0145], [0.035, 0.08 + k * 0.09, 0.107 - k * 0.0145], 0.005, P4.steel, false, 3); troop(K, J, 0, 0.09, PI, { y: 0.52, L: [-0.03, 0.62, 0.05], R: [0.05, 0.72, 0.02] });
  [0.42, 0.52, 0.62, 0.72].forEach((a, i) => { const g = up(f, 0.05).sub(Math.sin(a) * 1.93, Math.cos(a) * 1.93, a + PI); kid(K, g, 0, 0, 0, cloth(4, i * 3 + 1), { sit: true, y: 0.012, L: i % 2 ? [-0.06, 0.2, 0.01] : [-0.03, 0.05, 0.04], R: i % 2 ? [0.06, 0.2, 0.01] : [0.02, 0.1, 0.05] }); }); { const g = up(f, 0.05).sub(Math.sin(0.57) * 2.06, Math.cos(0.57) * 2.06, 0.57 + PI); for (const s of [-1, 1]) g.tube([s * 0.2, 0, 0], [s * 0.2, 0.27, 0], 0.006, P4.glulam, false, 3); g.box(0.4, 0.13, 0.006, 0, 0.15, 0, SCARF); for (const q of [g, g.sub(0, 0, PI)]) for (const u of [-0.12, 0, 0.12]) heart(q, u, 0.212, 0.0045, 0.04, P3.lime); }
  // ceux du deuxième assaut attendent, la bouée autour du ventre
  [[2.24, 0.62], [2.27, 0.42], [2.28, 0.22], [2.27, 0.0]].forEach(([x, z], i) => { const g = troop(K, f, x, z, -0.1, i === 3 ? { hat: 'cap', hatColor: P3.lime } : {}); g.add(new THREE.TorusGeometry(0.052, 0.021, 4, 9).rotateX(PI / 2), 0, 0.085, 0, [0xe8862e, 0xf0c040, 0xd87890, 0x4a8ac0][i]); if (i === 1) { g.box(0.03, 0.03, 0.036, 0, 0.115, 0.066, 0xf0c040); g.box(0.022, 0.01, 0.02, 0, 0.118, 0.092, 0xe8862e); } });
  for (const [a, d] of [[0.3, 2.04], [1.2, 2.12], [2.1, 2.1], [-2.1, 2.1], [-1.15, 2.12], [-0.32, 2.04]]) lamp4(f, Math.sin(a) * d, Math.cos(a) * d, a + PI, 0.4); watch(K, f, 0.09); watch(K, f, 0.56, { sit: true, y: 0.045 }); watch(K, f, 0.78, { R: [0.06, 0.2, 0.02] });
  PALMS4.forEach(([x, z, h], i) => cocotier(f, x, z, h, 41 + i * 7, { lean: 0.1, ry: Math.atan2(z, -x) })); jeep(f, 1.72, 2.62, -1.9, P3.paintGreen); fern(f, -2.3, 2.7, 0.13, 4); fern(f, 2.8, 1.9, 0.12, 5); fern(f, -2.82, -1.7, 0.12, 6);
  far4(K, hue, W);
}
const PALMS4: V3[] = [[-2.62, 2.46, 0.74], [2.66, 2.5, 0.8], [-2.6, -2.5, 0.8], [2.62, -2.5, 0.72]];
function far4(K: ModelKit, hue: number, W: Works) {
  if (!K.far) return; const f = new Lean(K.far()); yard(f, 0xd8d0c0, true); rampart(f, W, true, 0.07); for (const t of TOWERS) tower4(f, t, true); for (const s of [-1, 1]) f.shell('b', 0.18, 0.56, 0.4, s * 0.38, 0, RR - 0.08, P4.concrete); hullRoof(f, 0, 0.58, RR - 0.08, 0.66, 0.24, 0.14, { far: true }); { const [x, z] = along(TOWERS[3], -0.09); f.shell('b', 0.26, 0.16, 0.01, x + 0.13, 1.2, z, TEAM_A); }
  pool(f, 0, 0.02, 0, 1.92, 14, DEEP); for (let k = 0; k < 9; k++) { const a = ((k + 0.5) / 9) * PI * 2; f.add(new THREE.TetrahedronGeometry(0.04), Math.sin(a) * 1.93, 0.062, Math.cos(a) * 1.93, 0xffe2a8, 'neon'); } islet(f, true); score(f, true); { const g = place(f, 0); barge(null, g, hue); wake(g.sub(0, -0.3), 0.18, 0.34); for (const x of [-0.08, 0.08]) dot(g, x, 0.03, 0, NIGHT, 0.1); } { const g = place(f, 1); dinghy(null, g); wake(g.sub(0, -0.24), 0.12, 0.34); } { const g = place(f, 2); g.box(0.16, 0.09, 0.3, 0, 0.03, 0, P3.paintGreen); wake(g.sub(0, -0.12), 0.15, 0.34); } { const g = place(f, 3); submarine(null, g); wake(g.sub(0, -0.3), 0.06, 0.26); } { const g = place(f, 5); canoeHull(g, 0, 0.012, 0, 0.72, 0.055, 0.09, 0x8e5a36, { ry: -PI / 2, far: true }); wake(g.sub(0, -0.28), 0.06, 0.3); } { const g = place(f, 6); cocotier(g, 0, 0, 0.4, 5, { crown: 0.2, far: true }); }
  PALMS4.forEach(([x, z, h], i) => cocotier(f, x, z, h, 41 + i * 7, { lean: 0.1, ry: Math.atan2(z, -x), far: true })); dot(f, 0.08, 0.07, 0.2, 0x8a5aa0, 0.12, P3.lime); dot(f, -0.4, 0.06, 0.2, SCARF); dot(f, 0.28, 0.06, 0.18, SCARF, 0.1);
}

// ---------- Âge 5 : la corde à sauter ----------

/** La corde : demi-portée, hauteur des mains, creux ; elle se balance de `amp` radians, `freq` fois par seconde */
const ROPE = { x: 1.9, y: 1.14, sag: 1.03, amp: 1.05, freq: 0.42 };
/** Un point de la corde au repos, plate au milieu pour que toute la garnison y tienne */
const cord = (u: number): V3 => [u * ROPE.x, -ROPE.sag * (1 - Math.pow(Math.abs(u), 5)), 0];
function skipRope(g: Lean, n: number, r: number, seg: number) { for (let k = 0; k < n; k++) g.tube(cord(-1 + (2 * k) / n), cord(-1 + (2 * (k + 1)) / n), r, k % 2 ? 0xf4ecff : P5.neon, false, seg); }
/** Ce qui saute quand la corde passe : dessiné dans le repère de `f`, `k` : la hauteur du saut */
function hop(K: ModelKit, f: Lean, k: number, draw: (q: Lean, S: ModelKit) => void) { const S = still(K); if (K.fan) K.fan((q) => draw(f.on(q, [0, 0, 0]), S), [0, 0, 0], [1, 0, 0], 0, ROPE.freq, PI / 2, k); else draw(up(f, k), S); }
/** Tour de nacre d'une gamine : la tige évasée, la corolle, l'anneau de néon. 170 triangles, 40 de loin */
function stand5(f: Lean, x: number, far: boolean) {
  const n = far ? 6 : 12; f.wall(0.07, 0.17, 0.5, n, x, 0, 0, P5.shell); f.wall(0.2, 0.07, 0.42, n, x, 0.5, 0, P5.shell); f.add(new THREE.CircleGeometry(0.2, n).rotateX(-PI / 2), x, 0.92, 0, P5.shellD); if (far) { f.wall(0.205, 0.2, 0.04, 6, x, 0.9, 0, P5.neon, 'neon'); return; }
  f.add(new THREE.TorusGeometry(0.205, 0.012, 3, 16).rotateX(PI / 2), x, 0.92, 0, P5.neon, 'neon'); f.add(new THREE.TorusGeometry(0.075, 0.01, 3, 12).rotateX(PI / 2), x, 0.5, 0, P5.neon, 'neon'); for (const h of [0.14, 0.27]) f.plate(0.05, 0.06, 0.004, x, h, 0.13 - (h - 0.14) * 0.2, P5.pearlGlass, true);
  for (let k = 0; k < 5; k++) { const a = 0.5 + k * 0.9 + (x > 0 ? PI : 0); f.tube([x + Math.sin(a) * 0.19, 0.92, Math.cos(a) * 0.19], [x + Math.sin(a) * 0.19, 1.02, Math.cos(a) * 0.19], 0.005, P5.shell, false, 3); }
}
/** Tour de rempart : un pied de nacre et sa coque tressée, qui luit ; `sail` : sa voile solaire */
function tower5(f: Lean, t: number, far: boolean, sail: boolean) {
  const g = onRing(f, t, -0.09, 0, true); g.wall(0.2, 0.32, 0.44, far ? 7 : 12, 0, 0, 0, P5.shell); nacreShell(g, 0, 0.42, 0, 0, 0.32, 0.36, { far, segs: 6 }); if (sail) solarSail(g, 0, 0.76, 0, 0.42, { mast: 0.1, far, ry: PI / 2 }); else if (!far) { g.tube([0, 0.76, 0], [0, 0.96, 0], 0.006, P5.shellD, false, 4); g.ball(0.022, 0, 0.98, 0, P5.neon, 'neon'); }
  if (!far) for (const a of [-0.6, 0.6, 2.6, 3.7]) { const q = g.sub(Math.sin(a) * 0.268, Math.cos(a) * 0.268, a); q.plate(0.05, 0.1, 0.008, 0, 0.16, 0, P5.pearlGlass, true); }
}
/** Guérite de nacre, l'ouverture vers +z. 40 triangles */
function sentryBox(g: Lean, y: number) { g.shell('bf', 0.13, 0.27, 0.12, 0, y, 0, P5.shell); g.shell('btd', 0.115, 0.25, 0.004, 0, y, -0.045, 0x5a5470); for (const s of [-1, 1]) g.box(0.014, 0.27, 0.014, s * 0.06, y, 0.062, P5.shellD); g.cone(0.105, 0.08, 6, 0, y + 0.27, 0, NIGHT); g.shell('b', 0.13, 0.02, 0.02, 0, y + 0.25, 0.06, P5.neon, false); }
/** Tuba de fanfare porté devant soi */
function tuba(g: Lean) { g.add(new THREE.TorusGeometry(0.036, 0.012, 4, 8), 0.01, 0.11, 0.045, BRASS); g.add(new THREE.CylinderGeometry(0.052, 0.012, 0.13, 8, 1, true), 0.045, 0.2, 0.045, BRASS); g.add(new THREE.CircleGeometry(0.045, 8).rotateX(-PI / 2), 0.045, 0.255, 0.045, dark(BRASS, 0.55)); g.tube([0.0, 0.14, 0.05], [-0.004, 0.16, 0.025], 0.005, BRASS, false, 3); }
/** Tambour de bois (tō'ere) et son joueur */
function drummer(K: ModelKit, f: Lean, x: number, z: number, ry: number, h: number, ph: number) { const g = f.sub(x, z, ry); g.wall(0.036, 0.042, h, 8, 0, 0, 0.1, 0x7a4a2e); g.add(new THREE.CircleGeometry(0.036, 8).rotateX(-PI / 2), 0, h, 0.1, P0.tapa); g.wall(0.044, 0.045, 0.02, 8, 0, h * 0.6, 0.1, P5.neon, 'neon'); troop(K, g, 0, 0, 0, { L: [-0.03, h + 0.05, 0.08], R: [0.03, h + 0.07, 0.07], work: { s: 1, amp: 0.4, freq: ROPE.freq * 4, phase: ph, tool: (q, m) => q.tube([m[0], m[1], m[2]], [m[0] - 0.01, m[1] - 0.012, m[2] + 0.06], 0.004, P0.bamboo, false, 3) } }); }

function ropeFort(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), dress = [[0xe88aa8, 0xf0c040], [0x6ab0d8, 0xe8862e], [0xa8d060, 0xd87890]][v], W: Works = { wall: P5.shell, trim: P5.nacre, walk: 0xe0d8d4, in: 0xe6dee2, door: P5.pearlGlass };
  yard(f, 0xeadfcf, false); soil(f, [[0, 2.66, 0.32]], 0xeadfcf, 151); rampart(f, W, false, 0.11);
  band(f, [0.098, 0.1], [0.082, 0.155], 64, P5.pearlGlass, { glow: true }); band(f, [-0.228, 0.238], [-0.228, 0.248], 32, P5.neon, { glow: 'neon' }); band(f, [0.122, 0.01], [0.118, 0.026], 64, P5.neon, { glow: 'neon' });
  TOWERS.forEach((t, i) => tower5(f, t, false, i % 2 === 1));
  // la porte : l'arche de nacre, notre drapeau ; une guérite d'un côté, de l'autre la place vide de celle qui saute
  for (const [r, c, g] of [[0.05, P5.shell, false], [0.012, P5.neon, 'neon']] as [number, number, Glow][]) f.add(new THREE.TorusGeometry(0.36, r, r > 0.02 ? 6 : 3, 14, PI), 0, 0.26, RR + (r > 0.02 ? -0.08 : -0.025), c, g); for (const s of [-1, 1]) f.box(0.15, 0.3, 0.38, s * 0.375, 0, RR - 0.08, P5.shell); colors(up(f, 0.49), 0, -1.52, 0.72, 5);
  { const g = f.sub(-0.56, RR + 0.22); sentryBox(g, 0); troop(K, g, 0, 0.01, 0, { L: [-0.02, 0.12, 0.05] }); f.shell('bfdrl', 0.15, 0.004, 0.14, 0.56, 0, RR + 0.22, 0xb8a890); f.shell('bfdrl', 0.13, 0.005, 0.12, 0.56, 0, RR + 0.22, 0xf4ece0); }
  // les deux gamines et leur corde, la grande rose de lumière sous les pieds
  for (const s of [-1, 1]) { stand5(f, s * 2.04, false); const g = kid(K, up(f, 0.925), s * 2.02, 0, (-s * PI) / 2, dress[s > 0 ? 0 : 1], { skirt: dress[s > 0 ? 0 : 1], long: true, L: s > 0 ? [-0.035, 0.225, 0.06] : [-0.012, 0.29, 0.13], R: s > 0 ? [0.012, 0.29, 0.13] : [0.03, 0.17, 0.05] }); if (s < 0) { g.cone(0.014, 0.04, 5, 0.03, 0.17, 0.056, 0xd8a860); g.ball(0.018, 0.03, 0.222, 0.056, 0xf4c8d8); } }
  if (K.fan) K.fan((q) => skipRope(up(f, ROPE.y).on(q, [0, 0, 0]), 26, 0.027, 5), [0, 0.012 + ROPE.y, 0], [1, 0, 0], ROPE.amp, ROPE.freq, 0); else skipRope(up(f, ROPE.y), 26, 0.027, 5);
  starRing(f, 0, 0.006, 0, 1.36, { t: 0.014, ticks: false }); f.shell('bfdrl', 2.36, 0.003, 0.72, 0, 0, 0, 0xcfc0d8); for (const s of [-1, 1]) f.shell('bfdrl', 2.36, 0.005, 0.02, 0, 0, s * 0.37, P5.neon, 'neon');
  // toute la garnison saute : le cuisinier et sa soupe, la sentinelle avec sa guérite, le tuba, le cochon, la poule
  const UP = 0.17, X = (i: number) => -1.02 + i * 0.255; for (let i = 0; i < 9; i++) for (const s of [-1, 0, 1]) {
    const x = X(i) + (s ? 0 : 0.125), z = s * 0.21, h = i * 3 + s + 1; if (!s && i === 8) continue;
    hop(K, f, UP + (H(h, 3) - 0.5) * 0.04, (q, S) => {
      if (s > 0 && i === 1) { const g = folk(S, q, x, z, 0, 0xf4f0ea, { hat: 'top', hatColor: 0xf4f0ea, apron: 0xf4f0ea, L: [-0.06, 0.12, 0.07], R: [0.06, 0.12, 0.07] }); g.cup(0.058, 0.05, 0.06, 9, 0, 0.09, 0.085, 0x8a9098); g.add(new THREE.CircleGeometry(0.05, 9).rotateX(-PI / 2), 0, 0.151, 0.085, 0xe0803a); return; }
      if (s > 0 && i === 4) { const g = q.sub(x, z); sentryBox(g, 0); troop(S, g, 0, 0.01, 0, { L: [-0.03, 0.1, 0.05], R: [0.03, 0.1, 0.05] }); return; }
      if (s > 0 && i === 6) { tuba(troop(S, q, x, z, 0, { L: [-0.02, 0.11, 0.05], R: [0.03, 0.13, 0.05] })); return; }
      if (s > 0 && i === 3) { pig(q, x, 0, z, -PI / 2 + 0.3, 0x4a3c36, 1.15); return; } if (s > 0 && i === 7) { kid(S, q, x, z, 0, 0xe0b04a, { L: [-0.06, 0.24, 0.02], R: [0.06, 0.24, 0.02] }); return; }
      const m = H(h, 5); troop(S, q, x, z, (H(h, 8) - 0.5) * 0.5, m < 0.34 ? { L: [-0.055, 0.24, 0.01], R: [0.055, 0.24, 0.01] } : m < 0.67 ? { step: 0.03, L: [-0.075, 0.17, 0.02], R: [0.075, 0.17, 0.02] } : { L: [-0.035, 0.1, 0.05], R: [0.035, 0.1, 0.05], step: -0.026 });
    });
  }
  hop(K, f, UP * 1.9, (q) => { for (const [dx, y, dz, r] of [[0, 0.17, 0.085, 0.03], [0.035, 0.2, 0.1, 0.016], [-0.03, 0.21, 0.07, 0.014]]) q.add(new THREE.OctahedronGeometry(r).scale(1.1, 0.7, 1), X(1) + dx, y, 0.21 + dz, 0xe0803a); }); hop(K, f, UP * 1.5, (q) => hen(q, X(5) + 0.02, 0.36, -1.2, 0xf2ece0));
  // le général attend le bon moment : il se balance d'un pied sur l'autre, on fait la queue derrière lui
  const gx = 0.42, gz = 0.86, S = still(K), gen = (q: Lean) => { const g = troop(S, q, gx, gz, PI, { cap: false, hat: 'cap', hatColor: P3.lime, step: 0.035, L: [-0.045, 0.14, 0.07], R: [0.045, 0.15, 0.07] }); for (const u of [-1, 1]) g.box(0.026, 0.01, 0.036, u * 0.03, 0.139, 0, BRASS); g.plate(0.024, 0.018, 0.004, -0.012, 0.108, 0.0185, BRASS); };
  if (K.fan) K.fan((q) => gen(f.on(q, [0, 0, 0])), f.w(gx, 0, gz), [1, 0, 0], 0.24, ROPE.freq, 0.4); else gen(f);
  { const g = f.sub(0.68, 0.94); for (const y of [0, 0.19]) g.cyl(0.05, 0.05, 0.014, 8, 0, y, 0, P5.shell); g.wall(0.008, 0.042, 0.086, 7, 0, 0.014, 0, 0xe8c078); g.wall(0.042, 0.008, 0.09, 7, 0, 0.1, 0, P5.pearlGlass); for (let k = 0; k < 3; k++) g.tube([Math.sin(k * 2.1) * 0.045, 0.01, Math.cos(k * 2.1) * 0.045], [Math.sin(k * 2.1) * 0.045, 0.19, Math.cos(k * 2.1) * 0.045], 0.004, BRASS, false, 3); }
  troop(K, f, 0.4, 1.08, PI - 0.1, { L: [-0.03, 0.1, 0.05], R: [0.03, 0.1, 0.05] }); elder(K, f, 0.36, 1.26, PI + 0.1, 0x8a5aa0, { bun: true, skirt: 0x8a5aa0 }); kid(K, f, 0.28, 1.42, PI, 0xe8862e, { R: [0.05, 0.22, 0.03] }); sitDog(f, 0.2, 1.56, PI - 0.1); troop(K, f, 0.08, 1.72, PI + 0.2, { R: [0.02, 0.15, 0.05], look: { amp: 0.5, freq: 0.2 } });
  // quand ils retombent, tout le reste saute : la table mise pour midi, l'aide-cuisinier qui rattrape
  { const g = f.sub(-1.48, -0.42, 0.5); g.box(0.5, 0.016, 0.2, 0, 0.1, 0, P5.shell); for (const u of [-0.2, 0.2]) g.wall(0.012, 0.03, 0.1, 6, u, 0, 0, P5.shellD); g.plate(0.5, 0.008, 0.004, 0, 0.104, 0.101, P5.neon, 'neon');
    const dishes = (q: Lean) => { for (let k = 0; k < 4; k++) { const u = -0.19 + k * 0.125; q.add(new THREE.CylinderGeometry(0.036, 0.024, 0.012, 7), u, 0.13, 0.04 - (k % 2) * 0.07, k % 2 ? P5.neon : 0xe88aa8); q.add(new THREE.OctahedronGeometry(0.017), u, 0.15, 0.04 - (k % 2) * 0.07, [0xe8862e, 0x6a9a4a, 0xf0c040, 0xd8503a][k]); q.wall(0.012, 0.009, 0.026, 6, u + 0.05, 0.125, -0.03 + (k % 2) * 0.06, P5.pearlGlass); } };
    if (K.fan) K.fan((q) => dishes(g.on(q, [0, 0, 0])), [0, 0, 0], [1, 0, 0], 0, ROPE.freq, 0, 0.085); else dishes(up(g, 0.04)); folk(K, g, 0, -0.17, 0, 0xf4f0ea, { hat: 'top', hatColor: 0xf4f0ea, L: [-0.12, 0.19, 0.08], R: [0.12, 0.19, 0.08], step: 0.03 }); }
  // au fond, les cases de nacre de la garnison sur leurs pilotis, les tambours, le premier rang qui bat des mains
  for (const [x, z, m, R, h, ry] of [[0, -1.52, 0.62, 0.32, 0.4, 0], [-1.28, -1.16, 0.3, 0.25, 0.32, 0.75], [1.28, -1.16, 0.3, 0.25, 0.32, -0.75]] as [number, number, number, number, number, number][]) { const g = f.sub(x, z, ry); for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.tube([u * (m / 2 + 0.04), 0, w * R * 0.5], [u * (m / 2), 0.14, w * R * 0.4], 0.014, P5.shellD, false, 4); nacreShell(g, 0, 0.12, 0, m, R, h, { segs: 6 }); g.plate(0.1, 0.13, 0.02, 0, 0.13, R * 0.86, 0xffe2b0, true); for (let k = 0; k < 3; k++) g.box(0.13, 0.03, 0.05, 0, k * 0.04, R + 0.13 - k * 0.045, P5.shellD); }
  drummer(K, f, -0.62, -0.92, 0.2, 0.13, 0); drummer(K, f, -0.42, -0.98, 0.1, 0.17, 0.4); drummer(K, f, -0.22, -0.94, 0, 0.11, 0.8);
  [[-1.35, 0.72], [-1.16, 0.88], [-0.96, 0.8], [-0.74, 0.94], [-0.55, 0.84]].forEach(([x, z], i) => { const g = f.sub(x, z, PI - 0.4 + i * 0.12); if (i % 2) kid(K, g, 0, 0, 0, cloth(5, i + 2), { L: [-0.012, 0.18, 0.06], R: [0.012, 0.18, 0.06] }); else folk(K, g, 0, 0, 0, cloth(5, i + 4), { skirt: cloth(5, i + 4), long: true, L: [-0.012, 0.16, 0.06], R: [0.012, 0.16, 0.06] }); });
  watch(K, f, 0.22, { L: [-0.012, 0.17, 0.06], R: [0.012, 0.17, 0.06] }); watch(K, f, 0.44, { L: [-0.06, 0.23, 0.01], R: [0.06, 0.23, 0.01] }); watch(K, f, 0.57, { sit: true, y: 0.045 }); watch(K, f, 0.76, { R: [0.06, 0.2, 0.02] });
  // les jardins d'algues, les lampes de perle, les cocotiers
  for (const [x, z, r] of [[1.62, 1.1, 0.24], [-1.72, 1.0, 0.2], [1.9, -0.72, 0.17]] as V3[]) { f.wall(r + 0.03, r + 0.05, 0.05, 12, x, 0, z, P5.shell); pool(f, x, 0.04, z, r + 0.03, 10); for (let k = 0; k < 6; k++) { const a = k * 1.05, d = r * 0.6; f.cone(0.028, 0.1 + H(k, 4) * 0.1, 4, x + Math.sin(a) * d, 0.03, z + Math.cos(a) * d, [P5.algae, 0xd88aa0, 0x9a7ad0][k % 3]); } f.ball(0.03, x, 0.09, z, P5.neon2, true); }
  for (const [x, z] of [[0.86, 1.72], [-0.86, 1.72], [2.32, 0.55], [-2.32, 0.55], [-2.2, -0.72], [0.62, -1.02]]) lamp5(f, x, z, 0.34); PALMS4.forEach(([x, z, h], i) => cocotier(f, x, z, h, 51 + i * 7, { lean: 0.1, ry: Math.atan2(z, -x) })); vaa(f, 1.5, 0.01, 2.52, 0.95, { ry: PI + 0.36, c: P5.shell }); fern(f, -1.6, 2.66, 0.13, 4, P5.algae); fern(f, 2.82, 1.9, 0.12, 5); fern(f, -2.82, -1.7, 0.12, 6);
  if (K.far) far5(new Lean(K.far()), W, dress);
}
function far5(f: Lean, W: Works, dress: number[]) {
  yard(f, 0xeadfcf, true); rampart(f, W, true, 0.11); band(f, [0.1, 0.1], [0.084, 0.165], 18, P5.pearlGlass, { glow: true }); TOWERS.forEach((t, i) => tower5(f, t, true, i % 2 === 1)); f.add(new THREE.TorusGeometry(0.36, 0.05, 3, 6, PI), 0, 0.26, RR - 0.08, P5.shell); f.shell('b', 0.26, 0.16, 0.01, 0.14, 1.05, -1.52, TEAM_A);
  for (const s of [-1, 1]) { stand5(f, s * 2.04, true); dot(f, s * 2.02, 0.92, 0, dress[s > 0 ? 0 : 1], 0.1); } skipRope(up(f, ROPE.y), 10, 0.026, 3); starRing(f, 0, 0.006, 0, 1.36, { t: 0.02, far: true }); f.shell('bfdrl', 2.3, 0.003, 0.56, 0, 0.002, 0, 0xd8ccdc); for (let i = 0; i < 12; i++) dot(f, -1.04 + i * 0.19, 0.15, [0.21, -0.2, 0.02][i % 3], i === 1 ? 0xf4f0ea : NIGHT);
  for (const [x, z, m, R, h, ry] of [[0, -1.52, 0.62, 0.32, 0.4, 0], [-1.28, -1.16, 0.3, 0.25, 0.32, 0.75], [1.28, -1.16, 0.3, 0.25, 0.32, -0.75]] as [number, number, number, number, number, number][]) nacreShell(f, x, 0.12, z, m, R, h, { ry, far: true }); PALMS4.forEach(([x, z, h], i) => cocotier(f, x, z, h, 51 + i * 7, { lean: 0.1, ry: Math.atan2(z, -x), far: true })); for (const [x, z] of [[0.42, 0.86], [0.4, 1.08], [0.36, 1.26], [0.08, 1.72], [-1.2, 0.8]]) dot(f, x, 0, z, NIGHT);
}

export const MODELS: MahinaMaquettes = { fort: { size: 6, cap: 14500, ages: { 3: sandFort, 4: isletFort, 5: ropeFort } } };
