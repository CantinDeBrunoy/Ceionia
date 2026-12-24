import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { tilted } from '../../../stable';
import { P0, P1, P2, P3, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, chips, clawSail, cocoLamp, cocotier, facet, fern, hen, nuts, palmRoof, pig, smokeAt, soil, soup, stone, tapaBand, tinRoof, torch, up } from '../pieces';
import { BLACK, BRASS, LIT, colors, gasLamp, half, kid, rope, still } from './frontForge';
import { post, spin } from './workshop';

/**
 * Les moulins des Mahina (2 × 2) façon maquette (lot 13b, 24 déc. 2026), âges 2 et 3, dessinés pour toute leur parcelle (de -1 à
 * 1) : l'ancien n'en couvrait que la moitié. Les Septi en font leur fabrique (`septiKin`), sous 6 500 triangles, `K` compris.
 * - Les Grands Voyages, la râperie, le moulin des marins : six voiles de pirogue tournent en haut d'une tour et entraînent la
 *   râpe de nacre. De vieux marins le mènent comme un navire, avec vigie, ancre, chaloupe, et le mal de mer.
 * - La Vapeur, l'huilerie, ça glisse : la vis du pressoir dépasse le toit, un tonneau a débordé, la cour est une patinoire d'or.
 */
const PI = Math.PI, COPRA = 0xf6f0e2, OIL = 0xe2a83a, OILL = 0xf2cc66;
/** Les cocotiers de la lisière, à chaque âge : assez rentrés pour que leurs palmes restent sur la parcelle */
const PALM2 = [[0.86, -0.86, 0.94, 2], [0.2, -0.85, 0.78, 6], [-0.86, 0.16, 0.62, 4]], PALM3 = [[-0.86, -0.9, 0.98, 1], [0.32, -0.86, 0.9, 5], [-0.86, 0.04, 0.72, 3]];

/** Le bras de moulin : tourne autour de z au point (x, y, z) */
const rotor = (K: ModelKit, f: Lean, at: V3, speed: number) => { const w = f.w(...at); return f.on(K.turn(w, [Math.sin(f.ry), 0, Math.cos(f.ry)], speed), w); };
/** Facette plane vue du dessus */
const flat = (f: Lean, pts: [number, number][], y: number, c: number) => { let s = 0; pts.forEach(([x, z], i) => { const [u, w] = pts[(i + 1) % pts.length]; s += x * w - u * z; }); facet(f, (s > 0 ? [...pts].reverse() : pts).map(([x, z]): V3 => [x, y, z]), c); };
/** Une nappe à plat au bord souple : `edge(a)` donne le rayon */
function pool(f: Lean, x: number, y: number, z: number, edge: (a: number) => number, n: number, c: number) {
  const pos: number[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, b = ((i + 1) / n) * PI * 2; pos.push(0, 0, 0, Math.cos(b) * edge(b), 0, Math.sin(b) * edge(b), Math.cos(a) * edge(a), 0, Math.sin(a) * edge(a)); }
  soup(f, pos, x, y, z, c);
}

// ---------- Les Grands Voyages : le moulin des marins ----------

/** Les six voiles, leurs vergues, une lampe à chaque pointe et les bouts de corde de l'une à l'autre, le moyeu sculpté ; un gamin s'est accroché */
function sails(R0: Lean, at: V3, cols: number[][], K: ModelKit) {
  const n = 6, L = 0.6, R = up(R0.sub(at[0], at[2]), at[1]);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * PI * 2, [c, c2] = cols[k % cols.length];
    tilted(R, 0, 0, 0, 0, a, (h) => { h.tube([0, 0, 0], [0, L * 0.55, 0], 0.012, P0.postD, false, 4); clawSail(h, 0, 0.09, 0.006, L - 0.09, { c, c2, open: 0.56 }); });
    const b = a + PI / 3, r = L * 0.97, off = -0.05, p = (t: number): V3 => [-Math.sin(t + off * -1) * r, Math.cos(t + off * -1) * r, 0.006]; R.tube(p(a), p(b), 0.0035, P0.sennit, false, 3); R.add(new THREE.OctahedronGeometry(0.022).scale(1, 1.3, 1), -Math.sin(a) * (L + 0.02), Math.cos(a) * (L + 0.02), 0.01, LIT, true);
  }
  R.add(new THREE.CylinderGeometry(0.055, 0.07, 0.07, 8).rotateX(PI / 2), 0, 0, 0.0, P2.lashRed); R.add(new THREE.CylinderGeometry(0.03, 0.05, 0.04, 6).rotateX(PI / 2), 0, 0, 0.055, BLACK);
  tilted(R, 0, 0, 0, 0, PI / 3, (h) => { h.tube([0.24, 0.5, 0.02], [0.24, 0.42, 0.03], 0.004, P0.sennit, false, 3); folk(K, h.sub(0.24, 0.03, 0, 0.8), 0, 0, 0, cloth(2, 1), { y: 0.33, L: [-0.012, 0.54, 0.0], R: [0.012, 0.54, 0.0] }); });
}

function sailors(p: Parts, K: ModelKit, v: number) {
  const g = new Lean(p), th = [P0.thatch, dark(P0.thatch, 0.9), P0.thatchL][v], sand = [0xc8b084, 0xbca47c, 0xd0ba90][v], still0 = still(K), TX = -0.36, TZ = -0.4, HY = 1.13;
  const CR: [number, number][] = [[P2.sail, 0xe8d8b4], [P2.lashRed, 0xa84a30], [0xe0a42c, 0xecc05a], [P1.nightBlue, 0x365a84], [0xeee4cc, P2.sail], [0xb0683a, 0xc8824e]], cols = CR.map((_, i) => CR[(i + v * 2) % 6]);
  soil(g, [[-0.3, 0.3, 0.6], [0.45, 0.35, 0.52], [0.1, -0.4, 0.62], [-0.72, -0.3, 0.3], [0.72, 0.8, 0.24]], sand, 1311);
  // la tour : quatre cocotiers inclinés, liés de noir et de rouge ; en haut la cabine à pignon sculpté, sa lucarne éclairée
  { const T = g.sub(TX, TZ), leg = (s: number, t: number, y: number): V3 => [s * (0.31 - y * 0.2), y, t * (0.29 - y * 0.18)];
    for (const s of [-1, 1]) for (const t of [-1, 1]) { T.tube(leg(s, t, 0), leg(s, t, 1.0), 0.026, P0.post, false, 6); stone(T, s * 0.31, 0, t * 0.29, 0.05, P0.basalt, s + t * 3 + 9); }
    for (const [y0, y1] of [[0.1, 0.44], [0.56, 0.96]]) for (const s of [-1, 1]) { T.tube(leg(s, 1, y0), leg(-s, 1, y1), 0.011, P0.bamboo, false, 4); T.tube(leg(s, -1, y0), leg(-s, -1, y1), 0.011, P0.bamboo, false, 4); T.tube(leg(-1, s, y0), leg(-1, -s, y1), 0.011, P0.bamboo, false, 4); T.tube(leg(1, s, y0), leg(1, -s, y1), 0.011, P0.bamboo, false, 4); }
    for (const y of [0.5, 0.96]) { const a = 0.31 - y * 0.2, b = 0.29 - y * 0.18; for (const s of [-1, 1]) { T.tube([-a - 0.04, y, s * b], [a + 0.04, y, s * b], 0.016, P0.postD, false, 5); T.tube([s * a, y, -b - 0.04], [s * a, y, b + 0.04], 0.016, P0.postD, false, 5); for (const t of [-1, 1]) T.wall(0.034, 0.034, 0.03, 6, s * a, y - 0.035, t * b, P2.lashRed); } }
    // l'arbre du moulin, qui descend à la meule
    T.wall(0.022, 0.022, 0.98, 6, 0, 0.02, 0, P1.carved); for (const y of [0.3, 0.7]) T.wall(0.03, 0.03, 0.03, 6, 0, y, 0, P2.lashBlack);
    const C = up(T, 0.98); C.box(0.34, 0.02, 0.4, 0, 0, 0, P0.postD); C.box(0.28, 0.17, 0.34, 0, 0.02, 0, P1.carved); C.plate(0.1, 0.1, 0.006, -0.02, 0.05, 0.172, P1.carvedD); for (const s of [-1, 1]) C.sub(s * 0.141, 0.02, s * PI / 2).plate(0.1, 0.08, 0.006, 0, 0.07, 0, LIT, true);
    tapaBand(C, 0, 0.16, 0.173, 0.28, 0.026); const r = C.sub(0, 0, PI / 2); r.gable(0.44, 0.2, 0.4, 0, 0.18, 0, th); for (const s of [-1, 1]) { C.tube([s * 0.23, 0.165, 0.226], [-s * 0.03, 0.4, 0.226], 0.014, P2.lashRed, false, 5); for (const t of [0.35, 0.7]) r.tube([-0.224, 0.18 + 0.2 * t + 0.006, s * 0.2 * (1 - t)], [0.224, 0.18 + 0.2 * t + 0.006, s * 0.2 * (1 - t)], 0.006, t > 0.5 ? P2.lashRed : P2.lashBlack, false, 3); }
    // la vigie à cheval sur le faîte, la main en visière : toujours pas de terre
    folk(K, C, 0, -0.1, 0.7, cloth(2, 4), { y: 0.385, sit: true, L: [-0.05, 0.4, 0.02], R: [0.012, 0.485, 0.05] }); C.tube([0, 0.38, -0.2], [0, 0.74, -0.2], 0.006, P0.postD, false, 4); facet(C, [[0, 0.72, -0.2], [0.02, 0.66, -0.36], [0, 0.61, -0.2]], P2.lashRed, true);
  }
  // les voiles, sur leur arbre couché
  g.tube([TX, HY - 0.02, TZ + 0.14], [TX, HY, TZ + 0.42], 0.026, P0.postD, false, 7); { const at: V3 = [TX, HY, TZ + 0.42]; sails(rotor(K, g, at, 0.32), at, cols, still0); }
  // la passerelle : un pont de pirogue accroché à la tour, sa proue, son bastingage ; le capitaine à la conque, l'homme de barre
  { const y = 0.46, D = up(g.sub(0.3, TZ - 0.02), y); for (let k = 0; k < 5; k++) D.box(0.8, 0.018, 0.074, -0.04, 0, -0.152 + k * 0.076, k % 2 ? P0.post : dark(P0.post, 0.88)); for (const x of [0.02, 0.32]) for (const z of [-0.15, 0.15]) g.wall(0.014, 0.018, y, 5, 0.3 + x, 0, TZ - 0.02 + z, P0.postD);
    for (const s of [-1, 1]) { facet(D, [[0.34, -0.02, s * 0.19], [0.34, 0.03, s * 0.19], [0.62, 0.17, 0], [0.55, 0.02, 0]], P2.lashRed, true); } facet(D, [[0.34, 0.018, 0.19], [0.62, 0.17, 0], [0.34, 0.018, -0.19]], dark(P0.post, 0.8), true); D.ball(0.022, 0.625, 0.17, 0, P1.nacre);
    for (const z of [-0.18, 0.18]) { for (let k = 0; k < 4; k++) D.wall(0.006, 0.006, 0.09, 4, -0.2 + k * 0.17, 0.018, z, P1.carved); D.tube([-0.22, 0.108, z], [0.34, 0.108, z], 0.007, P2.lashRed, false, 4); }
    folk(K, D, 0.27, 0.02, 1.1, 0x24466e, { y: 0.018, hair: 0xe8e4dc, beard: [0xe8e4dc, 0.035], L: [-0.02, 0.18, 0.05], R: [0.012, 0.185, 0.06], hat: undefined }); D.add(new THREE.ConeGeometry(0.02, 0.07, 6).rotateX(-PI / 2 - 0.3), 0.33, 0.215, 0.05, P1.nacre);
    folk(K, D, 0.02, -0.06, 1.3, cloth(2, 0), { y: 0.018, L: [-0.02, 0.1, 0.07], R: [0.03, 0.12, 0.07], work: { s: 1, amp: 0.25, freq: 0.9, tool: (h, w) => { h.tube([w[0], w[1] + 0.03, w[2]], [w[0], 0.02, w[2] + 0.05], 0.006, P0.bamboo, false, 4); h.box(0.03, 0.05, 0.006, w[0], 0.0, w[2] + 0.055, P0.bamboo); } } });
    // le mal de mer : plié sur la rambarde, tout vert, un ami lui tape dans le dos
    tilted(D, -0.1, 0.05, 0.13, -PI / 2, -1.0, (h) => folk(still0, h, 0, 0, PI / 2, cloth(2, 3), { skin: 0x9ab070, L: [-0.05, 0.16, 0.05], R: [0.05, 0.16, 0.05] })); folk(K, D, -0.22, 0.06, 1.0, cloth(2, 2), { y: 0.018, L: [-0.05, 0.08, 0.02], R: [0.03, 0.14, 0.08], work: { s: 1, amp: 0.4, freq: 2.4 } });
    cocoLamp(D, 0.44, 0.02, 0.07); for (const x of [-0.1, 0.2]) cocoLamp(g, 0.3 + x, y - 0.1, TZ + 0.17, 0.1);
    // l'échelle de coupée, la chaloupe pendue au flanc
    for (const s of [-1, 1]) g.tube([0.38 + s * 0.035, 0, 0.06], [0.38 + s * 0.035, y + 0.03, TZ + 0.18], 0.007, P0.bamboo, false, 4); for (let k = 1; k < 7; k++) g.box(0.07, 0.007, 0.009, 0.38, (k / 7) * y, 0.06 + (k / 7) * (TZ + 0.12), P0.bamboo); }
  { const T = g.sub(TX - 0.34, TZ, PI / 2); canoeHull(T, 0, 0.5, 0, 0.46, 0.05, 0.07, 0x8a4a2e); for (const s of [-1, 1]) T.tube([s * 0.13, 0.57, 0], [s * 0.1, 0.93, 0.13], 0.004, P0.sennit, false, 3); }
  // l'ancre : le moulin est au mouillage
  { rope(g, [TX - 0.24, 0.5, TZ + 0.24], [-0.84, 0.06, 0.62], 0.26, 0.006); g.add(new THREE.DodecahedronGeometry(0.085, 0).scale(1, 0.75, 0.9), -0.86, 0.05, 0.66, P0.basaltL); g.add(new THREE.TorusGeometry(0.075, 0.009, 3, 8).rotateY(0.7), -0.86, 0.055, 0.66, P0.sennit); g.tube([-0.94, 0.03, 0.58], [-0.78, 0.05, 0.75], 0.013, P1.carved, false, 5); g.add(new THREE.TorusGeometry(0.05, 0.011, 3, 9).rotateX(PI / 2), -0.68, 0.012, 0.8, P0.sennit); g.add(new THREE.TorusGeometry(0.036, 0.011, 3, 8).rotateX(PI / 2), -0.68, 0.03, 0.8, P0.sennit); }
  // la râpe : une roue hérissée de nacre dans son auge, la courroie qui descend de l'arbre ; on y presse les demi-noix, il neige du coco
  { const X = -0.32, Z = 0.36, S = g.sub(X, Z); S.shell('b', 0.44, 0.09, 0.24, 0, 0, 0, P1.carved); S.shell('b', 0.4, 0.012, 0.2, 0, 0.085, 0, COPRA); for (const s of [-1, 1]) { S.box(0.03, 0.27, 0.05, s * 0.2, 0, 0, P2.lashRed); S.box(0.045, 0.03, 0.065, s * 0.2, 0.27, 0, BLACK); }
    const w = S.w(0, 0.22, 0), W = S.on(K.turn(w, [1, 0, 0], 1.6), w); W.add(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 10).rotateZ(PI / 2), 0, 0.22, 0, P0.post); W.tube([-0.25, 0.22, 0], [0.25, 0.22, 0], 0.014, BLACK, false, 5); { const pos: number[] = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 10; i++) { const a = ((i + (j % 2) * 0.5) / 10) * PI * 2, x = -0.095 + j * 0.0475, q = (r: number, d: number, u: number): V3 => [x + u, 0.22 + Math.cos(a + d) * r, Math.sin(a + d) * r]; pos.push(...q(0.148, -0.08, -0.014), ...q(0.176, 0.02, 0), ...q(0.148, -0.08, 0.014)); pos.push(...q(0.148, -0.08, 0.014), ...q(0.176, 0.02, 0), ...q(0.148, 0.1, 0)); pos.push(...q(0.148, 0.1, 0), ...q(0.176, 0.02, 0), ...q(0.148, -0.08, -0.014)); } soup(W, pos, 0, 0, 0, P1.nacre); }
    for (const s of [-1, 1]) g.tube([X + 0.23, 0.22 + s * 0.05, Z], [TX + 0.02, 0.42 + s * 0.03, TZ], 0.005, P0.sennit, false, 3);
    const press = (x: number, z: number, ry: number, c: number, work: boolean) => { const h = folk(K, S, x, z, ry, cloth(2, c), { step: 0.03, L: [-0.022, 0.14, 0.085], R: [0.022, 0.14, 0.085], work: work ? { s: 1, amp: 0.16, freq: 2.6 } : undefined }); h.ball(0.02, 0, 0.14, 0.098, 0x6a4a2a); };
    press(-0.08, 0.25, PI, 1, true); press(0.08, 0.26, PI, 3, false);
    // la neige de coco : le tas devant, les flocons, le râpeur blanc des pieds à la tête et l'ombre propre qu'il a laissée sur la natte
    for (const [x, z, r, h] of [[0.33, 0.02, 0.1, 0.07], [0.27, 0.13, 0.07, 0.045], [-0.3, 0.1, 0.09, 0.05]]) { S.cone(r, h, 8, x, 0, z, COPRA); } chips(S, 0, 0.12, 0.42, 26, COPRA, 71, 0.016);
    folk(K, S, 0.46, 0.17, 0.5, COPRA, { skin: 0xf0e8d8, hair: COPRA, legs: 0xf4eee0, L: [-0.08, 0.1, 0.03], R: [0.08, 0.1, 0.03] }); { const N = S.sub(-0.4, -0.06, 0.55); for (const x of [-0.11, 0.11]) N.wall(0.007, 0.008, 0.26, 4, x, 0, 0, P0.postD); N.box(0.24, 0.21, 0.008, 0, 0.04, 0, COPRA); for (const t of [-1, 1]) { N.plate(0.022, 0.075, 0.004, t * 0.017, 0.055, 0.005, 0x8a6a40); N.plate(0.016, 0.075, 0.004, t * 0.052, 0.135, 0.005, 0x8a6a40, false, t * -0.5); } N.plate(0.058, 0.055, 0.004, 0, 0.125, 0.006, 0x8a6a40); N.plate(0.038, 0.036, 0.004, 0, 0.187, 0.006, 0x8a6a40); } }
  // la presse à lait de coco sous sa tresse, tordue par deux hommes ; les bols
  { const S = g.sub(0.42, 0.52); for (const s of [-1, 1]) { S.tube([s * 0.2, 0, -0.05], [s * 0.17, 0.3, 0], 0.013, P0.post, false, 5); S.tube([s * 0.2, 0, 0.05], [s * 0.17, 0.3, 0], 0.013, P0.post, false, 5); } S.tube([-0.2, 0.3, 0], [0.2, 0.3, 0], 0.013, P0.postD, false, 5); for (let k = 0; k < 5; k++) S.tube([(k % 2 ? 0.018 : -0.018), 0.29 - k * 0.032, 0], [(k % 2 ? -0.018 : 0.018), 0.258 - k * 0.032, 0], 0.024, k % 2 ? P1.mat : dark(P1.mat, 0.85), false, 6); S.tube([-0.12, 0.13, 0.05], [0.12, 0.13, -0.05], 0.009, P0.bamboo, false, 4);
    folk(K, S, -0.15, 0.1, 2.0, cloth(2, 0), { step: 0.03, L: [-0.02, 0.13, 0.05], R: [0.02, 0.13, 0.05] }); folk(K, S, 0.16, -0.1, -1.1, cloth(2, 2), { step: 0.03, L: [-0.02, 0.13, 0.05], R: [0.02, 0.13, 0.05] }); S.cup(0.075, 0.045, 0.045, 9, 0, 0, 0, P1.carved); S.cyl(0.066, 0.066, 0.006, 9, 0, 0.04, 0, COPRA); S.tube([0, 0.13, 0], [0, 0.04, 0], 0.005, COPRA, false, 4); }
  // le magasin rond au fond à droite, sa lampe, les noix en tas à l'entrée ; les nattes où sèche la râpure, une poule dessus
  { const X = 0.64, Z = -0.66; for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2 + 0.3; g.wall(0.013, 0.015, 0.2, 5, X + Math.cos(a) * 0.2, 0, Z + Math.sin(a) * 0.2, P0.post); } g.wall(0.19, 0.19, 0.12, 10, X, 0, Z, P1.mat); g.plate(0.1, 0.14, 0.006, X, 0, Z + 0.196, P1.carvedD); g.plate(0.07, 0.1, 0.006, X, 0, Z + 0.2, LIT, true); palmRoof(g, X, 0.19, Z, 0.0, 0.29, 0.24, { c: th, rows: 4, segs: 6 }); nuts(g, 0.86, -0.36, 16, 3); nuts(g, 0.9, -0.24, 9, 5); }
  [[0.8, 0.16, 0.2], [0.82, 0.42, 0.1]].forEach(([x, z, ry], i) => { const n = g.sub(x, z, ry); n.box(0.24, 0.008, 0.2, 0, 0, 0, P1.mat); for (let k = 0; k < 4; k++) n.plate(0.21, 0.003, 0.03, 0, 0.008, -0.072 + k * 0.048, k % 2 ? COPRA : 0xe8d8b8); if (i) hen(up(n, 0.01), 0.03, 0.02, 2, 0xe8dcc8); });
  kid(K, g, 0.66, 0.24, 1.4, cloth(2, 4), { L: [-0.03, 0.14, 0.04], R: [0.05, 0.1, 0.07] });
  // la lisière : cocotiers, fougères, torches, paniers de noix, le mât, le cochon
  for (const [x, z, h, s] of PALM2) cocotier(g, x, z, h, s, { ry: Math.atan2(z, -x) }); for (const [x, z] of [[-0.9, -0.8], [0.94, 0.72], [-0.44, 0.94], [0.34, -0.8]]) fern(g, x, z, 0.09, Math.round(x * 9 + z * 5));
  for (const [x, z] of [[-0.02, 0.86], [0.92, 0.0], [-0.92, 0.9]]) torch(g, x, 0, z, 0.3); basket(g, 0.02, 0, 0.62, 0.05, COPRA); basket(g, 0.12, 0, 0.68, 0.045, 0x6a4a2a); half(g, 0.02, 0, 0.74); half(g, 0.09, 0, 0.78); pig(g, -0.24, 0, 0.86, 0.3, 0x4a3c36, 1.2); colors(g, -0.93, -0.42, 0.7, 2); for (const x of [0.2, 0.42]) carvedPost(g, x, 0, 0.92, 0.2, 0.016, { c: P2.lashRed, top: false });
  if (!K.far) return;
  const Q = new Lean(K.far()); { const T = Q.sub(TX, TZ); for (const s of [-1, 1]) for (const t of [-1, 1]) T.tube([s * 0.31, 0, t * 0.29], [s * 0.11, 1, t * 0.11], 0.026, P0.post, false, 3); T.shell('b', 0.28, 0.2, 0.34, 0, 0.98, 0, P1.carved); T.sub(0, 0, PI / 2).gable(0.44, 0.2, 0.4, 0, 1.16, 0, th); }
  Q.box(0.76, 0.03, 0.38, 0.3, 0.45, TZ - 0.02, P0.post); facet(Q, [[0.68, 0.48, TZ + 0.17], [0.92, 0.63, TZ - 0.02], [0.68, 0.48, TZ - 0.21]], P2.lashRed, true); for (const z of [-0.15, 0.15]) Q.wall(0.02, 0.02, 0.46, 3, 0.62, 0, TZ - 0.02 + z, P0.postD);
  Q.wall(0.19, 0.19, 0.2, 6, 0.64, 0, -0.66, P1.mat); palmRoof(Q, 0.64, 0.19, -0.66, 0, 0.29, 0.24, { c: th, far: true }); Q.shell('b', 0.44, 0.1, 0.24, -0.32, 0, 0.36, COPRA); for (const [x, z] of [[0.8, 0.16], [0.82, 0.42]]) Q.shell('b', 0.24, 0.01, 0.2, x, 0, z, COPRA);
  for (const [x, z, h, s] of PALM2) cocotier(Q, x, z, h, s, { ry: Math.atan2(z, -x), crown: 0.2, far: true }); for (const [x, z, c, y] of [[-0.4, 0.61, P1.ochre, 0], [-0.24, 0.62, P1.mat, 0], [0.14, 0.53, COPRA, 0], [0.27, 0.62, P0.tapa, 0], [0.58, 0.42, P0.tapaBrown, 0], [0.57, -0.4, P1.nightBlue, 0.48], [0.32, -0.48, P0.tapa, 0.48], [0.1, -0.35, P0.tapaBrown, 0.48]]) post(Q, x, z, c, y);
}

// ---------- La Vapeur : l'huilerie, ça glisse ----------

/** Celui qui glisse : couché dans l'air ou par terre, `rz` son inclinaison (0 : debout), `ry` vers où il part */
const slip = (K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, rz: number, c: number, o: FolkO = {}, k = 1) => tilted(f, x, y, z, ry, rz, (h) => folk(still(K), h.sub(0, 0, 0, k), 0, 0, PI / 2, c, o));
/** Le sillage clair qu'un glisseur laisse dans l'huile */
function wake(f: Lean, pts: [number, number][], w: number) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / L) * w, nz = ((b[0] - a[0]) / L) * w; flat(f, [[a[0] - nx, a[1] - nz], [a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz]], 0.0125, OILL); } }
/** Fût d'huile, debout ou couché le long de z */
function drum(f: Lean, x: number, z: number, c: number, y = 0, lie = false) { if (lie) { f.add(new THREE.CylinderGeometry(0.055, 0.055, 0.15, 9).rotateX(PI / 2), x, y + 0.055, z, c); for (const t of [-0.04, 0.04]) f.add(new THREE.CylinderGeometry(0.0585, 0.0585, 0.012, 9, 1, true).rotateX(PI / 2), x, y + 0.055, z + t, dark(c, 0.7)); return; } f.cup(0.055, 0.055, 0.15, 9, x, y, z, c); for (const t of [0.035, 0.1]) f.wall(0.0585, 0.0585, 0.012, 9, x, y + t, z, dark(c, 0.7)); f.add(new THREE.CircleGeometry(0.014, 5).rotateX(-PI / 2), x + 0.025, y + 0.152, z, BLACK); }

function slippery(p: Parts, K: ModelKit, v: number) {
  const g = new Lean(p), roof = [P3.paintGreen, P3.paintRust, P3.paintBlue][v], trim = [P3.paintRust, P3.paintGreen, P3.paintRust][v], yard = [0xc4a882, 0xb89e7c, 0xccb48e][v], PX = 0.36, PZ = -0.3, still0 = still(K);
  soil(g, [[-0.35, 0.4, 0.62], [0.4, 0.35, 0.62], [0, -0.45, 0.8], [0.7, -0.2, 0.36], [-0.74, 0.0, 0.3]], yard, 1331);
  // l'huilerie : ses murs de chaux, sa frise, son toit de tôle ronde, la porte d'où sortent les sacs
  { const e = g.sub(-0.42, -0.62), W = 0.92, D = 0.46, h = 0.32; e.box(W + 0.06, 0.04, D + 0.06, 0, 0, 0, P0.basaltL); e.shell('b', W, h, D, 0, 0.04, 0, P3.lime); for (const s of [0, PI]) { const q = e.sub(0, 0, s); q.plate(W, 0.045, 0.006, 0, 0.04, D / 2 + 0.002, trim); tapaBand(q, 0, h, D / 2 + 0.004, W, 0.03); }
    tinRoof(e, 0, h + 0.04, 0, W - 0.32, 0.32, 0.27, roof); e.plate(0.22, 0.22, 0.008, 0.08, 0.04, D / 2 + 0.002, trim); e.plate(0.17, 0.19, 0.008, 0.08, 0.04, D / 2 + 0.006, LIT, true); for (const x of [-0.34, -0.16, 0.34]) { e.plate(0.09, 0.12, 0.006, x, 0.15, D / 2 + 0.002, P3.win, true); for (const s of [-1, 1]) e.plate(0.03, 0.13, 0.01, x + s * 0.063, 0.145, D / 2 + 0.002, trim); }
    const b = e.sub(0, 0, PI); for (const x of [-0.3, 0, 0.3]) { b.plate(0.1, 0.12, 0.006, x, 0.15, D / 2 + 0.002, P3.win, true); b.plate(0.12, 0.012, 0.02, x, 0.14, D / 2 + 0.006, P3.limeD); }
    // une planche va de la porte au pressoir : les sacs de coprah y passent
    sacks(e, -0.28, 0.34, 5); }
  // le pressoir : la cage de lattes, la grande vis qui dépasse le toit, son écrou de bois rouge, la roue à dents que mène la vapeur
  { const S = g.sub(PX, PZ); S.wall(0.3, 0.32, 0.09, 10, 0, 0, 0, P0.basaltL); S.add(new THREE.RingGeometry(0.2, 0.3, 10).rotateX(-PI / 2), 0, 0.09, 0, OIL); for (const r of [0.302, 0.215]) S.wall(r, r, 0.022, 10, 0, 0.085, 0, P0.basalt);
    S.wall(0.185, 0.185, 0.3, 12, 0, 0.09, 0, dark(P3.copra, 0.7)); for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2; S.sub(Math.sin(a) * 0.192, Math.cos(a) * 0.192, a).plate(0.05, 0.31, 0.014, 0, 0.09, 0, k % 2 ? P0.post : dark(P0.post, 1.15)); } for (const y of [0.13, 0.33]) S.wall(0.206, 0.206, 0.028, 12, 0, y, 0, BLACK); S.cyl(0.17, 0.17, 0.05, 12, 0, 0.37, 0, P0.postD);
    for (const s of [-1, 1]) { S.box(0.085, 0.98, 0.1, s * 0.36, 0, 0, trim); S.box(0.1, 0.03, 0.12, s * 0.36, 0.98, 0, BLACK); S.tube([s * 0.36, 0.5, 0.05], [s * 0.36, 0, 0.24], 0.018, P0.postD, false, 4); } S.box(0.84, 0.13, 0.15, 0, 0.72, 0, trim); for (const s of [-1, 1]) S.plate(0.02, 0.14, 0.005, s * 0.2, 0.715, 0.076, BLACK); S.plate(0.16, 0.09, 0.005, 0, 0.74, 0.077, BRASS);
    const T = spin(K, S, [0, 0, 0], 0.55); T.wall(0.062, 0.062, 1.0, 9, 0, 0.42, 0, 0x7a5236); { const pos: number[] = [], pos2: number[] = [], n = 60, r = 0.098, y = (i: number) => 0.43 + (i / n) * 0.96, q = (i: number, R: number, d: number): V3 => { const a = -(i / n) * PI * 2 * 6; return [Math.cos(a) * R, y(i) + d, Math.sin(a) * R]; }; for (let i = 0; i < n; i++) { const A = q(i, 0.058, 0.046), B = q(i + 1, 0.058, 0.046), C = q(i, r, 0), D = q(i + 1, r, 0), E = q(i, 0.058, -0.046), F = q(i + 1, 0.058, -0.046); pos.push(...A, ...C, ...B, ...C, ...D, ...B); pos2.push(...C, ...E, ...D, ...E, ...F, ...D); } soup(T, pos, 0, 0, 0, 0xdca468); soup(T, pos2, 0, 0, 0, 0x9a6640); }
    T.cyl(0.3, 0.3, 0.05, 12, 0, 1.4, 0, P0.postD); T.cyl(0.24, 0.24, 0.012, 12, 0, 1.45, 0, P0.post); for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; T.sub(Math.sin(a) * 0.31, Math.cos(a) * 0.31, a).box(0.05, 0.045, 0.05, 0, 1.402, 0, trim); } T.cone(0.06, 0.07, 6, 0, 1.46, 0, BRASS); hen(up(T, 1.462), 0.17, 0.06, 1.2, 0xe8dcc8);
    // l'huile : elle coule du bec dans le fût, qui déborde
    S.tube([-0.2, 0.1, 0.22], [-0.33, 0.24, 0.42], 0.001, OIL); S.box(0.07, 0.035, 0.16, -0.12, 0.06, 0.34, P0.postD, false, 0, -0.35); }
  // la machine : la chaudière de briques et de fer, la haute cheminée, le volant et la courroie qui monte à la roue
  { const M = g.sub(0.76, -0.68); M.shell('b', 0.36, 0.16, 0.32, 0, 0, 0, 0xa85a42); M.shell('b', 0.38, 0.02, 0.34, 0, 0.16, 0, P3.limeD); M.add(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 10).rotateZ(PI / 2), 0, 0.27, 0, 0x4a4e52); for (const x of [-0.12, 0, 0.12]) M.add(new THREE.CylinderGeometry(0.1145, 0.1145, 0.016, 10, 1, true).rotateZ(PI / 2), x, 0.27, 0, BRASS); M.plate(0.11, 0.09, 0.006, 0, 0.03, 0.162, BLACK); M.plate(0.08, 0.06, 0.006, 0, 0.04, 0.166, P0.fire, true); M.wall(0.045, 0.062, 0.86, 8, 0.1, 0.16, -0.1, P3.lime); for (const y of [0.45, 0.78, 0.98]) M.wall(0.06, 0.06, 0.03, 8, 0.1, y, -0.1, trim); smokeAt(K, M, 0.1, 1.04, -0.1, 2);
    folk(K, M, -0.02, 0.32, PI, cloth(3, 1), { L: [-0.02, 0.1, 0.07], R: [0.03, 0.1, 0.08], work: { s: 1, amp: 0.4, freq: 1.5, tool: (h, w) => { h.tube([w[0], w[1], w[2] - 0.03], [w[0], w[1] - 0.04, w[2] + 0.07], 0.004, P0.post, false, 3); h.box(0.03, 0.006, 0.03, w[0], w[1] - 0.05, w[2] + 0.08, P3.iron); } } }); nuts(M, 0.17, 0.26, 12, 4);
    g.tube([0.7, 0.4, -0.62], [PX + 0.24, 1.42, PZ - 0.16], 0.006, BLACK, false, 3); g.tube([0.62, 0.38, -0.72], [PX - 0.04, 1.42, PZ - 0.3], 0.006, BLACK, false, 3); }
  // le fût qui déborde, et la flaque : toute la cour
  const LX = -0.14, LZ = 0.42, edge = (k: number, s: number) => (a: number) => k * (0.4 + 0.1 * Math.sin(a * 3 + s) + 0.05 * Math.sin(a * 5 + s * 2) + 0.16 * Math.abs(Math.cos(a)));
  pool(g, LX, 0.004, LZ, edge(1.05, 0.6), 26, dark(OIL, 0.82)); pool(g, LX, 0.008, LZ, edge(0.99, 0.6), 26, OIL); { const S = g.sub(PX - 0.24, PZ + 0.52); S.cup(0.07, 0.06, 0.17, 10, 0, 0, 0, trim); for (const t of [0.03, 0.12]) S.wall(0.071, 0.068, 0.014, 10, 0, t, 0, BLACK); S.cyl(0.072, 0.066, 0.012, 10, 0, 0.165, 0, OILL); for (let k = 0; k < 5; k++) { const a = 2.2 + k * 0.62; facet(S, [[Math.cos(a) * 0.074, 0.17, Math.sin(a) * 0.074], [Math.cos(a + 0.4) * 0.074, 0.17, Math.sin(a + 0.4) * 0.074], [Math.cos(a + 0.3) * 0.082, 0.0, Math.sin(a + 0.3) * 0.082], [Math.cos(a + 0.05) * 0.082, 0.0, Math.sin(a + 0.05) * 0.082]], OILL, true); } pool(g, PX - 0.27, 0.0095, PZ + 0.55, (a) => 0.15 + 0.02 * Math.sin(a * 4), 12, OILL); S.tube([0.06, 0.24, -0.12], [0.01, 0.16, 0], 0.012, OILL, false, 5); }
  for (const [x, z, r] of [[-0.55, 0.3, 0.05], [-0.4, 0.66, 0.06], [0.14, 0.56, 0.045], [-0.1, 0.28, 0.035]]) flat(g, [[x - r, z], [x, z + r * 0.32], [x + r, z], [x, z - r * 0.32]], 0.0125, 0xf8e09a);
  // tout le monde glisse : le contremaître sur le dos, les pieds en l'air ; l'un sur le ventre, comme une pirogue ; deux se retiennent l'un à l'autre
  wake(g, [[-0.02, 0.3], [-0.18, 0.42], [-0.36, 0.46]], 0.022); slip(K, g, -0.4, 0.05, 0.46, 0.25, 1.32, 0xf1ede4, { legs: 0x3c4a5a, step: 0.055, L: [-0.09, 0.2, 0.0], R: [0.09, 0.2, 0.02] }); tilted(g, -0.62, 0.2, 0.36, 0.4, 0.5, (h) => { h.cyl(0.04, 0.04, 0.005, 8, 0, 0, 0, 0xe8d8a8); h.cup(0.022, 0.024, 0.024, 7, 0, 0.004, 0, 0xe8d8a8); });
  wake(g, [[0.32, 0.7], [0.12, 0.72], [-0.04, 0.7]], 0.026); slip(K, g, 0.04, 0.03, 0.7, PI, -1.5, cloth(3, 2), { L: [-0.03, 0.235, 0.0], R: [0.03, 0.235, 0.0] });
  slip(K, g, -0.34, 0.012, 0.7, 0.2, 0.42, cloth(3, 1), { step: 0.05, L: [-0.03, 0.15, 0.09], R: [0.03, 0.15, 0.09] }); slip(K, g, -0.16, 0.012, 0.66, PI + 0.2, 0.42, cloth(3, 3), { step: 0.05, L: [-0.03, 0.15, 0.09], R: [0.03, 0.15, 0.09] });
  // le porteur et ses sacs qui partent, le cochon les quatre pattes en étoile, la gamine qui patine comme une reine, sur une planche la queue pour glisser
  slip(K, g, -0.02, 0.014, 0.24, -0.4, 0.62, cloth(3, 4), { step: 0.055, L: [-0.08, 0.17, 0.03], R: [0.08, 0.18, 0.02] }); for (const [x, y, z, r] of [[-0.14, 0.27, 0.2, 0.4], [-0.06, 0.34, 0.12, -0.5]]) tilted(g, x, y, z, 0.3, r, (h) => h.ball(0.045, 0, 0, 0, P3.copra, false, 1.2, 0.75, 0.9));
  { const q = g.sub(-0.58, 0.58, 0.5, 1.15); q.shell('b', 0.085, 0.042, 0.044, 0, 0.01, 0, 0xe0a49a); q.shell('l', 0.036, 0.034, 0.034, 0.056, 0.014, 0, 0xe0a49a); q.shell('l', 0.012, 0.016, 0.018, 0.078, 0.018, 0, 0xc08a7a); for (const s of [-1, 1]) for (const t of [-1, 1]) q.tube([t * 0.03, 0.014, s * 0.018], [t * 0.055, 0.005, s * 0.055], 0.007, 0xc88a80, false, 4); }
  tilted(g, 0.16, 0.012, 0.42, 0.5, -0.16, (h) => { const q = kid(still0, h, 0, 0, PI / 2, cloth(3, 0), { skirt: 0xd8786c, long: true, L: [-0.09, 0.16, 0.0], R: [0.09, 0.17, 0.0] }); q.tube([0.01, 0.05, -0.01], [0.02, 0.09, -0.08], 0.011, 0xa8744e, false, 4); });
  [[0.52, 0.66, -1.5, 1], [0.6, 0.72, -1.6, 3], [0.69, 0.68, -1.4, 2]].forEach(([x, z, a, c], i) => { const h = kid(K, g, x, z, a, cloth(3, c), { L: [-0.05, 0.12, 0.04], R: [0.05, i ? 0.12 : 0.2, 0.03], work: i ? undefined : { s: 1, amp: 0.4, freq: 2 } }); if (i < 2) h.box(0.08, 0.01, 0.14, 0, 0.12, 0.05, P0.bamboo, false, 0, 0); });
  // le patron tout de blanc vêtu, son ombrelle, son journal : il arrive droit dessus, sans lever les yeux
  { const h = folk(K, g, -0.88, 0.5, PI / 2 - 0.1, 0xf8f4ea, { legs: 0xf8f4ea, step: 0.035, hat: 'brim', hatColor: 0xf4ead0, L: [-0.03, 0.15, 0.07], R: [0.03, 0.15, 0.07] }); h.box(0.11, 0.075, 0.005, 0, 0.135, 0.085, 0xf4f0e4); for (let k = 0; k < 3; k++) h.sub(0, 0.088, PI).box(0.085, 0.006, 0.002, 0, 0.15 + k * 0.018, 0.001, 0x6a665e); }
  // celui qui a une bonne idée : du sable, à la pelle, le seau vide
  folk(K, g, 0.42, 0.3, -1.9, cloth(3, 2), { step: 0.03, L: [-0.03, 0.12, 0.06], R: [0.03, 0.11, 0.09], work: { s: 1, amp: 0.5, freq: 1.4, axis: [0, 1, 0], tool: (h, w) => h.box(0.045, 0.02, 0.05, w[0], w[1] - 0.02, w[2] + 0.04, P3.iron) } }); g.cone(0.08, 0.05, 7, 0.56, 0, 0.26, P0.sand);
  // la poule en demi-noix, qui navigue ; le chien qui n'ose pas ; la table du monoï, ses flacons et la dame qui sent chaque bouchon
  half(g, -0.26, 0.012, 0.28, 2.1); hen(up(g, 0.03), -0.26, 0.28, -0.4, 0xa8603a);
  { const D = g.sub(-0.24, 0.93, 1.75); D.shell('b', 0.08, 0.035, 0.036, 0, 0.032, 0, 0xc8a070); D.box(0.036, 0.034, 0.03, 0.05, 0.056, 0, 0xc8a070); D.box(0.02, 0.014, 0.016, 0.076, 0.058, 0, 0x4a3426); for (const s of [-1, 1]) { D.box(0.008, 0.02, 0.008, 0.044, 0.085, s * 0.011, 0x8a6040); for (const t of [-0.03, 0.03]) D.shell('tb', 0.011, 0.034, 0.011, t, 0, s * 0.012, 0xc8a070); } D.tube([-0.04, 0.06, 0], [-0.07, 0.04, 0], 0.005, 0xc8a070, false, 3); }
  { const M = g.sub(0.3, 0.88, 0.1); M.box(0.26, 0.012, 0.1, 0, 0.09, 0, P0.post); for (const s of [-1, 1]) for (const t of [-1, 1]) M.shell('tb', 0.014, 0.09, 0.014, s * 0.115, 0, t * 0.038, P0.postD); tapaBand(M, 0, 0.06, 0.052, 0.26, 0.03); for (let k = 0; k < 6; k++) { const x = -0.1 + k * 0.04, z = k % 2 ? 0.018 : -0.018; M.wall(0.012, 0.014, 0.036, 5, x, 0.102, z, k % 3 ? OILL : 0xf0dca0); M.wall(0.006, 0.006, 0.014, 4, x, 0.138, z, [P1.nacre, P2.lashRed, P3.paintBlue][k % 3]); }
    folk(K, M, 0.0, -0.11, 0, cloth(3, 0), { skirt: 0xd8786c, long: true, L: [-0.03, 0.17, 0.05], R: [0.04, 0.11, 0.07] }); }
  // les fûts pleins, rangés, un qui roule ; la charrette, le réverbère, les cocotiers, le mât
  for (let k = 0; k < 6; k++) drum(g, 0.82 - (k % 2) * 0.12, 0.06 + Math.floor(k / 2) * 0.13, k % 3 ? trim : 0x6a7076); drum(g, 0.76, 0.12, trim, 0.152); drum(g, -0.7, 0.8, 0x6a7076, 0, true);
  for (const [x, z, h, s] of PALM3) cocotier(g, x, z, h, s, { ry: Math.atan2(z, -x) }); for (const [x, z] of [[-0.94, -0.3], [0.94, 0.52], [0.0, -0.94], [0.52, 0.94]]) fern(g, x, z, 0.09, Math.round(x * 9 + z * 5));
  for (const [x, z] of [[-0.68, -0.22], [0.92, 0.88], [-0.94, 0.86], [0.08, -0.14]]) gasLamp(g, x, z, 0.34); colors(g, 0.92, -0.28, 0.66, 3);
  if (!K.far) return;
  const Q = new Lean(K.far()); { const e = Q.sub(-0.42, -0.62); e.shell('b', 0.92, 0.36, 0.46, 0, 0, 0, P3.lime); tinRoof(e, 0, 0.36, 0, 0.6, 0.32, 0.27, roof, { far: true }); e.plate(0.17, 0.2, 0.006, 0.08, 0.03, 0.235, LIT, true); for (const x of [-0.34, -0.16, 0.34]) e.plate(0.09, 0.12, 0.006, x, 0.15, 0.235, P3.win, true); }
  { const S = Q.sub(PX, PZ); S.wall(0.3, 0.32, 0.1, 7, 0, 0, 0, OIL); S.cyl(0.2, 0.2, 0.32, 7, 0, 0.09, 0, P0.post); for (const s of [-1, 1]) S.box(0.085, 0.98, 0.1, s * 0.36, 0, 0, trim); S.box(0.84, 0.13, 0.15, 0, 0.72, 0, trim); }
  { const M = Q.sub(0.76, -0.68); M.shell('b', 0.36, 0.36, 0.3, 0, 0, 0, 0xa85a42); M.wall(0.045, 0.062, 0.86, 5, 0.1, 0.16, -0.1, P3.lime); } pool(Q, LX, 0.008, LZ, edge(1.02, 0.6), 12, OIL); Q.shell('b', 0.24, 0.15, 0.38, 0.76, 0, 0.19, trim);
  for (const [x, z, h, s] of PALM3) cocotier(Q, x, z, h, s, { ry: Math.atan2(z, -x), crown: 0.2, far: true }); Q.box(0.2, 0.05, 0.05, -0.48, 0.01, 0.46, P3.lime); Q.box(0.2, 0.05, 0.05, -0.06, 0.01, 0.7, 0xd8786c); for (const [x, z, c] of [[-0.36, 0.7, P3.paintBlue], [-0.18, 0.66, P3.paintGreen], [0.0, 0.24, 0xe0b04a], [0.16, 0.42, 0xd8786c], [-0.88, 0.5, 0xf8f4ea], [0.42, 0.3, 0xd8786c], [0.6, 0.7, P3.paintBlue]]) post(Q, x, z, c);
}
/** Sacs de coprah en tas */
function sacks(f: Lean, x: number, z: number, n: number) { for (let k = 0; k < n; k++) f.ball(0.05, x + (k % 3) * 0.095 + (k > 2 ? 0.045 : 0), k > 2 ? 0.09 : 0.03, z + H(k, 7) * 0.02, k % 2 ? P3.copra : dark(P3.copra, 1.12), false, 1, 0.8, 0.85); }

export const MODELS: MahinaMaquettes = { mill: { size: 2, ages: { 2: sailors, 3: slippery } } };
