import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { H, Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { flames, limb } from '../../../fire';
import { discWater } from '../../../buildingWater';
import { P0, P1, P3, cloth } from '../kit';
import { basket, carvedPost, cocotier, facet, fern, log, pod, smokeAt, soil, tapaRing, tinRoof, up } from '../pieces';
import { colors, gasLamp, rope, still } from './frontForge';

/**
 * Le Sénat des Mahina à la Vapeur (2 × 2) façon maquette (lot 12d, 24 déc. 2026), de -1 à 1 : le couvercle. La salle ovale est une
 * marmite : deux anses de fer aux bouts, un toit de tôle à poignée, et les débats sont si chauds que la vapeur soulève le toit.
 * On l'a calé avec une cuillère géante pour que ça ne déborde pas. L'opposition, elle, remet du bois dessous.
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

export const MODELS: MahinaMaquettes = { senate: { size: 2, ages: { 3: lid } } };
