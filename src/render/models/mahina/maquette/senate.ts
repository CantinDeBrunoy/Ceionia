import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { H, Lean, parasol } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { flames, limb } from '../../../fire';
import { bike } from '../../../modernhouse';
import { sector } from '../../../senate';
import { discWater, sheetWater } from '../../../buildingWater';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { basket, carvedPost, cocoLamp, coconutCrab, cocotier, facet, fern, gourd, hen, hullRoof, log, nacreShell, palmRoof, pig, pod, posts, smokeAt, soil, solarSail, soup, tapaBand, tapaRing, tinRoof, torch, up, vaa } from '../pieces';
import { TEAM_A } from '../../../teamPaint';
import { colors, gasLamp, half, kid, lamp4, lamp5, rope, still } from './frontForge';
import { fish, pond } from './pier';
import { dot, elder, sitDog, slabs, tern } from './temple';
import { foam, pool, sheet, spout } from './well';

/**
 * Le conseil des Mahina (2 × 2) façon maquette, de -1 à 1, âges 1 à 5 (âge 3 : lot 12d ; les autres : lot 13f, 25 déc. 2026).
 * Un conseil, c'est une parole partagée, tous assis en rond, et ça dure. On sourit de la longueur des discours, jamais des anciens.
 * - Âge 1, la marée (`tide`) : le discours a commencé à marée basse.
 * - Âge 2, le secret du conseil (`hedgehog`) : tout le village écoute, chacun au bout de son bambou.
 * - Âge 3, le couvercle (`lid`) : la salle ovale est une marmite, deux anses de fer aux bouts, un toit de tôle à poignée, et les
 *   débats sont si chauds que la vapeur soulève le toit. On l'a calé avec une cuillère géante. L'opposition remet du bois dessous.
 * - Âge 4, la table ronde (`roundTable`) : elle n'est pas entrée dans la salle. Les Septi l'ont aussi (`septiKin`).
 * - Âge 5, le conseil tourne en rond (`ringCanoe`) : une pirogue ronde, chacun y pagaie de son côté.
 */
const PI = Math.PI, M = 0.5, Z0 = -0.2, Y0 = 0.12, IRON = 0x4a5258, STEAM = 0xf4f2ec;
/** Point du tour d'un stade (longueur `m`, rayon `r`) à la fraction `s`, comptée du milieu de la façade vers +x, et le cap vers le dehors */
function round(m: number, r: number, s: number): [number, number, number] {
  let d = (((s % 1) + 1) % 1) * (2 * m + 2 * PI * r); const arc = PI * r;
  if (d < m / 2) return [d, r, 0]; d -= m / 2; if (d < arc) { const a = d / r; return [m / 2 + Math.sin(a) * r, Math.cos(a) * r, a]; } d -= arc;
  if (d < m) return [m / 2 - d, -r, PI]; d -= m; if (d < arc) { const a = PI + d / r; return [-m / 2 + Math.sin(a) * r, Math.cos(a) * r, a]; } return [-m / 2 + d - arc, r, 0];
}
/** Ce que `draw` dessine autour de l'origine, posé d'un bloc par la matrice `m` (un toit de travers) dans `q` */
function posed(q: Parts, m: THREE.Matrix4, draw: (g: Lean) => void) { const t = new Parts(); draw(new Lean(t)); for (const k of ['body', 'glow'] as const) for (const g of t[k]) { g.applyMatrix4(m); q[k].push(g); } }
/** Sénateur vu à mi-corps par-dessus le bord : la veste claire, l'écharpe de tapa, les cheveux blancs ou le chapeau, les deux mains `L` et `R`. 50 à 60 triangles */
function bust(f: Lean, x: number, y: number, z: number, ry: number, k: number, L: V3, R: V3) {
  const g = up(f.sub(x, z, ry), y), sk = [0x9a6a44, 0x8a5a38, 0xa87850][k % 3], coat = [0xf4efe4, 0xe8dcc4, 0x3e4a66, 0xf4efe4][k % 4], hair = k % 3 ? 0xe4e0d8 : 0x1e1a1a;
  g.shell('b', 0.06, 0.08, 0.038, 0, 0, 0, coat); facet(g, [[-0.03, 0.078, 0.0205], [-0.03, 0.052, 0.0205], [0.03, 0.004, 0.0205], [0.03, 0.032, 0.0205]], k % 2 ? P0.tapaBrown : P1.nightBlue); g.shell('b', 0.034, 0.038, 0.034, 0, 0.08, 0, sk);
  if (k % 4 === 2) { g.cup(0.044, 0.044, 0.006, 8, 0, 0.114, 0, 0xd8c08a); g.cup(0.02, 0.024, 0.022, 7, 0, 0.12, 0, 0xd8c08a); } else g.shell('b', 0.038, 0.015, 0.038, 0, 0.112, -0.002, hair); if (k % 3 === 1) g.shell('b', 0.03, 0.03, 0.012, 0, 0.07, 0.02, hair); g.shell('fbrl', 0.016, 0.008, 0.004, 0, 0.09, 0.018, 0x5a2a24);
  limb(g, [-0.032, 0.066, 0], L, 0.012, 0.009, coat, 4); limb(g, [0.032, 0.066, 0], R, 0.012, 0.009, coat, 4); for (const h of [L, R]) g.shell('b', 0.016, 0.018, 0.016, h[0], h[1], h[2], sk);
}
/** Bouffée de vapeur : trois boules serrées. 60 triangles */
function puff(f: Lean, x: number, y: number, z: number, s: number, seed: number) { for (let k = 0; k < 3; k++) f.add(new THREE.IcosahedronGeometry(s * (1 - k * 0.2), 0), x + (H(seed, k) - 0.5) * s * 1.7 * (k ? 1 : 0), y + k * s * 0.55, z + (H(seed, k + 5) - 0.5) * s * 1.7 * (k ? 1 : 0), k % 2 ? 0xe8e6e0 : STEAM, false, 0, 0, k + seed); }

function lid(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), lime = P3.lime, roof = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], S = still(K), g = f.sub(0, Z0, 0), h = up(g, Y0), RIM = Y0 + 0.315;
  // le socle de corail à trois gradins, l'escalier de face, la place
  soil(f, [[0, 0.8, 0.3], [-0.72, 0.68, 0.24], [0.76, 0.6, 0.24]], P1.coralD, 1610); for (let k = 0; k < 3; k++) pod(f, 0, 0, Z0, M, [[0.66 - k * 0.055, k * 0.04], [0.66 - k * 0.055, (k + 1) * 0.04]], k % 2 ? P1.coral : P3.limeD, { segs: 6, cap: true }); for (let k = 0; k < 4; k++) f.shell('b', 0.38, 0.03 * (4 - k), 0.055, 0, 0, 0.38 + k * 0.053, k % 2 ? P1.coral : lime);
  // la marmite : la panse de chaux, son bord de fonte, la frise de tapa, les anses ; dedans, ça rougeoie comme un bouillon
  pod(h, 0, 0, 0, M, [[0.42, 0], [0.47, 0.08], [0.475, 0.2], [0.435, 0.29]], lime, { segs: 7 }); pod(h, 0, 0, 0, M, [[0.434, 0.284], [0.49, 0.288], [0.49, 0.312], [0.405, 0.315]], IRON, { segs: 7 }); pod(h, 0, 0, 0, M, [[0.405, 0.315], [0.405, 0.2]], 0xe8b070, { segs: 6, glow: true }); pod(h, 0, 0, 0, M, [[0.41, 0.239], [0.4, 0.24]], 0xffb860, { segs: 6, cap: true, glow: true }); tapaRing(h, 0, 0.207, 0, M, 0.474, 0.045, { segs: 7 });
  for (const s of [-1, 1]) { h.add(new THREE.TorusGeometry(0.085, 0.018, 5, 9, PI).rotateX(PI / 2).rotateY((s * PI) / 2), s * (M / 2 + 0.455), 0.235, 0, IRON); for (const t of [-1, 1]) h.shell('b', 0.03, 0.05, 0.045, s * (M / 2 + 0.465), 0.212, t * 0.085, IRON); }
  for (let k = 0; k < 16; k++) { const s = (k + 0.5) / 16; if (k === 0 || k === 15) continue; const [x, z, a] = round(M, 0.468, s), w = h.sub(x, z, a); w.plate(0.092, 0.13, 0.012, 0, 0.056, 0, P3.limeD); w.plate(0.07, 0.108, 0.016, 0, 0.066, 0, P3.win, true); w.plate(0.006, 0.108, 0.019, 0, 0.066, 0, lime); }
  for (const k of [1, 2, 4, 6, 10, 12, 14, 15]) { const [x, z] = round(M, 0.495, k / 16); carvedPost(h, x, 0, z, 0.285, 0.017); }
  // la porte, entrouverte sur la lumière ; le président y sonne la cloche, personne n'écoute
  { const d = h.sub(0, 0.468, 0); d.plate(0.2, 0.2, 0.02, 0, 0, 0, P3.limeD); d.plate(0.14, 0.17, 0.024, 0, 0, 0, 0xffcf8a, true); for (const s of [-1, 1]) d.shell('b', 0.068, 0.168, 0.01, s * 0.088, 0, 0.042, P1.nightBlue, false, 0, s * 0.95); d.box(0.24, 0.025, 0.05, 0, 0.198, 0.02, P1.carved); folk(K, d, 0.01, 0.1, 0, 0xf4efe4, { beard: [0xe4e0d8, 0.05], hair: 0xe4e0d8, long: true, L: [-0.05, 0.1, 0.03], R: [0.055, 0.23, 0.05], work: { s: 1, amp: 0.45, freq: 3 } }); d.cone(0.022, 0.032, 6, 0.056, 0.2, 0.155, 0xd8a83a); }

  // le couvercle : le toit de tôle soulevé d'un côté, qui tremble ; sa poignée, le sifflet de bouilloire, le dessous qui rougeoie
  { const pv: V3 = [0, RIM, Z0 - 0.54], q = K.sway(pv, [1, 0, 0], 0.035, 2.4), tilt = (y: number, z: number) => new THREE.Matrix4().makeTranslation(0, y, z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.21, 0, 0.1)));
    posed(q, tilt(RIM + 0.135 - pv[1], Z0 - pv[2]), (L) => { tinRoof(L, 0, 0, 0, M, 0.545, 0.25, roof, { segs: 7, rust: 0.14 }); pod(L, 0, -0.012, 0, M, [[0, 0.2], [0.535, 0]], 0xf0a850, { segs: 5, glow: true }); for (const s of [-1, 1]) { L.shell('b', 0.035, 0.09, 0.05, s * 0.13, 0.24, 0, IRON); limb(L, [s * 0.13, 0.325, 0], [s * 0.08, 0.375, 0], 0.024, 0.026, P1.carved, 6); } limb(L, [-0.085, 0.375, 0], [0.085, 0.375, 0], 0.027, 0.027, P1.carved, 7); L.wall(0.018, 0.026, 0.1, 6, 0.3, 0.2, 0.05, 0xb8863a); L.cup(0.03, 0.03, 0.014, 6, 0.3, 0.3, 0.05, 0xb8863a); }); }
  // ils sont tous levés, penchés dehors : le poing, le doigt, les papiers ; la vapeur sort entre eux
  { const P: [number, V3, V3][] = [[-0.15, [-0.05, 0.11, 0.09], [0.06, 0.03, 0.08]], [-0.085, [-0.06, 0.1, 0.09], [0.07, 0.12, 0.08]], [-0.03, [-0.03, 0.03, 0.09], [0.05, 0.17, 0.05]], [0.03, [-0.07, 0.15, 0.04], [0.07, 0.15, 0.04]], [0.088, [-0.03, 0.03, 0.08], [0.02, 0.07, 0.13]], [0.145, [-0.05, 0.15, 0.05], [0.03, 0.03, 0.08]], [0.2, [-0.04, 0.09, 0.1], [0.04, 0.09, 0.1]], [0.262, [-0.05, 0.03, 0.07], [0.05, 0.14, 0.06]]]; P.forEach(([s, L, R], k) => { const [x, z, a] = round(M, 0.375, s); bust(g, x, RIM - 0.045, z, a + (k % 2 ? 0.25 : -0.25), k, L, R); }); { const [x, z, a] = round(M, 0.5, 0.2); facet(g.sub(x, z, a), [[-0.05, RIM + 0.07, 0], [-0.04, RIM + 0.03, 0.05], [0.05, RIM + 0.04, 0.06], [0.05, RIM + 0.08, 0]], 0xfaf6ea, true); } }
  for (const [s, y, r, k] of [[-0.118, 0.07, 0.052, 1], [0.0, 0.1, 0.046, 2], [0.117, 0.12, 0.06, 3], [0.232, 0.09, 0.066, 4], [0.3, 0.06, 0.05, 5]]) { const [x, z] = round(M, 0.5, s); puff(g, x, RIM + y, z, r, k); } { const [x, z] = round(M, 0.52, 0.12); smokeAt(K, g, x, RIM + 0.2, z, 0); const [x2, z2] = round(M, 0.52, -0.1); smokeAt(K, g, x2, RIM + 0.14, z2, 0); smokeAt(K, g, 0.33, RIM + 0.52, 0.1, 0); }
  // des chapeaux et une chaussure partis en l'air
  f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.006, 8), 0.62, 0.86, 0.3, 0xd8c08a, false, 0.5, 0.3); f.add(new THREE.CylinderGeometry(0.02, 0.026, 0.024, 7), 0.614, 0.872, 0.303, 0xd8c08a, false, 0.5, 0.3); f.shell('', 0.024, 0.016, 0.05, 0.3, 0.8, 0.5, 0x3a2a24, false, 0.6, 0.8);

  // la cuillère géante qui cale le couvercle, et ceux qui pèsent dessus : l'huissier, puis le groom pendu à ses pieds
  { const A: V3 = [-0.22, RIM + 0.055, 0.06], B: V3 = [-0.7, RIM + 0.16, 0.66]; limb(f, A, B, 0.024, 0.019, 0xb08a5a, 7); f.add(new THREE.SphereGeometry(0.08, 8, 4).scale(1, 0.5, 1.3), A[0] + 0.05, A[1] - 0.005, A[2] - 0.06, 0xb08a5a, false, 0, 0, -0.67); f.add(new THREE.TorusGeometry(0.03, 0.011, 4, 8).rotateY(PI / 2 - 0.67), B[0] - 0.022, B[1] + 0.006, B[2] + 0.028, 0xb08a5a); const y = RIM - 0.1; folk(S, f, -0.62, 0.56, 0.9, P1.nightBlue, { y, L: [-0.02, y + 0.235, 0.012], R: [0.03, y + 0.24, 0.0] }); folk(S, f, -0.62, 0.57, 0.9, 0xc8963a, { y: y - 0.2, hat: 'cap', L: [-0.018, y + 0.03, 0], R: [0.018, y + 0.03, 0] }); }
  // l'opposition remet du bois : le feu contre le socle, le soufflet, la réserve de bûches ; le pompier qui n'ose pas
  { const q = f.sub(0.68, 0.46, 0.75); for (const [a, b] of [[[-0.12, 0.02, 0.05], [0.05, 0.035, -0.06]], [[0.11, 0.02, 0.06], [-0.04, 0.035, -0.06]], [[0, 0.03, 0.1], [0, 0.055, -0.05]]] as [V3, V3][]) log(q, a, b, 0.02, 0x5a4030, 0xffa04a); flames(q, 0, 0.04, -0.01, 0.85, 4, 3); q.shell('b', 0.24, 0.004, 0.16, 0, 0, 0.01, 0x3a322c); smokeAt(K, q, 0, 0.24, -0.02, 1);
    folk(K, f, 0.84, 0.74, PI + 0.55, cloth(3, 0), { hat: 'cap', L: [-0.035, 0.1, 0.09], R: [0.035, 0.12, 0.09], work: { s: 1, amp: 0.25, freq: 3 } }); { const b = f.sub(0.79, 0.655, PI + 0.55); b.shell('b', 0.07, 0.02, 0.09, 0, 0.085, 0.01, 0x7a4a2e); b.shell('', 0.066, 0.02, 0.085, 0, 0.112, 0.008, 0x9a6a44, false, 0.16); b.tube([0, 0.095, 0.05], [0, 0.07, 0.11], 0.007, 0xb8863a, false, 4); }
    folk(S, f, 0.93, 0.44, -1.4, cloth(3, 5), { L: [-0.05, 0.12, 0.08], R: [0.05, 0.12, 0.08] }); log(f, [0.85, 0.125, 0.36], [0.85, 0.125, 0.54], 0.019, 0x6a4a34); for (let k = 0; k < 5; k++) log(f, [0.95 - (k > 2 ? 0.02 : 0), 0.02 + (k > 2 ? 0.034 : 0), 0.08 + (k % 3) * 0.042 + (k > 2 ? 0.02 : 0)], [0.8 - (k > 2 ? 0.02 : 0), 0.02 + (k > 2 ? 0.034 : 0), 0.14 + (k % 3) * 0.042 + (k > 2 ? 0.02 : 0)], 0.019, 0x6a4a34); }
  // la glace qui monte pour les calmer, portée à deux sur une perche ; elle a déjà fondu de moitié
  { const q = f.sub(0.24, 0.8, 2.5); q.tube([0, 0.155, -0.2], [0, 0.155, 0.2], 0.007, P0.bamboo, false, 4); for (const s of [-1, 1]) folk(K, q, 0.022, s * 0.16, 0, cloth(3, s + 3), { step: 0.04, R: [-0.01, 0.16, 0.03], L: [-0.045, 0.1, 0.0] }); for (const s of [-1, 1]) q.tube([0, 0.155, s * 0.05], [0, 0.03, s * 0.05], 0.003, P0.sennit, false, 3); q.shell('b', 0.1, 0.08, 0.12, 0, 0.03, 0, 0xdfeaf0); q.shell('b', 0.06, 0.03, 0.08, 0.01, 0.11, 0, 0xeef4f6); q.shell('b', 0.09, 0.003, 0.14, 0.01, 0.002, -0.02, 0x9ab4c4); }
  // les deux gardes se bouchent les oreilles ; les anciens dans leurs poteaux, de part et d'autre
  for (const s of [-1, 1]) { folk(S, f, s * 0.27, 0.56, s * 0.2, 0x2e3a52, { hat: 'cap', hatColor: 0x2e3a52, L: [-0.028, 0.165, 0.012], R: [0.028, 0.165, 0.012] }); carvedPost(f, s * 0.38, 0, 0.5, 0.3, 0.022, { face: true }); }
  // dehors, ceux qui sont déjà cuits : l'un les pieds dans le baquet, éventé à la palme ; l'autre à plat dos ; la greffière note tout
  { const q = f.sub(-0.84, 0.36, 1.05); q.box(0.1, 0.055, 0.07, 0, 0, 0, 0x9a7a52); folk(K, q, 0, 0, 0, 0xf4efe4, { sit: true, y: 0.057, hair: 0xe4e0d8, beard: [0xe4e0d8, 0.04], skin: 0xb8563a, L: [-0.06, 0.06, 0.0], R: [0.06, 0.06, 0.0] }); q.cup(0.052, 0.044, 0.045, 8, 0, 0, 0.085, 0x9a7a52); q.add(discWater(0.047, 8), 0, 0.046, 0.085, 0x7fa4b8); folk(K, q, -0.13, -0.03, 1.2, cloth(3, 3), { long: true, L: [-0.03, 0.12, 0.05], R: [0.02, 0.17, 0.08], work: { s: 1, amp: 0.5, freq: 2, tool: (t, a) => { t.tube([a[0], a[1], a[2]], [a[0] + 0.01, a[1] + 0.05, a[2] + 0.05], 0.004, P0.bamboo, false, 3); facet(t, [[a[0] - 0.03, a[1] + 0.05, a[2] + 0.04], [a[0] + 0.05, a[1] + 0.05, a[2] + 0.04], [a[0] + 0.06, a[1] + 0.13, a[2] + 0.1], [a[0] - 0.03, a[1] + 0.13, a[2] + 0.1]], 0x6a9a4a, true); } } }); }
  { const q = f.sub(-0.26, 0.86, 1.35); q.shell('b', 0.06, 0.035, 0.09, 0, 0.004, 0, 0xe8dcc4); q.shell('b', 0.034, 0.034, 0.034, 0, 0.006, -0.068, 0xb8563a); q.shell('b', 0.038, 0.038, 0.014, 0, 0.004, -0.09, 0x1e1a1a); for (const s of [-1, 1]) { q.shell('b', 0.022, 0.022, 0.09, s * 0.016, 0.004, 0.085, P1.nightBlue); limb(q, [s * 0.03, 0.026, -0.03], [s * 0.1, 0.01, -0.05], 0.011, 0.008, 0xe8dcc4, 4); } facet(q, [[-0.03, 0.041, -0.09], [-0.03, 0.041, -0.05], [0.03, 0.041, -0.05], [0.03, 0.041, -0.09]], 0xeef4f6); folk(K, q, 0.12, 0.02, -1.4, cloth(3, 4), { hat: 'brim', L: [-0.02, 0.1, 0.07], R: [0.03, 0.12, 0.06], work: { s: 1, amp: 0.25, freq: 2.2 } }); }
  { const q = f.sub(-0.62, 0.84, 0.6); q.box(0.13, 0.012, 0.08, 0, 0.09, 0.06, 0x9a7a52); for (const s of [-1, 1]) q.box(0.012, 0.09, 0.07, s * 0.05, 0, 0.06, 0x7a5a3a); q.shell('b', 0.06, 0.05, 0.05, 0, 0, -0.03, 0x7a5a3a); folk(K, q, 0, -0.03, 0, cloth(3, 1), { sit: true, y: 0.052, long: true, L: [-0.03, 0.115, 0.06], R: [0.03, 0.115, 0.06], work: { s: 1, amp: 0.3, freq: 4 } }); q.plate(0.05, 0.003, 0.05, 0, 0.102, 0.06, 0xfaf6ea); { const P: V3[] = [[0.03, 0.105, 0.08], [0.05, 0.1, 0.105], [0.06, 0.012, 0.12], [0.08, 0.006, 0.24]]; for (let i = 0; i < 3; i++) { const a = P[i], b = P[i + 1]; facet(q, [[a[0] - 0.022, a[1], a[2]], [b[0] - 0.022, b[1], b[2]], [b[0] + 0.022, b[1], b[2]], [a[0] + 0.022, a[1], a[2]]], 0xfaf6ea, true); } } }
  // derrière, celui qui s'enfuit par la fenêtre au bout de ses rideaux, son panier l'attend en bas
  { const [x, z, a] = round(M, 0.47, 7.5 / 16), q = g.sub(x, z, a); rope(q, [0, Y0 + 0.13, 0.01], [0.01, 0.05, 0.2], -0.03, 0.011, 0xf0e6d0); folk(S, q, 0.005, 0.18, PI, 0xf4efe4, { y: 0.09, L: [-0.012, 0.25, 0.09], R: [0.012, 0.22, 0.07] }); basket(q, 0.12, 0.0, 0.27, 0.035, 0xd8b04a); }
  colors(f, -0.93, -0.36, 0.7, 3); colors(f, 0.5, 0.64, 0.5, 3); for (const [x, z] of [[-0.95, 0.12], [0.94, 0.9], [-0.94, 0.92], [0.5, 0.95]]) gasLamp(f, x, z, 0.32); cocotier(f, -0.9, -0.9, 0.86, 1621, { lean: 0.05, ry: 2.4 }); cocotier(f, 0.9, -0.9, 0.76, 1622, { lean: 0.05, ry: 0.7 }); for (const [x, z, s] of [[-0.94, -0.62, 0.08], [0.94, -0.62, 0.08], [0.3, -0.94, 0.08], [-0.36, -0.94, 0.07], [0.62, 0.94, 0.06]]) fern(f, x, z, s, Math.round(x * 40 + z * 90));

  // de loin : le toit animé est déjà dessiné
  if (!K.far) return;
  const q = new Lean(K.far()), e = q.sub(0, Z0, 0); pod(q, 0, 0, Z0, M, [[0.66, 0], [0.62, 0.05], [0.56, 0.12]], P3.limeD, { segs: 3, cap: true }); q.shell('b', 0.38, 0.09, 0.2, 0, 0, 0.44, lime); pod(e, 0, Y0, 0, M, [[0.42, 0], [0.475, 0.12], [0.44, 0.29]], lime, { segs: 3 }); pod(e, 0, Y0, 0, M, [[0.434, 0.284], [0.49, 0.29], [0.48, 0.315]], IRON, { segs: 3 }); pod(e, 0, Y0, 0, M, [[0.475, 0.09], [0.483, 0.17]], P3.win, { segs: 3, glow: true }); q.shell('b', 0.14, 0.17, 0.02, 0, Y0, Z0 + 0.475, 0xffcf8a, true);
  for (const s of [-0.13, -0.06, 0.0, 0.06, 0.13, 0.2]) { const [x, z, a] = round(M, 0.4, s); e.shell('b', 0.06, 0.13, 0.04, x, RIM - 0.03, z, s > 0.1 ? 0x3e4a66 : 0xf4efe4, false, 0, a); } for (const [s, y] of [[-0.1, 0.09], [0.1, 0.14], [0.24, 0.11]]) { const [x, z] = round(M, 0.5, s); e.add(new THREE.OctahedronGeometry(0.09), x, RIM + y, z, STEAM); }
  limb(q, [-0.22, RIM + 0.055, 0.06], [-0.7, RIM + 0.16, 0.66], 0.024, 0.019, 0xb08a5a, 4); q.shell('b', 0.06, 0.3, 0.05, -0.62, RIM - 0.29, 0.56, P1.nightBlue); q.cone(0.07, 0.16, 5, 0.68, 0.02, 0.46, 0xffa04a, true); for (const [x, z, c] of [[0.84, 0.74, cloth(3, 0)], [0.93, 0.44, cloth(3, 5)], [0.15, 0.93, cloth(3, 2)], [0.33, 0.67, cloth(3, 4)], [-0.27, 0.56, 0x2e3a52], [0.27, 0.56, 0x2e3a52], [-0.84, 0.36, 0xf4efe4], [-0.62, 0.84, cloth(3, 1)]]) q.shell('b', 0.055, 0.17, 0.045, x, 0, z, c); q.shell('b', 0.1, 0.09, 0.1, 0.24, 0.03, 0.8, 0xdfeaf0);
  cocotier(q, -0.81, -0.81, 0.86, 1621, { far: true, lean: 0.02, ry: 2.4, crown: 0.14 }); cocotier(q, 0.81, -0.81, 0.76, 1622, { far: true, lean: 0.02, ry: 0.7, crown: 0.14 });
}

// ---------- Le Temps des Marae : la marée ----------

const HOAR = 0xf2eee4, SKINS = [0x9a6a44, 0x8a5a38, 0xa87850], LAGOON = 0x5f8fa8, RIPPLE = 0xbcd4de;
/** Un mur bas le long d'un stade (longueur `m`), du rayon `r0` au rayon `r1`, de `y0` à `y1`, de la fraction `a` à `b` du tour : le dehors, le dessus, le dedans */
function kerb(f: Lean, x: number, z: number, m: number, r0: number, r1: number, y0: number, y1: number, a: number, b: number, n: number, c: number) {
  const pos: number[] = [], P = (r: number, y: number, k: number): V3 => { const [u, w, h] = round(m, r0, a + ((b - a) * k) / n); return [u + Math.sin(h) * (r - r0), y, w + Math.cos(h) * (r - r0)]; };
  const q = (A: V3, B: V3, C: V3, D: V3) => pos.push(...A, ...B, ...C, ...A, ...C, ...D);
  for (let k = 0; k < n; k++) { q(P(r1, y0, k), P(r1, y0, k + 1), P(r1, y1, k + 1), P(r1, y1, k)); q(P(r0, y1, k), P(r1, y1, k), P(r1, y1, k + 1), P(r0, y1, k + 1)); q(P(r0, y0, k + 1), P(r0, y0, k), P(r0, y1, k), P(r0, y1, k + 1)); }
  soup(f, pos, x, 0, z, c);
}
/** Le bord d'un stade dans la direction `a` (0 vers +x, PI / 2 vers +z) : pour une nappe d'eau (`pond`) */
function brim(m: number, r: number, a: number): [number, number] { const dx = Math.cos(a), dz = Math.sin(a), t = r / Math.max(1e-6, Math.abs(dz)); if (Math.abs(t * dx) <= m / 2) return [t * dx, t * dz]; const c = (Math.sign(dx) * m) / 2, u = c * dx + Math.sqrt(r * r - c * c * dz * dz); return [u * dx, u * dz]; }
interface WetO { L?: V3; R?: V3; c?: number; beard?: number; black?: boolean; bun?: boolean; nod?: number; leaf?: boolean }
/** Un ancien assis dans l'eau jusqu'à la poitrine (l'eau est à y = 0 de `f`) : le buste, l'étoffe en travers, la tête, les ronds dans l'eau. 65 triangles */
function soaked(f: Lean, x: number, z: number, ry: number, k: number, o: WetO = {}): Lean {
  const g = f.sub(x, z, ry, 1.12), sk = SKINS[k % 3], hair = o.black ? 0x1e1a1a : HOAR, n = o.nod ?? 0, hz = n * 0.026, hy = 0.052 - Math.abs(n) * 0.008, c = o.c ?? P0.tapa;
  g.add(new THREE.RingGeometry(0.046, 0.062, 9).rotateX(-PI / 2), 0, 0.0035, 0, RIPPLE);
  g.shell('b', 0.056, 0.062, 0.036, 0, -0.01, 0, sk); facet(g, [[-0.029, 0.052, 0.0195], [-0.029, 0.024, 0.0195], [0.029, -0.008, 0.0195], [0.029, 0.018, 0.0195]], c); facet(g, [[0.029, 0.052, -0.0195], [0.029, 0.024, -0.0195], [-0.029, -0.008, -0.0195], [-0.029, 0.018, -0.0195]], c);
  g.shell('b', 0.033, 0.036, 0.033, 0, hy, hz, sk); g.shell('b', 0.037, 0.015, 0.037, 0, hy + 0.031, hz - 0.001, hair); g.shell('b', 0.037, 0.034, 0.012, 0, hy + 0.002, hz - 0.016, hair);
  if (o.beard) g.shell('b', 0.03, o.beard, 0.013, 0, hy + 0.012 - o.beard, hz + 0.019, hair); if (o.bun) g.add(new THREE.OctahedronGeometry(0.0165), 0, hy + 0.052, hz - 0.012, hair); if (o.leaf) g.cup(0.024, 0.026, 0.008, 7, 0, hy + 0.036, hz, 0x5e8f3e);
  for (const [s, h] of [[-1, o.L ?? [-0.05, 0.004, 0.03]], [1, o.R ?? [0.05, 0.004, 0.03]]] as [number, V3][]) { limb(g, [s * 0.031, 0.044, 0], h, 0.011, 0.009, sk, 4); g.shell('b', 0.016, 0.016, 0.016, h[0], h[1] - 0.004, h[2], sk); }
  return g;
}
/** Une sandale de fibre, à plat. 14 triangles */
function sandal(f: Lean, x: number, y: number, z: number, ry: number, c = 0xb08a50) { const g = up(f.sub(x, z, ry), y); g.shell('b', 0.022, 0.007, 0.05, 0, 0, 0, c); g.shell('bfd', 0.026, 0.009, 0.01, 0, 0.004, 0.006, P0.tapaBrown); }

/**
 * Âge 1, la marée. Le discours a commencé à marée basse. Les anciens sont toujours assis en rond, l'eau leur arrive à la poitrine, et
 * personne n'aurait l'impolitesse d'interrompre. L'orateur, debout sur sa pierre, le dos au canal, n'a rien vu.
 */
function tide(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), M1 = 0.44, C = 0.29, R0 = 0.5, WY = 0.09, w = up(f, WY), thatch = [P0.thatch, 0xb0925c, 0xc8ae74][v], sash = [P0.tapa, 0xd8a85a, 0xb8583a][v];
  // le marae de basalte bordé de corail, ouvert à gauche sur le canal ; l'eau y est montée jusqu'au bord
  { const G = [0.79, 1.71]; kerb(f, 0, C, M1, R0, R0 + 0.085, 0, 0.098, G[0], G[1], 30, P0.basalt); kerb(f, 0, C, M1, R0 - 0.004, R0 + 0.094, 0.096, 0.112, G[0], G[1], 30, P1.coral);
    for (let k = 0; k < 34; k++) { const s = G[0] + ((G[1] - G[0]) * (k + 0.5)) / 34, [x, z, a] = round(M1, R0 + 0.085, s), h = 0.03 + H(k, 3) * 0.02; if (z < -0.42) continue; f.sub(x, z + C, a).plate(0.055, h, 0.01, 0, 0.012 + (k % 3) * 0.018, 0, k % 2 ? P0.basaltL : dark(P0.basalt, 0.8)); } }
  pond(f, WY, 0, C, (a) => { const [x, z] = brim(M1, R0 + 0.004, a); return [x, z + C]; }, 26, LAGOON); sheet(f, -0.86, WY - 0.002, C, 0.28, 0.135, LAGOON);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) f.shell('b', 0.085, 0.1 + H(k, 7) * 0.02, 0.05, -0.79 - k * 0.088, 0, C + s * 0.095, k % 2 ? P0.basaltL : P0.basalt); foam(w, -0.72, 0, C, 0.07, LAGOON, 8); foam(w, -0.93, 0, C + 0.01, 0.06, LAGOON, 7);
  // ça déborde devant : deux filets, leur flaque ; les enfants écopent
  for (const [x, wd] of [[-0.12, 0.1], [0.14, 0.07]] as [number, number][]) { const z = C + R0 + 0.094; f.shell('btrl', wd, 0.016, 0.1, x, 0.1, z - 0.046, LAGOON); p.water(sheetWater(wd, 0.112, 0.02), x, f.base, z, LAGOON); } pool(f, 0.0, 0.006, 0.93, 0.066, 9, LAGOON);

  // le fale fono : deux gradins de corail qui descendent dans l'eau, la couronne de poteaux, le grand toit de palmes
  const Z = -0.55, D = 0.15, d = up(f, D); pod(f, 0, 0, Z, 0.62, [[0.41, 0], [0.405, 0.075]], P0.basalt, { segs: 6 }); pod(f, 0, 0, Z, 0.62, [[0.41, 0.075], [0.405, 0.09], [0.33, 0.092]], P1.coral, { segs: 6 }); pod(f, 0, 0, Z, 0.62, [[0.335, 0.09], [0.33, D]], P1.coralD, { segs: 6 }); pod(f, 0, 0, Z, 0.62, [[0.335, D - 0.004], [0.33, D]], P1.coral, { segs: 6, cap: true });
  for (let k = 0; k < 20; k++) { const [x, z, a] = round(0.62, 0.408, k / 20 + 0.02); f.sub(x, z + Z, a).plate(0.075, 0.03, 0.008, 0, 0.01 + (k % 2) * 0.03, 0, k % 2 ? P0.basaltL : dark(P0.basalt, 0.8)); }
  posts(d, 0, 0, Z, 0.62, 0.285, 0.27, { n: 3, t: 0.012, c: P1.carved }); palmRoof(d, 0, 0.25, Z, 0.56, 0.39, 0.42, { c: thatch }); pod(d, 0, 0.262, Z, 0.56, [[0, 0.3], [0.37, -0.012]], 0xc08848, { segs: 5, glow: true });
  for (const s of [-1, 1]) { carvedPost(f, s * 0.3, 0.09, -0.185, 0.36, 0.021, { face: true }); tapaBand(d, s * 0.19, 0.225, Z + 0.287, 0.2, 0.034); cocoLamp(d, s * 0.19, 0.15, Z + 0.2, 0.09); } pod(d, 0, 0, Z, 0.62, [[0.25, 0.001], [0.25, 0.0025]], 0xe0bc80, { segs: 5, cap: true, glow: true });
  // dessous : les nattes sèches et vides, les tambours, le dîner qui refroidit ; la relève est assise au bord, au sec
  for (const x of [-0.42, -0.22, 0.0, 0.22, 0.42]) d.shell('b', 0.13, 0.006, 0.1, x, 0, Z + 0.03, x % 0.44 ? P1.mat : 0xdcc88e); for (const s of [-1, 1]) { d.cup(0.045, 0.038, 0.1, 8, s * 0.53, 0, Z - 0.02, P1.carvedD); d.cup(0.046, 0.046, 0.008, 8, s * 0.53, 0.098, Z - 0.02, P0.tapa); }
  d.shell('b', 0.26, 0.01, 0.1, 0.02, 0.004, Z + 0.17, 0x5e8f3e); for (let k = 0; k < 6; k++) d.add(new THREE.OctahedronGeometry(0.02), -0.08 + k * 0.04, 0.026, Z + 0.17 + (k % 2) * 0.03 - 0.015, [0xd8843a, 0x9ab04a, 0x7a4a2a][k % 3], false, 0, 0, k); smokeAt(K, d, 0.02, 0.05, Z + 0.17, 0);
  kid(S, d, -0.33, Z + 0.245, 0.1, cloth(1, 1), { sit: true, y: 0.004, L: [-0.02, 0.085, 0.045], R: [0.02, 0.085, 0.045] }); kid(S, d, -0.24, Z + 0.25, -0.2, cloth(1, 4), { sit: true, y: 0.004, R: [0.06, 0.12, 0.05] }); pig(d, 0.36, 0, Z + 0.24, -0.9, 0x4a3c36, 0.9);
  folk(K, d, 0.2, Z + 0.2, 0.5, cloth(1, 2), { long: true, L: [-0.04, 0.09, 0.045], R: [0.03, 0.16, 0.05], work: { s: 1, amp: 0.25, freq: 2.2, axis: [0, 0, 1] } });

  // la nuit, les lampes flottent dans leurs noix, entre les anciens
  for (const [x, z] of [[-0.2, C + 0.22], [0.27, C - 0.16], [-0.48, C - 0.02], [0.1, C + 0.3], [0.56, C + 0.02]]) { w.cup(0.021, 0.012, 0.015, 6, x, 0, z, 0x5a3a22); w.cone(0.011, 0.034, 4, x, 0.012, z, 0xffc060, true); }

  // l'orateur sur sa pierre, de l'eau aux mollets, le bâton haut, les yeux au ciel ; une sterne s'est posée sur le bâton
  { const z = -0.02; f.cup(0.08, 0.1, 0.145, 7, 0, 0, z, P0.basaltL); const g = elder(K, f, 0, z, 0, 0xb8583a, { y: 0.145, beard: [HOAR, 0.05, 0.034], L: [-0.075, 0.345, 0.03], R: [0.07, 0.275, 0.045], work: { s: -1, amp: 0.3, freq: 1.3, axis: [0, 0, 1] } }); g.tube([0.07, 0.14, 0.045], [0.07, 0.5, 0.045], 0.007, P1.carved, false, 5); g.box(0.02, 0.05, 0.02, 0.07, 0.48, 0.045, P0.tapaBlack); tern(g, 0.07, 0.532, 0.045, 1.2); g.add(new THREE.RingGeometry(0.098, 0.122, 11).rotateX(-PI / 2), 0, WY + 0.0035, 0, RIPPLE); }
  // le cercle des anciens, de l'eau jusqu'à la poitrine, tournés vers le milieu
  { const seat = (a: number): [number, number] => [Math.sin(a) * 0.43, C + 0.03 + Math.cos(a) * 0.32], at = (i: number, a: number, o: WetO) => { const [x, z] = seat(a); return soaked(w, x, z, Math.atan2(-x, C + 0.03 - z), i, { c: sash, ...o }); };
    at(0, 2.45, { beard: 0.03, L: [-0.012, 0.06, 0.05], R: [0.012, 0.06, 0.05] });
    { const g = at(1, 1.95, { leaf: true, L: [-0.045, 0.125, 0.01], R: [0.045, 0.125, 0.01] }); g.cup(0.052, 0.03, 0.026, 8, 0, 0.128, 0.004, P1.carved); g.add(new THREE.CircleGeometry(0.047, 8).rotateX(-PI / 2), 0, 0.15, 0.004, 0xd8c8a0); }
    { const g = at(2, 1.42, { black: true, bun: true }); tern(g, 0, 0.128, 0, 0.4); }
    { const g = at(4, 0.9, { beard: 0.05, nod: 0.9 }); g.shell('b', 0.028, 0.004, 0.06, 0, 0.004, 0.055, HOAR); }
    // le plus petit : on ne voit plus de lui que son bambou, son chapeau s'en va
    { const [x, z] = seat(0.42), g = w.sub(x, z, 0.3); g.tube([0, -0.01, 0], [0.012, 0.095, 0], 0.0075, 0xd0c070, false, 5); g.add(new THREE.RingGeometry(0.02, 0.05, 9).rotateX(-PI / 2), 0, 0.0035, 0, RIPPLE); for (const [a, b, r] of [[0.03, 0.02, 0.009], [-0.022, 0.028, 0.007], [0.012, -0.03, 0.006]]) g.add(new THREE.OctahedronGeometry(r), a, 0.006, b, 0xe8f0f2); g.cup(0.045, 0.045, 0.005, 9, 0.1, 0.004, 0.02, 0xd8c08a); g.cup(0.021, 0.024, 0.022, 8, 0.1, 0.008, 0.02, 0xd8c08a); }
    { const g = at(5, -0.16, { beard: 0.03, R: [0.07, 0.03, 0.05] }); half(g, 0.075, 0.03, 0.055, 1.2); }
    { const g = at(3, -0.78, { bun: true, L: [-0.03, 0.05, 0.06], R: [0.03, 0.05, 0.06] }); fish(g, 0, 0.066, 0.08, 0.09, 0xe08a3a, PI / 2, 0.2); }
    { const g = at(7, -1.36, { beard: 0.03, R: [0.05, 0.1, 0.02] }); g.tube([0.05, 0.06, 0.02], [0.03, 0.19, 0.0], 0.005, 0x5e8f3e, false, 3); g.add(new THREE.CircleGeometry(0.085, 6).rotateX(-1.35), 0.02, 0.19, 0.01, 0x6fa03e); g.add(new THREE.CircleGeometry(0.085, 6).rotateX(PI - 1.35), 0.02, 0.189, 0.01, 0x4f7f3c); }
    at(8, -1.9, { black: true, nod: -0.4, L: [-0.05, 0.095, 0.0] }); at(6, -2.42, { beard: 0.04, leaf: true, R: [0.03, 0.02, 0.055], L: [-0.03, 0.02, 0.055] }); }
  // au milieu, le bol à kava flotte, un crabe dedans, les demi-noix autour ; un poisson saute, un autre traverse
  { const pv = f.w(0.0, WY, C + 0.03), g = f.on(K.sway(pv, [0.6, 0, 1], 0.09, 1.1), pv), b = up(g, WY - 0.004); b.cup(0.095, 0.055, 0.045, 10, 0, 0, C + 0.03, P1.carved); b.wall(0.1, 0.1, 0.01, 10, 0, 0.042, C + 0.03, P1.carvedD); b.add(new THREE.CircleGeometry(0.09, 10).rotateX(-PI / 2), 0, 0.0465, C + 0.03, 0xc8b48a); coconutCrab(up(b.sub(0.0, C + 0.03, 0, 0.62), 0.075), 0, 0, 0.6); }
  for (const [x, z] of [[0.14, C + 0.12], [-0.17, C + 0.02], [0.03, C + 0.19], [-0.06, C - 0.12], [0.2, C - 0.08]]) half(w, x, -0.004, z, 1.05); w.add(new THREE.RingGeometry(0.1, 0.118, 12).rotateX(-PI / 2), 0, 0.0035, C + 0.03, RIPPLE);
  fish(w, -0.2, 0.075, C + 0.15, 0.1, 0xd8b03a, 0.5, 0.7); foam(w, -0.25, 0, C + 0.17, 0.035, LAGOON, 6); fish(w, 0.17, 0.008, C + 0.02, 0.09, 0x3a5a7a, 2.6, 0.1);
  // l'échanson continue le service, en pirogue
  { const x = 0.55, z = C + 0.2, pv = f.w(x, WY, z), g = up(f.on(K.sway(pv, [1, 0, 0.3], 0.06, 0.9), pv), WY - 0.008).sub(x, z, 0.95); vaa(g, 0, 0, 0, 0.36, { c: 0x9a6a40, paddle: false }); folk(S, g, -0.05, 0, PI / 2, 0xe0a04a, { sit: true, y: 0.036, L: [-0.045, 0.09, 0.05], R: [0.03, 0.13, 0.085] }); half(g, 0.045, 0.127, -0.03, 1.2); gourd(g, 0.09, 0.03, 0, 1.4); }
  // les sandales et un chapeau prennent le canal, une poule en radeau ouvre la route
  for (const [x, z, r] of [[-0.6, C + 0.05, 1.3], [-0.63, C - 0.02, 1.8], [-0.7, C + 0.035, 1.5], [-0.735, C - 0.03, 1.2], [-0.8, C + 0.02, 1.7], [-0.52, C - 0.06, 0.9]]) sandal(w, x, 0.001, z, r, x < -0.7 ? 0x8a6238 : 0xb08a50); basket(w, -0.905, -0.012, C - 0.005, 0.04, 0xc8a860); hen(up(w, 0.03), -0.905, C - 0.005, PI, 0xb0683a);

  // au bord : la perche des marées, celui qui fait signe sans oser parler, sa voisine la main sur la bouche
  { const x = -0.44, z = -0.1; f.wall(0.016, 0.018, 0.34, 6, x, 0, z, 0xe9dcc0); for (let k = 0; k < 6; k++) f.wall(0.0185, 0.0185, 0.02, 6, x, 0.1 + k * 0.042, z, k % 2 ? P0.tapaBlack : 0xb8583a); f.cone(0.024, 0.04, 6, x, 0.34, z, P1.carved); }
  folk(K, f, 0.655, -0.075, -0.95, cloth(1, 3), { y: 0.112, L: [-0.07, 0.36, 0.03], R: [0.075, 0.35, 0.03], work: { s: 1, amp: 0.5, freq: 4, axis: [0, 0, 1] } }); folk(S, f, 0.782, 0.24, -1.45, cloth(1, 0), { y: 0.112, long: true, R: [0.008, 0.215, 0.035], L: [-0.045, 0.18, 0.02] });
  // devant, au sec : les enfants écopent à la noix et à la calebasse, le chien attend son maître, la grand-mère a apporté la soupe
  kid(K, f, -0.27, 0.935, PI - 0.3, cloth(1, 5), { step: 0.03, L: [-0.02, 0.12, 0.09], R: [0.03, 0.12, 0.09], work: { s: 1, amp: 0.45, freq: 3 } }); half(f, -0.24, 0.09, 0.87, 1.5); kid(S, f, 0.24, 0.94, PI + 0.5, cloth(1, 2), { L: [-0.045, 0.21, 0.02], R: [0.045, 0.21, 0.02] }); gourd(f, 0.24, 0.155, 0.94, 1.5, 0xb8803a);
  sitDog(f, -0.62, 0.9, 2.6, 0xb8865a); { const g = f.sub(0.76, 0.84, 0.35); g.shell('b', 0.17, 0.006, 0.13, 0, 0, 0.02, P1.mat); elder(S, g, 0, 0, 0, cloth(1, 4), { sit: true, y: 0.006, bun: true, L: [-0.03, 0.05, 0.065], R: [0.03, 0.05, 0.065] }); g.cup(0.045, 0.03, 0.035, 8, 0.0, 0.006, 0.1, P1.carved); g.add(new THREE.CircleGeometry(0.04, 8).rotateX(-PI / 2), 0, 0.037, 0.1, 0xc89a4a); basket(g, 0.11, 0.004, 0.03, 0.03, 0x8aa04a); }
  // la nuit : quatre torches sur le bord ; les cocotiers, les fougères, le sable foulé
  for (const [x, z] of [[-0.93, 0.62], [0.93, 0.42], [-0.86, -0.16], [0.9, -0.24]]) torch(f, x, 0, z); soil(f, [[0.05, 0.93, 0.2], [0.72, 0.84, 0.17], [-0.62, 0.89, 0.15], [0.86, 0.1, 0.13]], P0.sand, 1301); slabs(f, -0.98, -0.8, 0.5, 0.8, 2, 3, 0.004, [P1.coral, P1.coralD], 1302);
  cocotier(f, -0.88, -0.84, 0.95, 1303, { lean: 0.06, ry: 2.4 }); cocotier(f, 0.9, -0.82, 0.82, 1304, { lean: 0.05, ry: 0.7 }); for (const [x, z, s] of [[-0.93, -0.45, 0.08], [0.93, -0.5, 0.08], [0.3, -0.95, 0.07], [-0.4, -0.95, 0.07], [-0.92, 0.9, 0.06], [0.95, 0.66, 0.06]]) fern(f, x, z, s, Math.round(x * 40 + z * 9)); 

  // de loin : le bol et la pirogue animés sont déjà dessinés
  if (!K.far) return;
  const q = new Lean(K.far()); kerb(q, 0, C, M1, R0, R0 + 0.09, 0, 0.11, 0, 1, 10, P1.coralD); { const pos: number[] = []; for (let k = 0; k < 10; k++) { const [x, z] = brim(M1, R0, (k / 10) * PI * 2), [x2, z2] = brim(M1, R0, ((k + 1) / 10) * PI * 2); pos.push(0, 0, 0, x2, 0, z2, x, 0, z); } soup(q, pos, 0, WY, C, LAGOON); } q.shell('b', 0.28, WY, 0.14, -0.86, 0, C, LAGOON);
  pod(q, 0, 0, Z, 0.62, [[0.41, 0], [0.4, 0.09], [0.33, D]], P1.coralD, { segs: 3, cap: true }); posts(q, 0, D, Z, 0.62, 0.27, 0.26, { n: 1, t: 0.014, c: P1.carved }); palmRoof(q, 0, D + 0.25, Z, 0.56, 0.41, 0.42, { c: thatch, far: true });
  for (const a of [2.45, 1.95, 1.42, 0.9, -0.16, -0.78, -1.36, -1.9, -2.42]) { const x = Math.sin(a) * 0.43, z = C + 0.03 + Math.cos(a) * 0.32; q.shell('b', 0.062, 0.05, 0.042, x, WY, z, SKINS[0]); q.shell('b', 0.04, 0.042, 0.04, x, WY + 0.05, z, HOAR); } q.shell('b', 0.09, 0.09, 0.09, 0, 0, -0.02, P0.basaltL); dot(q, 0, 0.09, -0.02, SKINS[0], 0.13, HOAR); q.shell('b', 0.014, 0.4, 0.014, 0.085, 0.09, 0.03, P1.carved);
  for (const [x, z, c, y] of [[0.655, -0.075, cloth(1, 3), 0.11], [-0.27, 0.93, cloth(1, 5), 0], [0.24, 0.94, cloth(1, 2), 0], [0.76, 0.86, cloth(1, 4), 0]]) dot(q, x, y, z, c, 0.11); cocotier(q, -0.81, -0.81, 0.95, 1303, { far: true, lean: 0.02, ry: 2.4, crown: 0.14 }); cocotier(q, 0.81, -0.81, 0.82, 1304, { far: true, lean: 0.02, ry: 0.7, crown: 0.14 });
}

// ---------- L'Âge des Pirogues : le secret du conseil ----------

const BAMBOO = [0xd8c070, 0xc8b05e, 0xe0cc88];
/** Le point (u, w) du repère d'un figurant posé en (x, z) et tourné de `r` */
const spot = (x: number, z: number, r: number, u: number, w: number): [number, number] => [x + u * Math.cos(r) + w * Math.sin(r), z - u * Math.sin(r) + w * Math.cos(r)];
/** Un long bambou d'écoute, de `a` (dans le toit) à `b` (l'oreille) : ses nœuds, son cornet au bout. 40 triangles */
function reed(f: Lean, a: V3, b: V3, k: number, r = 0.008, horn = 0.019, eave?: V3) {
  if (eave) { limb(f, a, eave, r, r, BAMBOO[k % 3], 5); reed(f, eave, b, k, r, horn); return; }
  const c = BAMBOO[k % 3], P = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  limb(f, a, b, r, r * 0.92, c, 5); for (const t of [0.5, 0.78]) limb(f, P(t), P(t + 0.014), r * 1.35, r * 1.35, dark(c, 0.72), 5); if (horn) limb(f, P(0.95), P(1.012), r, horn, dark(c, 0.86), 6);
}

/**
 * Âge 2, le secret du conseil. Sous le grand toit, les anciens délibèrent à voix basse, la garde est à la porte. Tout autour, le
 * village entier écoute, chacun au bout de son bambou planté dans le toit. Un ancien l'a remarqué : il verse son kava dans l'un d'eux.
 */
function hedgehog(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), Z = -0.12, D = 0.12, d = up(f, D), E = 0.41, top = (q: number) => D + E + 0.52 * (1 - q / 0.5) + 0.025, thatch = [0xa88a56, 0x9a7e50, 0xb09464][v], RED = P2.lashRed, BLK = P2.lashBlack, drape = [P1.nightBlue, 0x7a3f22, 0x4a5a3a][v];
  // la terrasse ronde du pā, son bord de pierres et de pieux ; l'allée
  pod(f, 0, 0, Z, 0, [[0.6, 0], [0.585, 0.045], [0.45, 0.046]], 0x7a9a4e, { segs: 12 }); for (let k = 0; k < 26; k++) { const a = 0.28 + (k * (PI * 2 - 0.56)) / 25; f.shell('b', 0.06, 0.05 + H(k, 21) * 0.02, 0.035, Math.sin(a) * 0.6, 0, Z + Math.cos(a) * 0.6, k % 2 ? P0.basaltL : P0.basalt, false, 0, a); }
  slabs(f, -0.13, 0.13, 0.36, 0.97, 2, 5, 0.006, [P0.basaltL, 0x7a746a], 1401); for (let k = 0; k < 2; k++) f.shell('b', 0.24 - k * 0.03, 0.05 + k * 0.035, 0.06, 0, 0, 0.45 - k * 0.055, k ? P0.basalt : P0.basaltL);
  // la maison ronde : le socle de basalte, le plancher bordé de rouge, les poteaux gravés, le toit pointu ; la porte est grande ouverte
  pod(f, 0, 0, Z, 0, [[0.47, 0], [0.455, 0.095]], P0.basalt, { segs: 11 }); pod(f, 0, 0, Z, 0, [[0.47, 0.095], [0.465, D], [0.4, D]], RED, { segs: 11 }); f.add(new THREE.RingGeometry(0.27, 0.41, 18).rotateX(-PI / 2), 0, D + 0.001, Z, 0xc0a068); f.add(new THREE.CircleGeometry(0.27, 14).rotateX(-PI / 2), 0, D + 0.001, Z, 0xd0a45c, true);
  for (let k = 0; k < 11; k++) { const a = 0.34 + (k * (PI * 2 - 0.68)) / 10, x = Math.sin(a) * 0.375, z = Z + Math.cos(a) * 0.375; if (k === 0 || k === 10) { carvedPost(d, x, 0, z, 0.43, 0.021, { c: RED, face: true }); continue; } d.wall(0.013, 0.015, E + 0.02, 5, x, 0, z, P1.carved); d.wall(0.017, 0.017, 0.03, 5, x, 0.26, z, k % 2 ? RED : BLK); }
  palmRoof(d, 0, E, Z, 0.02, 0.5, 0.52, { c: thatch, rows: 4, segs: 8, ridge: false }); pod(d, 0, E + 0.012, Z, 0, [[0.02, 0.3], [0.47, -0.012]], 0xc08848, { segs: 6, glow: true }); d.wall(0.387, 0.387, 0.035, 14, 0, E - 0.022, Z, RED);
  { const y = D + E + 0.49, h = 0.18; f.wall(0.03, 0.045, 0.05, 6, 0, y - 0.03, Z, BLK); carvedPost(f, 0, y, Z, h, 0.019, { c: RED }); for (let k = 0; k < 6; k++) { const a = k * 1.05; f.tube([Math.sin(a) * 0.02, y + h + 0.05, Z + Math.cos(a) * 0.02], [Math.sin(a) * 0.05, y + h + 0.13, Z + Math.cos(a) * 0.05], 0.005, k % 2 ? 0xf0e8d8 : BLK, false, 3); } }
  // les stores de natte, baissés derrière : c'est un secret
  for (let k = 0; k < 7; k++) { const a = 1.15 + k * 0.665; f.sub(Math.sin(a) * 0.38, Z + Math.cos(a) * 0.38, a).shell('bt', 0.235, 0.17, 0.006, 0, D + 0.22, 0, k % 2 ? P1.mat : 0xbca468); }

  // dedans, le cercle des anciens, têtes rapprochées, une lampe au milieu ; l'un verse son kava dans un bambou
  { const r = 0.2; for (let k = 0; k < 7; k++) { const a = 0.55 + k * 0.87; if (k === 3) continue; elder(S, d, Math.sin(a) * r, Z + Math.cos(a) * r, a + PI, [drape, 0xe9dcc0, 0xb8583a][k % 3], { sit: true, y: 0.006, bun: k === 1 || k === 5, L: k % 2 ? [-0.02, 0.085, 0.05] : [-0.035, 0.05, 0.065], R: k === 4 ? [0.01, 0.13, 0.05] : [0.035, 0.06, 0.065] }); }
    d.cup(0.05, 0.035, 0.035, 8, 0, 0, Z, P1.carved); d.add(new THREE.CircleGeometry(0.045, 8).rotateX(-PI / 2), 0, 0.0355, Z, 0xc8b48a); cocoLamp(d, 0, 0.27, Z, 0.14);
    const g = elder(K, d, -0.19, Z - 0.1, 1.9, 0xe9dcc0, { L: [-0.045, 0.21, 0.03], R: [0.03, 0.1, 0.05] }); half(g, -0.045, 0.215, 0.035, 1.3); }

  // les bambous : du toit à l'oreille de chacun. `ear` : à droite (1) ou à gauche (-1)
  const listen = (i: number, a: number, r: number, turn: number, ear: number, c: number, o: { sit?: boolean; y?: number; kid?: boolean; long?: boolean; other?: V3; thick?: number; horn?: number; anim?: boolean; hat?: 'brim' } = {}) => {
    const x = Math.sin(a) * r, z = Z + 0.05 + Math.cos(a) * r, ry = a + turn, k = o.kid ? 0.74 : 1, t = (o.y ?? 0) + (o.sit ? 0.1 : 0.158) * k, [ex, ez] = spot(x, z, ry, ear * 0.034 * k, 0), hand: V3 = [ear * 0.055, (o.y ?? 0) / k + (o.sit ? 0.105 : 0.162), 0.012];
    const g = folk(o.anim ? K : S, f.sub(x, z, ry, k), 0, 0, 0, c, { sit: o.sit, y: (o.y ?? 0) / k, long: o.long, hat: o.hat, [ear > 0 ? 'R' : 'L']: hand, [ear > 0 ? 'L' : 'R']: o.other, work: o.anim ? { s: -ear as 1 | -1, amp: 0.4, freq: 2.6 } : undefined });
    const b = Math.atan2(ex, ez - Z), q = 0.17 + H(i, 9) * 0.06; const R = Math.hypot(ex, ez - Z), low = top(q) + ((t - top(q)) * (0.5 - q)) / (R - q) < D + E + 0.022; reed(f, [Math.sin(b) * q, top(q), Z + Math.cos(b) * q], [ex, t, ez], i, o.thick, o.horn, low ? [Math.sin(b) * 0.505, D + E + 0.03, Z + Math.cos(b) * 0.505] : undefined); return g;
  };
  const seatLog = (a: number, r: number, h = 0.055) => f.cup(0.042, 0.046, h, 7, Math.sin(a) * r, 0, Z + 0.05 + Math.cos(a) * r, 0x7a5e42);
  // à droite : le grand-père un peu sourd, son bambou est le plus gros ; les deux voisines ; le rieur ; l'enfant sur les épaules
  { seatLog(0.66, 0.9, 0.06); const g = listen(0, 0.66, 0.9, -1.2, -1, 0x7a3f22, { sit: true, y: 0.06, other: [0.045, 0.1, 0.06], thick: 0.017, horn: 0.052 }); g.shell('b', 0.038, 0.017, 0.038, 0, 0.171, 0, HOAR); g.shell('d', 0.03, 0.045, 0.013, 0, 0.1, 0.019, HOAR); g.tube([0.05, 0, 0.09], [0.045, 0.12, 0.06], 0.005, P1.carved, false, 4); }
  listen(1, 1.02, 0.88, 1.2, 1, 0xe0a04a, { sit: true, long: true, other: [-0.05, 0.085, 0.045] }); { const [x, z] = [Math.sin(1.13) * 0.97, Z + 0.05 + Math.cos(1.13) * 0.97]; folk(S, f, Math.min(0.94, x), z + 0.02, -2.2, 0xb8583a, { sit: true, long: true, L: [-0.012, 0.085, 0.04], R: [0.012, 0.085, 0.04] }); }
  listen(2, 1.45, 0.86, -1.3, -1, cloth(2, 3), { sit: true, other: [0.06, 0.15, 0.03], anim: true });
  { const a = 1.85, r = 0.84, x = Math.sin(a) * r, z = Z + 0.05 + Math.cos(a) * r; folk(S, f, x, z, a + 1.3, cloth(2, 1), { L: [-0.028, 0.165, 0.03], R: [0.028, 0.165, 0.03] }); listen(3, a, r, 1.3, 1, 0xe0a04a, { sit: true, kid: true, y: 0.185, other: [-0.03, 0.33, 0.05] }); }
  listen(17, 0.84, 0.72, 1.25, 1, cloth(2, 5), { sit: true, other: [-0.03, 0.05, 0.06] }); listen(18, -0.42, 0.98, -1.2, -1, cloth(2, 4), { sit: true, long: true, other: [0.02, 0.11, 0.045] }); listen(19, -0.93, 0.7, 1.2, 1, 0xb8583a, { other: [-0.012, 0.155, 0.035] });
  // et sur le toit, à plat ventre, celui qui se passe de bambou : l'oreille dans les palmes
  { const g = f.sub(0, Z, 0.24), P = (q: number, e: number, u = 0): V3 => [u, top(q) - 0.012 + e, q]; limb(g, P(0.25, 0.022), P(0.32, 0.022), 0.03, 0.026, P0.tapa, 5); for (const s of [-1, 1]) { limb(g, P(0.33, 0.02, s * 0.015), P(0.41, 0.015, s * 0.03), 0.013, 0.011, SKINS[1], 4); limb(g, P(0.25, 0.024, s * 0.025), P(0.2, 0.012, s * 0.07), 0.011, 0.009, SKINS[1], 4); } g.add(new THREE.BoxGeometry(0.034, 0.03, 0.036), ...P(0.215, 0.034), SKINS[1], false, 0, 0.8); g.add(new THREE.BoxGeometry(0.038, 0.036, 0.02), ...P(0.196, 0.044), 0x1e1a1a, false, 0, 0.8); }
  // derrière
  listen(4, 2.3, 0.9, -1.2, -1, cloth(2, 4), { sit: true, long: true }); listen(5, 2.68, 0.84, 1.3, 1, cloth(2, 0), {}); listen(7, -2.76, 0.86, 1.3, 1, cloth(2, 2), { sit: true, long: true }); listen(8, -2.36, 0.92, -1.2, -1, cloth(2, 3), {});
  // à gauche : la poule, qui a le sien ; celui qui reçoit le kava ; le petit avec un bambou par oreille ; le tambour qui répète tout
  { const a = -1.95, r = 0.84, x = Math.sin(a) * r, z = Z + 0.05 + Math.cos(a) * r; seatLog(a, r, 0.07); hen(up(f, 0.07), x, z, 0.35, 0xb0683a); reed(f, [Math.sin(a) * 0.2, top(0.2), Z + Math.cos(a) * 0.2], [x + 0.055, 0.125, z - 0.02], 9); }
  { const a = -1.55, r = 0.86, x = Math.sin(a) * r, z = Z + 0.05 + Math.cos(a) * r; reed(f, [Math.sin(a) * 0.2, top(0.2), Z + Math.cos(a) * 0.2], [x + 0.1, 0.27, z], 10); spout(f, [x + 0.09, 0.262, z], [x + 0.012, 0.18, z + 0.004], 0.01, 0.009, 4, 5); foam(f, x + 0.012, 0.176, z + 0.004, 0.04, 0xd8c8a0, 7); folk(K, f, x, z, 1.35, cloth(2, 1), { L: [-0.085, 0.17, 0.03], R: [0.085, 0.17, 0.03], work: { s: 1, amp: 0.4, freq: 5, axis: [0, 0, 1] } }); pool(f, x + 0.02, 0.006, z, 0.05, 8, 0xc8b890); }
  { const a = -1.14, r = 0.9, x = Math.sin(a) * r, z = Z + 0.05 + Math.cos(a) * r, g = f.sub(x, z, -0.3, 0.74); folk(S, g, 0, 0, 0, 0xe0a04a, { sit: true, L: [-0.055, 0.105, 0.012], R: [0.055, 0.105, 0.012] }); for (const s of [-1, 1]) { const [ex, ez] = spot(x, z, -0.3, s * 0.026, 0), b = a + s * 0.11; reed(f, [Math.sin(b) * 0.22, top(0.22), Z + Math.cos(b) * 0.22], [ex, 0.074, ez], 11 + s); } }
  { const a = -0.68, r = 0.92, g = listen(13, a, r, 1.1, 1, 0x7a3f22, { sit: true, anim: true, other: [-0.03, 0.09, 0.08] }); g.cup(0.036, 0.03, 0.06, 8, -0.02, 0, 0.1, P1.carvedD); g.cup(0.037, 0.037, 0.006, 8, -0.02, 0.058, 0.1, P0.tapa); }
  // la garde : l'un, la lance au poing, fait chut ; l'autre a caché un petit bambou derrière son dos
  { const g = folk(S, f, -0.21, 0.42, 0.1, RED, { y: 0.045, hat: 'helmet', hatColor: 0x3a2a22, L: [-0.06, 0.13, 0.04], R: [0.006, 0.19, 0.034] }); g.tube([-0.06, 0.045, 0.04], [-0.06, 0.37, 0.04], 0.006, P1.carved, false, 5); g.cone(0.014, 0.05, 4, -0.06, 0.37, 0.04, P0.basalt); }
  { const g = folk(S, f, 0.22, 0.42, -0.15, RED, { y: 0.045, hat: 'helmet', hatColor: 0x3a2a22, L: [-0.05, 0.13, 0.03], R: [0.055, 0.21, 0.0] }); g.tube([-0.055, 0.0, 0.03], [-0.03, 0.34, 0.03], 0.006, P1.carved, false, 5); reed(f, [0.2, top(0.36), Z + 0.28], [0.256, 0.215, 0.41], 14, 0.0065, 0.016); }

  // le haut poteau des ancêtres et ses bannières ; un garçon y est monté avec son bambou, un autre dans le cocotier
  { const x = -0.84, z = -0.72; f.wall(0.026, 0.038, 1.32, 7, x, 0, z, P1.carved); for (const y of [0.24, 0.5, 0.78, 1.06]) f.wall(0.036, 0.036, 0.03, 6, x, y, z, y === 0.5 ? BLK : RED); f.cone(0.036, 0.07, 6, x, 1.32, z, RED); f.tube([x - 0.12, 1.2, z + 0.03], [x + 0.13, 1.2, z + 0.03], 0.011, RED, false, 4); for (const s of [-1, 1]) { f.shell('b', 0.075, 0.27, 0.006, x + s * 0.085, 0.92, z + 0.035, s < 0 ? TEAM_A : P0.tapa); f.shell('b', 0.077, 0.022, 0.008, x + s * 0.085, 1.0, z + 0.035, s < 0 ? P0.tapa : BLK); }
    kid(S, f, x + 0.045, z + 0.035, 0.9, 0xe0a04a, { y: 0.62, sit: true, L: [-0.05, 0.7, -0.02], R: [0.05, 0.93, 0.01] }); reed(f, [-0.13, top(0.18), Z - 0.13], [x + 0.075, 0.7, z + 0.01], 15); }
  cocotier(f, 0.86, -0.8, 0.92, 1402, { lean: 0.07, ry: 0.7 }); { const x = 0.872, z = -0.768; kid(S, f, x, z, -0.9, cloth(2, 2), { y: 0.55, sit: true, L: [-0.05, 0.86, 0.01], R: [0.02, 0.78, -0.03] }); reed(f, [0.14, top(0.18), Z - 0.12], [x - 0.03, 0.63, z - 0.005], 16); }
  // la réserve de bambous et celui qui en taille d'autres ; les torches, les lampes par terre, la terre foulée, les fougères
  { const g = f.sub(0.46, 0.88, 0.5); for (let k = 0; k < 6; k++) g.tube([-0.17, 0.01 + (k > 3 ? 0.017 : 0), -0.03 + (k % 4) * 0.019 + (k > 3 ? 0.009 : 0)], [0.17, 0.01 + (k > 3 ? 0.017 : 0), -0.03 + (k % 4) * 0.019 + (k > 3 ? 0.009 : 0)], 0.0085, BAMBOO[k % 3], false, 5); }
  for (const [x, z] of [[-0.35, 0.62], [0.35, 0.62], [-0.93, 0.2], [0.94, 0.02]]) torch(f, x, 0, z); for (const [a, r] of [[0.84, 0.76], [2.5, 0.74], [-2.55, 0.74], [-0.9, 0.78]]) cocoLamp(f, Math.sin(a) * r, 0.045, Z + 0.05 + Math.cos(a) * r);
  soil(f, [[0.62, 0.56, 0.19], [-0.62, 0.5, 0.2], [0.8, 0.0, 0.16], [-0.8, -0.05, 0.16], [0.02, 0.9, 0.17], [0.3, -0.88, 0.16]], P2.earth, 1403); for (const [x, z, s] of [[-0.92, 0.9, 0.08], [0.94, 0.9, 0.07], [-0.5, -0.93, 0.08], [0.55, -0.94, 0.08], [-0.94, -0.35, 0.07]]) fern(f, x, z, s, Math.round(x * 40 + z * 9));

  if (!K.far) return;
  const q = new Lean(K.far()); q.cup(0.59, 0.6, 0.045, 10, 0, 0, Z, 0x7a9a4e); q.cup(0.46, 0.47, D, 10, 0, 0, Z, RED); q.add(new THREE.CircleGeometry(0.41, 9).rotateX(-PI / 2), 0, D + 0.003, Z, 0xc0a068); for (let k = 0; k < 7; k++) { const a = 0.4 + (k * (PI * 2 - 0.8)) / 6; q.wall(0.018, 0.018, 0.42, 3, Math.sin(a) * 0.375, D, Z + Math.cos(a) * 0.375, RED); } palmRoof(q, 0, D + E, Z, 0.02, 0.52, 0.52, { c: thatch, far: true }); q.wall(0.024, 0.024, 0.28, 4, 0, D + E + 0.46, Z, RED); q.cone(0.1, 0.1, 5, 0, D + 0.005, Z, HOAR);
  for (const [a, r, y, c] of [[0.66, 0.9, 0.17, 0x7a3f22], [1.02, 0.88, 0.1, 0xe0a04a], [1.45, 0.86, 0.1, cloth(2, 3)], [1.85, 0.84, 0.28, cloth(2, 1)], [2.3, 0.9, 0.1, cloth(2, 4)], [2.68, 0.84, 0.16, cloth(2, 0)], [-2.76, 0.86, 0.1, cloth(2, 2)], [-2.36, 0.92, 0.16, cloth(2, 3)], [-1.55, 0.86, 0.2, cloth(2, 1)], [-1.14, 0.9, 0.08, 0xe0a04a], [-0.68, 0.92, 0.1, 0x7a3f22], [0.84, 0.72, 0.1, cloth(2, 5)], [-0.42, 0.98, 0.1, cloth(2, 4)], [-0.93, 0.7, 0.16, 0xb8583a]]) { const x = Math.sin(a) * r, z = Z + 0.05 + Math.cos(a) * r; dot(q, x, 0, z, c, y + 0.0); limb(q, [Math.sin(a) * 0.2, top(0.2), Z + Math.cos(a) * 0.2], [x, y, z], 0.013, 0.013, BAMBOO[0], 3); }
  for (const s of [-1, 1]) dot(q, s * 0.21, 0.045, 0.42, RED, 0.14); q.wall(0.03, 0.036, 1.36, 4, -0.84, 0, -0.72, P1.carved); for (const s of [-1, 1]) q.shell('b', 0.075, 0.27, 0.01, -0.84 + s * 0.085, 0.92, -0.69, s < 0 ? TEAM_A : P0.tapa); cocotier(q, 0.81, -0.81, 0.92, 1402, { far: true, lean: 0.02, ry: 0.7, crown: 0.14 });
}

// ---------- Le Temps des Lagons : la table ronde ----------

const TABLE = [0.605, 0.715], TY = 0.088, TC = 0.13;
/** Le point de la table à l'angle `a` (0 devant) et au rayon `r` */
const around = (a: number, r: number): [number, number] => [Math.sin(a) * r, TC + Math.cos(a) * r];

/**
 * Âge 4, la table ronde. On l'a voulue assez grande pour que tout le monde y ait sa place, sans premier ni dernier. Elle n'est pas
 * entrée : elle sort de la salle par les deux côtés et fait le tour de la pelouse. Le sel fait le tour à bicyclette.
 */
function roundTable(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), Z = -0.52, M4 = 0.62, R4 = 0.36, wood = [P4.glulam, 0xb88a5c, 0xd0a878][v], shellC = [P4.concrete, 0xf2ead8, 0xe4e6e8][v], cushion = [P1.nightBlue, 0x8a4a3a, 0x4a6a4a][v];
  // la pelouse, son allée de dalles, le tour de la table en gravier clair
  f.add(new THREE.CircleGeometry(0.93, 30).rotateX(-PI / 2), 0, 0.003, TC - 0.1, 0x7ea04c); f.add(new THREE.RingGeometry(0.55, 0.84, 34).rotateX(-PI / 2), 0, 0.006, TC, 0xd2c6a8); slabs(f, -0.09, 0.09, -0.14, 0.5, 1, 5, 0.007, [P4.concrete, P4.concreteD], 1501);
  // la salle : le socle, les vitres entre leurs montants, les panneaux de tapa, la grande coque blanche, sa lanterne, ses côtes de bois
  pod(f, 0, 0, Z, M4, [[R4 + 0.05, 0], [R4 + 0.045, 0.04]], P4.concreteD, { segs: 6, cap: true }); pod(f, 0, 0.04, Z, M4, [[R4 - 0.03, 0], [R4 - 0.03, 0.31]], 0xe8b878, { segs: 5, glow: true });
  const N = 26, HOLE = [5, 6, 19, 20]; for (let k = 0; k < N; k++) { const [x, z, h] = round(M4, R4, (k + 0.5) / N), w = f.sub(x, z + Z, h), wd = (2 * M4 + 2 * PI * R4) / N; if (HOLE.includes(k)) { w.plate(wd, 0.05, 0.012, 0, 0.3, 0, wood); continue; } if (k === 0 || k === N - 1) { w.plate(wd - 0.012, 0.21, 0.01, 0, 0.04, 0, 0x9fbccc, true); w.shell('b', 0.008, 0.07, 0.012, k ? 0.035 : -0.035, 0.12, 0.01, P4.steel); w.plate(wd, 0.095, 0.012, 0, 0.255, 0, wood); continue; } const tapa = k % 5 === 3; w.plate(wd - 0.012, 0.31, 0.008, 0, 0.04, 0, tapa ? P0.tapa : [0x9fbccc, 0x8fb0c4][k % 2], !tapa); if (tapa) for (let i = 0; i < 4; i++) { const y = 0.062 + i * 0.075; facet(w, [[-0.036, y, 0.0055], [0.036, y, 0.0055], [0, y + 0.06, 0.0055]], i % 2 ? P0.tapaBlack : P0.tapaBrown); } }
  for (let k = 0; k < N; k += 1) { const [x, z] = round(M4, R4 + 0.004, k / N); if ([6, 20].includes(k)) continue; f.wall(0.009, 0.011, 0.31, 4, x, 0.04, z + Z, wood); }
  hullRoof(f, 0, 0.345, Z, M4, 0.44, 0.3, { c: shellC, segs: 6 }); for (let k = 0; k < 12; k++) { const [x0, z0] = round(M4, 0.448, (k + 0.5) / 12), [x1, z1] = round(M4, 0.3, (k + 0.5) / 12), [x2, z2] = round(M4, 0.13, (k + 0.5) / 12); f.tube([x0, 0.35, z0 + Z], [x1, 0.56, z1 + Z], 0.008, wood, false, 3); f.tube([x1, 0.56, z1 + Z], [x2, 0.632, z2 + Z], 0.008, wood, false, 3); }
  pod(f, 0, 0.625, Z, 0.3, [[0.1, 0], [0.095, 0.05]], 0xffe0a0, { segs: 4, glow: true }); hullRoof(f, 0, 0.67, Z, 0.3, 0.13, 0.05, { c: wood, segs: 4 });
  // l'auvent de l'entrée, les trois mâts, le nom de la maison en frise
  f.shell('', 0.32, 0.014, 0.14, 0, 0.262, Z + R4 + 0.06, wood); for (const s of [-1, 1]) carvedPost(f, s * 0.14, 0.0, Z + R4 + 0.115, 0.262, 0.014, { top: false }); tapaBand(f, 0, 0.262, Z + R4 + 0.132, 0.31, 0.03);

  // la table : un seul anneau de bois, son chemin de tapa, ses pieds, ce que chacun a devant soi
  f.add(sector(TABLE[0], TABLE[1], TY - 0.02, TY, 0, PI * 2, 40, 'toi'), 0, 0, TC, wood); f.add(sector(0.639, 0.681, 0, 0.0015, 0, PI * 2, 40, 't'), 0, TY, TC, P0.tapa); { const A: number[] = []; for (let k = 0; k < 40; k++) { const a = (k * PI * 2) / 40, P = (d: number, r: number) => { const [x, z] = around(a + d, r); return [x, TY + 0.003, z]; }; if (k % 2) A.push(...P(-0.06, 0.643), ...P(0, 0.677), ...P(0.06, 0.643)); else A.push(...P(0.06, 0.677), ...P(0, 0.643), ...P(-0.06, 0.677)); } soup(f, A, 0, 0, 0, P0.tapaBrown); }
  for (let k = 0; k < 13; k++) { const a = -1.86 + k * 0.31, [x, z] = around(a, 0.66); f.sub(x, z, a).shell('tb', 0.014, TY - 0.02, 0.07, 0, 0, 0, P4.glulamD); }
  const seat = (i: number, c: number, o: FolkO & { old?: boolean; bun?: boolean } = {}): Lean => { const a = i * 0.222, [x, z] = around(a, 0.785), g = f.sub(x, z, a + PI); g.box(0.07, 0.012, 0.06, 0, 0.034, -0.008, cushion); g.shell('b', 0.07, 0.085, 0.008, 0, 0.034, -0.042, wood); g.shell('tb', 0.014, 0.034, 0.014, 0, 0, -0.008, P4.steel); const sit = { sit: true, y: 0.046, L: [-0.03, 0.1, 0.065] as V3, R: [0.03, 0.1, 0.065] as V3, ...o }; if (o.old) elder(o.work ? K : S, g, 0, 0, 0, c, sit); else folk(o.work ? K : S, g, 0, 0, 0, c, sit);
    g.plate(0.036, 0.022, 0.006, -0.03, TY, 0.105, P4.concrete); g.shell('b', 0.012, 0.02, 0.012, 0.045, TY, 0.09, 0xb8d0da); return g; };
  const paper = (g: Lean, x: number, z: number, r = 0) => g.shell('b', 0.034, 0.003, 0.046, x, TY + 0.001, z, 0xfaf6ea, false, 0, r);
  // à gauche, ceux qu'on voit de face : les jumelles, le porte-voix, les cartes, le dormeur
  { const g = seat(-7.6, cloth(4, 0), { old: true }); paper(g, 0, 0.08, 0.2); }
  { const g = seat(-6.6, 0x3a5a7a, { L: [-0.016, 0.164, 0.045], R: [0.016, 0.164, 0.045] }); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.0115, 0.0085, 0.042, 6).rotateX(PI / 2), s * 0.0125, 0.166, 0.046, 0x26262c); }
  { const g = seat(-5.6, 0xd8a03a, { old: true, L: [-0.02, 0.15, 0.055], R: [0.02, 0.15, 0.055] }); g.add(new THREE.CylinderGeometry(0.036, 0.01, 0.075, 8, 1, true).rotateX(PI / 2 - 0.25), 0, 0.166, 0.078, 0xf2f0ea); g.add(new THREE.CylinderGeometry(0.034, 0.009, 0.074, 8, 1, true).rotateX(PI / 2 - 0.25).scale(-1, 1, 1), 0, 0.166, 0.078, 0xc8543a); }
  { const g = seat(-4.6, 0xb8583a, { R: [0.02, 0.13, 0.06] }); for (let k = 0; k < 4; k++) g.shell('b', 0.016, 0.026, 0.002, 0.006 + k * 0.009, 0.125, 0.068 + k * 0.001, 0xfaf6ea, false, 0.3 - k * 0.2); } { const g = seat(-3.6, cloth(4, 3), { L: [-0.02, 0.13, 0.06] }); for (let k = 0; k < 4; k++) g.shell('b', 0.016, 0.026, 0.002, -0.03 + k * 0.009, 0.125, 0.068 + k * 0.001, 0xfaf6ea, false, 0.3 - k * 0.2); paper(g, 0.06, 0.09, 1.2); }
  { const [x, z] = around(-2.6 * 0.222, 0.785), g = f.sub(x, z, -2.6 * 0.222 + PI); g.box(0.07, 0.012, 0.06, 0, 0.034, -0.008, cushion); g.shell('tb', 0.014, 0.034, 0.014, 0, 0, -0.008, P4.steel); g.shell('b', 0.06, 0.03, 0.07, 0, 0.046, 0.0, 0x3c3c48); g.shell('b', 0.056, 0.035, 0.085, 0, 0.076, 0.028, 0x6a8a5a, false); g.shell('b', 0.034, 0.03, 0.034, 0.004, TY + 0.006, 0.092, SKINS[0], false, 0, 0.4); g.shell('b', 0.038, 0.016, 0.038, 0.004, TY + 0.032, 0.09, HOAR, false, 0, 0.4); for (const s of [-1, 1]) limb(g, [s * 0.03, 0.105, 0.04], [s * -0.012 + 0.0, TY + 0.012, 0.118], 0.012, 0.01, 0x6a8a5a, 4); }
  // devant : le parasol, le journal, la dame au tricot, le gamin qui fait ses devoirs
  { const g = seat(-1.6, 0xe8d8b0, { hat: 'brim' }); paper(g, 0, 0.085); } { const g = seat(-0.6, 0xc8543a, { bun: true, old: true }); parasol(g, 0.075, -0.02, 0.33, 0.13, 0xf0b83a, 0xfaf6ea, 8); } { const g = seat(0.4, cloth(4, 1), { long: true, work: { s: 1, amp: 0.3, freq: 4 } }); g.shell('b', 0.05, 0.05, 0.012, 0, 0.055, 0.075, 0x8a5a9a); for (const s of [-1, 1]) g.tube([s * 0.03, 0.105, 0.07], [s * -0.02, 0.13, 0.085], 0.003, P4.steel, false, 3); }
  { const g = seat(1.4, 0x3a5a7a, { L: [-0.055, 0.14, 0.05], R: [0.055, 0.14, 0.05] }); for (const s of [-1, 1]) g.shell('b', 0.055, 0.075, 0.003, s * 0.028, 0.11, 0.058 + 0.004, 0xf0ece0, false, 0, s * 0.3); }
  { const [x, z] = around(2.4 * 0.222, 0.785), g = f.sub(x, z, 2.4 * 0.222 + PI, 0.8); g.box(0.075, 0.05, 0.07, 0, 0, -0.008, wood); folk(S, g, 0, 0, 0, 0xf0b83a, { sit: true, y: 0.05, L: [-0.03, 0.115, 0.07], R: [0.025, 0.12, 0.075] }); g.shell('b', 0.055, 0.004, 0.06, 0, TY / 0.8, 0.1, 0xfaf6ea); g.tube([0.025, 0.12, 0.08], [0.035, 0.155, 0.07], 0.004, 0xc8543a, false, 3); g.shell('b', 0.06, 0.07, 0.035, 0.09, 0, -0.02, 0xc8543a); }
  // à droite : la glace qu'on se passe, le téléphone, la main levée depuis ce matin, le voisin qui la lui tient
  seat(3.4, cloth(4, 5), { old: true, work: { s: 1, amp: 0.3, freq: 2 } }); { const g = seat(4.4, 0xb8583a, { R: [0.034, 0.17, 0.012], long: true }); g.shell('b', 0.01, 0.036, 0.016, 0.034, 0.158, 0.01, 0x26262c); }
  seat(5.4, 0x6a8a5a, { R: [0.035, 0.27, 0.02] }); { const g = seat(6.4, 0xd8a03a, { L: [-0.105, 0.19, 0.0], old: true }); paper(g, 0.0, 0.085, 0.3); } seat(7.5, cloth(4, 2), {});
  // en dedans, trois places qui restaient, dos à la pelouse
  for (const [a, c] of [[-0.75, 0x3a5a7a], [0.62, 0xe8d8b0], [1.42, 0xb8583a]] as [number, number][]) { const [x, z] = around(a, 0.535), g = f.sub(x, z, a); g.cup(0.032, 0.026, 0.045, 7, 0, 0, 0, wood); folk(S, g, 0, 0, 0, c, { sit: true, y: 0.046, L: [-0.03, 0.1, 0.06], R: [0.03, 0.1, 0.06] }); g.shell('b', 0.012, 0.02, 0.012, 0.03, TY, 0.09, 0xb8d0da); }

  // sur la table : le sel fait le tour à bicyclette
  { const pv = f.w(0, TY, TC), t = f.on(K.turn(pv, [0, 1, 0], -0.32), pv), [x, z] = around(0.1, 0.66), g = up(t, TY + 0.004).sub(x, z, 0.1); bike(g, 0, 0, PI, 0xc8302a); folk(S, g, 0.012, 0, -PI / 2, 0xf4f2ee, { sit: true, y: 0.088, hat: 'cap', hatColor: 0x26262c, L: [-0.03, 0.13, 0.06], R: [0.045, 0.24, 0.02] }); g.cup(0.044, 0.044, 0.006, 8, 0.012 - 0.02, 0.243, 0.045, P4.steel); g.wall(0.011, 0.014, 0.034, 6, -0.012, 0.249, 0.045, 0xfaf6ea); g.cup(0.012, 0.012, 0.009, 6, -0.012, 0.283, 0.045, P4.steel); }
  // au milieu, le bol à kava, hors de portée de tout le monde : les porteurs courent ; l'arroseur, qui ne connaît pas l'ordre du jour
  { const g = f.sub(0.0, TC + 0.06); g.cup(0.13, 0.145, 0.03, 12, 0, 0, 0, P4.concrete); g.cup(0.1, 0.055, 0.055, 10, 0, 0.045, 0, P1.carved); for (let k = 0; k < 4; k++) g.tube([Math.sin(k * 1.57 + 0.7) * 0.06, 0.028, Math.cos(k * 1.57 + 0.7) * 0.06], [Math.sin(k * 1.57 + 0.7) * 0.05, 0.06, Math.cos(k * 1.57 + 0.7) * 0.05], 0.009, P1.carvedD, false, 4); g.add(new THREE.CircleGeometry(0.092, 10).rotateX(-PI / 2), 0, 0.099, 0, 0xc8b48a); }
  for (const [x, z, r, c] of [[-0.24, TC + 0.2, -1.0, 0xf4f2ee], [0.25, TC + 0.05, 1.5, 0xf4f2ee]] as [number, number, number, number][]) { const g = folk(S, f, x, z, r, c, { step: 0.05, L: [-0.02, 0.13, 0.075], R: [0.02, 0.13, 0.075] }); half(g, 0, 0.125, 0.085, 1.3); }
  { const x = -0.3, z = TC - 0.12, o: V3 = [x, 0.05, z]; f.cup(0.02, 0.03, 0.04, 6, x, 0, z, 0x3a6a4a); for (let k = 0; k < 4; k++) { const a = -2.2 + k * 0.62; spout(f, o, [x + Math.sin(a) * 0.2, 0.01, z + Math.cos(a) * 0.2], 0.13, 0.006, 4, 3); } spout(f, o, [x - 0.36, 0.17, z + 0.02], 0.1, 0.007, 5, 3); }
  // celui qui arrive en retard passe dessous : il n'en dépasse que les jambes
  { const h = f.sub(...around(0.98, 0.775), 0.98 + PI); for (const s of [-1, 1]) { h.shell('', 0.022, 0.022, 0.1, s * 0.017, 0.006, -0.03, 0x3c3c48); h.shell('', 0.024, 0.034, 0.02, s * 0.017, 0.004, -0.09, 0x26262c); } h.shell('b', 0.056, 0.036, 0.05, 0, 0.012, 0.03, 0x3a5a7a); h.shell('b', 0.09, 0.055, 0.03, 0.09, 0, -0.06, 0x7a4a2e); }
  // les abords : les vélos des autres, les lampadaires, les massifs, les cocotiers, les drapeaux
  colors(f, -0.92, 0.0, 0.72, 4); colors(f, 0.92, -0.02, 0.72, 4); for (const [x, z, r] of [[-0.86, 0.84, 2.4]]) lamp4(f, x, z, r); for (const [x, c] of [[-0.93, 0x3a5a7a], [-0.86, 0xd8a03a]]) bike(f, x, -0.42, PI / 2 + 0.2, c);
  cocotier(f, -0.86, -0.84, 0.9, 1503, { lean: 0.03, ry: 2.4, crown: 0.2 }); cocotier(f, 0.86, -0.84, 0.78, 1504, { lean: 0.03, ry: 0.7, crown: 0.19 }); for (const [x, z, s] of [[-0.93, 0.6, 0.08], [0.8, 0.86, 0.08], [0.94, -0.42, 0.08]]) fern(f, x, z, s, Math.round(x * 40 + z * 9), 0x5a8a44);

  // de loin : la bicyclette animée est déjà dessinée
  if (!K.far) return;
  const q = new Lean(K.far()); q.add(new THREE.CircleGeometry(0.9, 12).rotateX(-PI / 2), 0, 0.003, TC - 0.07, 0x7ea04c); q.add(sector(TABLE[0] - 0.01, TABLE[1] + 0.01, 0, TY, 0, PI * 2, 18, 'to'), 0, 0, TC, wood); q.add(new THREE.RingGeometry(0.635, 0.685, 18).rotateX(-PI / 2), 0, TY + 0.003, TC, P0.tapa);
  pod(q, 0, 0, Z, M4, [[R4 + 0.05, 0], [R4 + 0.045, 0.04], [R4, 0.04]], P4.concreteD, { segs: 3 }); pod(q, 0, 0.04, Z, M4, [[R4, 0], [R4, 0.31]], 0x9fbccc, { segs: 3, glow: true }); hullRoof(q, 0, 0.335, Z, M4, 0.45, 0.31, { c: shellC, far: true }); pod(q, 0, 0.6, Z, 0.3, [[0.1, 0], [0.12, 0.07], [0, 0.12]], wood, { segs: 2 }); q.shell('b', 0.32, 0.03, 0.14, 0, 0.255, Z + R4 + 0.06, wood);
  [cloth(4, 0), 0x3a5a7a, 0xd8a03a, 0xb8583a, cloth(4, 3), 0x6a8a5a, 0xe8d8b0, 0xc8543a, cloth(4, 1), 0x3a5a7a, 0xf0b83a, cloth(4, 5), 0xb8583a, 0x6a8a5a, 0xd8a03a, cloth(4, 2)].forEach((c, k) => { const [x, z] = around((k - 7.5) * 0.222, 0.785); dot(q, x, 0, z, c, 0.12, k % 3 ? undefined : HOAR); }); q.cone(0.13, 0.05, 6, -0.17, 0.3, 0.87, 0xf0b83a);
  q.cup(0.11, 0.09, 0.1, 7, 0, 0, TC + 0.06, P1.carved); for (const s of [-1, 1]) { q.shell('b', 0.2, 0.13, 0.01, s < 0 ? -0.82 : 0.91, 0.56, s < 0 ? 0 : -0.02, TEAM_A); q.wall(0.012, 0.014, 0.7, 3, s < 0 ? -0.92 : 0.82, 0, s < 0 ? 0 : -0.02, P4.steel); } cocotier(q, -0.81, -0.81, 0.9, 1503, { far: true, lean: 0.02, ry: 2.4, crown: 0.14 }); cocotier(q, 0.81, -0.81, 0.78, 1504, { far: true, lean: 0.02, ry: 0.7, crown: 0.14 });
}

// ---------- L'Âge des Étoiles : le conseil tourne en rond ----------

/** Un conseiller assis dans la pirogue : le buste, l'écharpe, la tête blanche ou noire, les bras, sa pagaie de `L` à `T`. 60 triangles */
function rower(f: Lean, a: number, r: number, way: number, k: number, c: number, o: { L?: V3; R?: V3; T?: V3 | null; bun?: boolean } = {}): Lean {
  const g = f.sub(Math.sin(a) * r, Math.cos(a) * r, a + (way * PI) / 2), sk = SKINS[k % 3], hair = k % 3 === 2 ? 0x1e1a1a : HOAR, s = -way, L = o.L ?? [s * 0.01, 0.1, 0.055], R = o.R ?? [s * 0.075, 0.055, 0.045];
  g.shell('b', 0.056, 0.082, 0.036, 0, 0, 0, c); facet(g, [[-0.028, 0.08, 0.019], [-0.028, 0.052, 0.019], [0.028, 0.004, 0.019], [0.028, 0.032, 0.019]], c === P0.tapa ? P0.tapaBrown : P0.tapa); g.shell('b', 0.034, 0.037, 0.034, 0, 0.082, 0, sk); g.shell('b', 0.038, 0.015, 0.038, 0, 0.113, -0.002, hair); if (o.bun) g.shell('b', 0.02, 0.018, 0.02, 0, 0.126, -0.01, hair); else if (hair === HOAR) g.shell('b', 0.03, 0.036, 0.012, 0, 0.062, 0.02, hair);
  limb(g, [-0.031, 0.068, 0], s > 0 ? L : R, 0.011, 0.008, sk, 4); limb(g, [0.031, 0.068, 0], s > 0 ? R : L, 0.011, 0.008, sk, 4);
  if (o.T !== null) { const T = o.T ?? [s * 0.14, -0.05, 0.03]; g.tube([L[0], L[1] + 0.02, L[2]], T, 0.0045, P1.carved, false, 3); facet(g, [[T[0] - s * 0.004, T[1] + 0.012, T[2] - 0.02], [T[0] - s * 0.004, T[1] + 0.012, T[2] + 0.02], [T[0] + s * 0.024, T[1] - 0.055, T[2] + 0.014], [T[0] + s * 0.024, T[1] - 0.055, T[2] - 0.014]], P5.shell, true); }
  return g;
}

/**
 * Âge 5, le conseil tourne en rond. Tous dans la même pirogue : une pirogue ronde de nacre, sans avant ni arrière, en l'air autour
 * de la maison du conseil comme l'anneau d'une planète. Chacun pagaie de son côté, elle tourne sur elle-même. Les petits en ont
 * fait un manège. En bas, les valises de la visite à l'île voisine attendent depuis trois ans.
 */
function ringCanoe(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), HY = 0.6, neon = [P5.neon, 0xb8a0ff, 0x8a94ff][v], shellC = [P5.shell, 0xf0e8e4, 0xeceef4][v];
  // la pelouse, le rond d'ombre où l'herbe a jauni, l'allée ; le socle de corail, les marches, la maison-lentille de nacre
  f.add(new THREE.CircleGeometry(0.97, 30).rotateX(-PI / 2), 0, 0.003, 0, 0x7a9a50); f.add(new THREE.RingGeometry(0.6, 0.8, 32).rotateX(-PI / 2), 0, 0.006, 0, 0xa8a860); slabs(f, -0.11, 0.11, 0.52, 1.0, 2, 5, 0.008, [P5.shell, P5.shellD], 1701);
  pod(f, 0, 0, 0, 0, [[0.52, 0], [0.5, 0.05], [0.46, 0.05], [0.44, 0.1], [0.3, 0.1]], P1.coral, { segs: 9 }); for (let k = 0; k < 3; k++) f.shell('b', 0.26 - k * 0.02, 0.1 - k * 0.033, 0.05, 0, 0, 0.45 + k * 0.048, k % 2 ? P5.shellD : P5.shell);
  nacreShell(f, 0, 0.1, 0, 0, 0.41, 0.36, { c: shellC, segs: 9 }); f.wall(0.418, 0.418, 0.01, 22, 0, 0.215, 0, neon, 'neon');
  { const g = up(f.sub(0, 0.385), 0.1); g.shell('b', 0.2, 0.2, 0.06, 0, 0, -0.01, P5.shell); g.plate(0.14, 0.17, 0.066, 0, 0, -0.01, 0xffdca0, true); for (const s of [-1, 1]) carvedPost(g, s * 0.088, 0, 0.035, 0.2, 0.013, { c: P1.carved, top: false }); tapaBand(g, 0, 0.176, 0.024, 0.2, 0.026); elder(S, g, 0.01, 0.035, 0.1, P0.tapa, { L: [-0.02, 0.17, 0.03], R: [0.05, 0.12, 0.04] }); }
  // au sommet, celui qui bat la mesure, que personne ne suit ; l'anneau d'étoiles au-dessus de lui
  { const g = up(f, 0.455); g.cup(0.1, 0.12, 0.02, 10, 0, 0, 0, P5.shellD); folk(K, g, -0.01, -0.03, 0.5, 0xe0a04a, { y: 0.02, L: [-0.05, 0.2, 0.06], R: [0.04, 0.14, 0.08], hat: 'brim', work: { s: 1, amp: 0.7, freq: 7 } }); g.cup(0.036, 0.028, 0.08, 8, 0.03, 0.02, 0.045, P1.carved); g.cup(0.037, 0.037, 0.005, 8, 0.03, 0.1, 0.045, P0.tapa); }

  // la pirogue ronde : la coque, le plancher, le plat-bord, la frise, l'anneau de lumière qui la porte
  const pv = f.w(0, HY, 0), T = f.on(K.turn(pv, [0, 1, 0], 0.22), pv), t = up(T, HY);
  pod(t, 0, 0, 0, 0, [[0.69, -0.03], [0.765, 0.015], [0.8, 0.105], [0.782, 0.105], [0.755, 0.04]], shellC, { segs: 10 }); pod(t, 0, 0, 0, 0, [[0.625, 0.04], [0.598, 0.105], [0.58, 0.105], [0.69, -0.03]], P5.shellD, { segs: 10 }); pod(t, 0, 0, 0, 0, [[0.755, 0.04], [0.625, 0.04]], P1.carved, { segs: 10 }); pod(t, 0, 0, 0, 0, [[0.7955, 0.093], [0.8015, 0.107]], neon, { segs: 10, glow: 'neon' });
  { const A: number[] = []; for (let k = 0; k < 40; k++) { const a = (k * PI * 2) / 40, P = (d: number, y: number): V3 => { const r = (0.769 + (y - 0.015) * 0.39) / Math.cos(((((a + d) % (PI / 10)) + PI / 10) % (PI / 10)) - PI / 20) * Math.cos(PI / 20) + 0.003; return [Math.sin(a + d) * r, y, Math.cos(a + d) * r]; }; A.push(...P(-0.07, 0.045), ...P(0.07, 0.045), ...P(0, 0.088)); } soup(t, A, 0, 0, 0, P1.nightBlue); }
  for (let k = 0; k < 10; k++) { const a = ((k + 0.5) * PI) / 5, g = t.sub(Math.sin(a) * 0.69, Math.cos(a) * 0.69, a); g.shell('', 0.03, 0.014, 0.2, 0, 0.1, 0, P5.weave); }
  // chacun pagaie de son côté ; l'un tient la carte à l'envers, l'un dort, l'une regarde l'île à la longue-vue
  const M = up(t, 0.045), C = [P1.nightBlue, 0xb8583a, P0.tapa, 0xe0a04a, 0x6a8a5a]; for (let k = 0; k < 10; k++) { const a = (k * PI) / 5, way = k % 2 ? 1 : -1;
    if (k === 3) { const g = rower(M, a, 0.69, way, k, C[k % 5], { L: [-0.045, 0.1, 0.05], R: [0.045, 0.1, 0.05], T: null }); facet(g, [[-0.055, 0.075, 0.056], [0.055, 0.075, 0.056], [0.05, 0.15, 0.064], [-0.05, 0.15, 0.064]], 0xf4e8c8, true); facet(g, [[-0.02, 0.1, 0.0605], [0.025, 0.095, 0.0605], [0, 0.135, 0.0655]], 0x6a9a5a, true); continue; }
    if (k === 6) { const g = rower(M, a, 0.69, way, k, C[k % 5], { L: [-0.012, 0.105, 0.05], R: [0.012, 0.1, 0.07], T: null, bun: true }); limb(g, [0, 0.102, 0.02], [0, 0.112, 0.12], 0.008, 0.014, 0xc8963a, 5); continue; }
    rower(M, a, 0.69, way, k, C[k % 5], { bun: k % 4 === 0 }); }
  for (const [k, ry] of [[0.5, 0.5], [3.5, 2.6], [7.5, -1.2]] as [number, number][]) { const a = (k * PI) / 5; solarSail(t, Math.sin(a) * 0.69, 0.05, Math.cos(a) * 0.69, 0.24, { ry: a + ry, mast: 0.1 }); }
  // le manège : les balançoires sous la coque, les petits dessus ; l'échelle de corde que le retardataire n'attrape pas
  for (let k = 0; k < 5; k++) { const a = (k * PI * 2) / 5 + 0.2, g = T.sub(Math.sin(a) * 0.9, Math.cos(a) * 0.9, a - PI / 2), y = HY - 0.22; { const b = up(g, y + 0.008), sk = SKINS[k % 3], c = [0xe0a04a, 0xb8583a, 0x8a7ab8, 0x6a8a5a, 0xf0e8d8][k]; b.shell('b', 0.042, 0.058, 0.028, 0, 0, 0, c); b.shell('b', 0.027, 0.029, 0.027, 0, 0.06, 0, sk); b.shell('b', 0.031, 0.014, 0.031, 0, 0.083, -0.002, 0x1e1a1a); b.shell('d', 0.034, 0.015, 0.05, 0, 0, 0.03, sk); b.shell('t', 0.034, 0.034, 0.014, 0, -0.034, 0.05, sk); for (const s of [-1, 1]) { const top = (k + (s > 0 ? 1 : 0)) % 2; limb(b, [s * 0.022, 0.05, 0], [s * 0.036, top ? 0.115 : 0.075, 0.018], 0.009, 0.007, sk, 4); } } g.shell('', 0.064, 0.008, 0.045, 0, y, 0.008, P1.carved); for (const s of [-1, 1]) g.tube([s * 0.03, y, 0.012], [-0.15 + s * 0.012, HY + 0.015, 0.012], 0.003, P0.sennit, false, 3); }
  { const a = 2.7, g = T.sub(Math.sin(a) * 0.7, Math.cos(a) * 0.7, a - PI / 2); for (const s of [-1, 1]) g.tube([s * 0.03, HY - 0.02, 0], [s * 0.03, 0.2, -0.05], 0.0035, P0.sennit, false, 3); for (let k = 0; k < 5; k++) g.tube([-0.03, 0.22 + k * 0.075, -0.047 + k * 0.009], [0.03, 0.22 + k * 0.075, -0.047 + k * 0.009], 0.004, P1.carved, false, 3); }

  // depuis le temps, une sterne a fait son nid sur un banc ; des guirlandes de fleurs pendent du plat-bord
  { const a = (8.5 * PI) / 5, g = up(t, 0.114).sub(Math.sin(a) * 0.69, Math.cos(a) * 0.69, a); g.cup(0.045, 0.03, 0.02, 7, 0, 0, 0, P5.weave); tern(g, 0, 0.032, 0, 0.4); } for (let k = 0; k < 20; k += 4) { const a = (k * PI) / 10 + 0.02, b = a + PI / 20 - 0.02, c = a + PI / 10 - 0.04, R = 0.806, A: V3 = [Math.sin(a) * R, 0.1, Math.cos(a) * R], B: V3 = [Math.sin(b) * R * 0.995, 0.055, Math.cos(b) * R * 0.995], C: V3 = [Math.sin(c) * R, 0.1, Math.cos(c) * R]; t.tube(A, B, 0.005, 0xf0e4ea, false, 3); t.tube(B, C, 0.005, 0xf0e4ea, false, 3); t.add(new THREE.OctahedronGeometry(0.013), B[0], B[1], B[2], 0xe89ab0); }
  // devant à droite : les valises de la visite, le liseron les a prises, le porteur dort ; la voisine agite toujours son mouchoir
  { const g = f.sub(0.76, 0.76, 0.5); g.cup(0.19, 0.2, 0.012, 12, 0, 0, 0, P5.shell); const B: [number, number, number, number, number, number, number, number][] = [[0.13, 0.08, 0.075, -0.05, 0.012, -0.03, 0xb8583a, 0.1], [0.11, 0.07, 0.07, 0.08, 0.012, -0.04, 0x3a5a7a, -0.2], [0.12, 0.06, 0.07, -0.02, 0.092, -0.035, 0xe0a04a, 0.3], [0.09, 0.05, 0.06, 0.05, 0.082, -0.04, 0xd8d0d4, -0.1], [0.08, 0.05, 0.055, 0.0, 0.152, -0.035, 0x6a8a5a, 0.5]]; for (const [w, h, d, x, y, z, c, ry] of B) { g.shell('b', w, h, d, x, y, z, c, false, 0, ry); g.shell('b', 0.012, h + 0.002, d + 0.004, x, y, z, dark(c, 0.6), false, 0, ry); }
    { const P: V3[] = [[0.13, 0.012, 0.03], [0.09, 0.06, 0.012], [0.03, 0.095, 0.012], [-0.03, 0.12, 0.01], [-0.02, 0.17, -0.002], [0.03, 0.208, -0.02]]; for (let k = 0; k + 1 < P.length; k++) { g.tube(P[k], P[k + 1], 0.005, 0x4a7a3a, false, 3); const q = P[k + 1]; facet(g, [[q[0], q[1], q[2] + 0.008], [q[0] + 0.03, q[1] - 0.008, q[2] + 0.012], [q[0] + 0.03, q[1] + 0.02, q[2] + 0.012]], 0x6aa04a, true); if (k % 2) g.add(new THREE.OctahedronGeometry(0.012), q[0] - 0.012, q[1] + 0.008, q[2] + 0.014, 0xf4eef8); } }
    folk(S, g, -0.13, 0.06, 0.5, 0x3a4a6a, { sit: true, y: 0.012, hat: 'cap', hatColor: 0xb8583a, L: [-0.03, 0.05, 0.05], R: [0.03, 0.05, 0.05] }); { const e = elder(K, g, 0.12, 0.1, -0.7, 0xb8583a, { y: 0.012, bun: true, L: [-0.045, 0.1, 0.04], R: [0.055, 0.25, 0.02], work: { s: 1, amp: 0.5, freq: 3, axis: [0, 0, 1] } }); facet(e, [[0.05, 0.25, 0.02], [0.115, 0.265, 0.02], [0.105, 0.215, 0.02], [0.055, 0.215, 0.02]], 0xfaf6ee, true); } }
  // devant à gauche : la file pour le manège, la maman et les glaces ; plus loin, le retardataire court derrière l'échelle
  { const g = f.sub(-0.74, 0.78, -0.35); g.cup(0.06, 0.065, 0.05, 8, 0.14, 0, -0.1, P5.shellD); kid(K, g, 0.14, -0.1, 2.4, 0xe0a04a, { y: 0.068, L: [-0.03, 0.29, 0.03], R: [0.03, 0.29, 0.03], work: { s: 1, amp: 0.5, freq: 4, axis: [0, 0, 1] } }); kid(S, g, 0.05, 0.0, 2.5, cloth(5, 2), { L: [-0.05, 0.2, 0.02] }); kid(S, g, -0.04, 0.08, 2.3, cloth(5, 4), {}); const m = folk(S, g, -0.15, 0.1, 2.0, 0x6a8a5a, { long: true, L: [-0.05, 0.14, 0.05], R: [0.05, 0.14, 0.05] }); for (const s of [-1, 1]) { m.cone(0.01, -0.035, 5, s * 0.05, 0.165, 0.055, 0xd8a860); m.ball(0.014, s * 0.05, 0.175, 0.055, s < 0 ? 0xf4b8b8 : 0xf8f4e8); } }
  { const g = folk(S, f, 0.42, 0.64, 1.9, 0xe8dcc0, { step: 0.06, hair: HOAR, L: [-0.05, 0.2, 0.05], R: [0.055, 0.08, -0.01] }); g.shell('b', 0.03, 0.05, 0.08, 0.06, 0.03, -0.01, 0x7a4a2e); }
  sitDog(f, 0.16, 0.76, 1.8); { const g = f.sub(-0.52, 0.52, 0.9); folk(K, g, 0, 0, 0, 0xd8d0d4, { hat: 'brim', L: [-0.02, 0.11, 0.07], R: [0.02, 0.1, 0.075], work: { s: 1, amp: 0.25, freq: 2 } }); g.tube([0, 0.12, 0.075], [0, 0.02, 0.17], 0.005, P1.carved, false, 3); g.shell('b', 0.08, 0.016, 0.03, 0, 0.0, 0.18, 0x7a5a3a); }
  // les abords : les lampes de nacre, le mât des couleurs, les coraux, les cocotiers
  for (const [x, z] of [[-0.19, 0.96], [0.19, 0.96], [-0.96, -0.3], [0.96, -0.3]]) lamp5(f, x, z, 0.28); colors(f, 0.52, -0.93, 0.8, 5); cocotier(f, -0.88, -0.84, 0.72, 1702, { lean: 0.03, ry: 2.6, crown: 0.19 }); cocotier(f, 0.88, -0.86, 0.86, 1703, { lean: 0.03, ry: 0.7, crown: 0.2 }); for (const [x, z, s] of [[-0.94, 0.42, 0.08], [0.95, 0.4, 0.08], [0.5, -0.92, 0.08], [0.0, -0.95, 0.07], [-0.4, 0.93, 0.07]]) fern(f, x, z, s, Math.round(x * 40 + z * 9), P5.algae);

  // de loin : la pirogue et son manège, animés, sont déjà dessinés
  if (!K.far) return;
  const q = new Lean(K.far()); q.add(new THREE.CircleGeometry(0.97, 12).rotateX(-PI / 2), 0, 0.003, 0, 0x7a9a50); q.shell('b', 0.24, 0.008, 0.48, 0, 0, 0.76, P5.shell); pod(q, 0, 0, 0, 0, [[0.52, 0], [0.45, 0.1], [0.3, 0.1]], P1.coral, { segs: 4 }); nacreShell(q, 0, 0.1, 0, 0, 0.42, 0.36, { c: shellC, far: true }); q.shell('b', 0.24, 0.07, 0.12, 0, 0, 0.5, P5.shell); q.shell('b', 0.2, 0.2, 0.06, 0, 0.1, 0.38, P5.shell); q.shell('b', 0.14, 0.17, 0.066, 0, 0.1, 0.38, 0xffdca0, true);
  dot(q, 0, 0.46, 0, 0xe0a04a, 0.14); { const g = q.sub(0.76, 0.76, 0.5); g.shell('b', 0.13, 0.08, 0.075, -0.05, 0, -0.03, 0xb8583a); g.shell('b', 0.11, 0.075, 0.07, 0.08, 0, -0.04, 0x3a5a7a); g.shell('b', 0.12, 0.06, 0.07, 0.0, 0.08, -0.035, 0xe0a04a); g.shell('b', 0.08, 0.05, 0.055, 0, 0.14, -0.035, 0x6a8a5a); dot(g, -0.13, 0, 0.06, 0x3a4a6a, 0.1); dot(g, 0.12, 0, 0.1, 0xb8583a, 0.14, HOAR); }
  { const g = q.sub(-0.74, 0.78, -0.35); dot(g, 0.14, 0.05, -0.1, 0xe0a04a, 0.11); dot(g, 0.05, 0, 0, cloth(5, 2), 0.11); dot(g, -0.04, 0, 0.08, cloth(5, 4), 0.11); dot(g, -0.15, 0, 0.1, 0x6a8a5a, 0.14); } dot(q, 0.42, 0, 0.64, 0xe8dcc0, 0.14, HOAR); for (const [x, z] of [[-0.19, 0.96], [0.19, 0.96], [-0.96, -0.3], [0.96, -0.3]]) q.add(new THREE.OctahedronGeometry(0.03), x, 0.3, z, P5.neon2, true);
  cocotier(q, -0.81, -0.81, 0.72, 1702, { far: true, lean: 0.02, ry: 2.6, crown: 0.14 }); cocotier(q, 0.81, -0.81, 0.86, 1703, { far: true, lean: 0.02, ry: 0.7, crown: 0.14 });
}

export const MODELS: MahinaMaquettes = { senate: { size: 2, ages: { 1: tide, 2: hedgehog, 3: lid, 4: roundTable, 5: ringCanoe } } };
