import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, dog, neonWord } from '../../../maquette';
import { folk } from '../../../barber';
import { limb } from '../../../fire';
import { sector } from '../../../senate';
import { discWater } from '../../../buildingWater';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { basket, canoeHull, cocotier, coconutCrab, facet, fern, gourd, hen, lash, pig, smokeAt, soil, soup, starRing, tapaBand, torch, up } from '../pieces';
import { disc, gasLamp, kid, lamp4, lamp5, rope, still } from './frontForge';
import { dot, sitDog, tern } from './temple';

/**
 * Le monument de la concorde des Mahina (2 × 2) façon maquette (lots 12d et 13e, 24 déc. 2026), âges 2 à 5, de -1 à 1. Toujours trois
 * mâts, un par peuple : le nôtre au fond (bois sculpté, frises de tapa), celui des Sablais à droite (blanc, bandes d'ocre,
 * boule d'or), celui des Jadéens à gauche (vert, bagues de bois clair).
 * - Âge 2, les mâts plantés : pour la première paix, chaque peuple a démonté le mât de son navire et l'a planté ici. Leurs trois
 *   voiles, cousues ensemble, font une seule ombre. Plus personne ne peut repartir fâché : plus personne ne peut repartir.
 * - Âge 3, la grande ligature : on lie les trois mâts comme on lie une pirogue. Le treuil à vapeur serre, serre, et
 *   l'ambassadeur qui tenait le nœud du doigt est pris dedans, chapeau compris.
 * - Âge 4, la paix profonde : le traité se signe autour d'un bol à kava grand comme un bassin. Tout le monde en a repris,
 *   les trois délégations dorment, la garde aussi ; un enfant finit de signer pour tout le monde.
 * - Âge 5, le hamac des trois peuples : un filet de lumière entre les trois mâts. Chacun avait son côté, tout le monde a roulé
 *   au milieu.
 */
const PI = Math.PI;
const SABLE = 0xb8583a, CREAM = 0xf0e6d0, JADE = 0x3f7a55, STRAW = 0xdcc48a, GOLD = 0xd8a83a, INK = 0x26222a;
/** Où sont les trois mâts (angle autour du centre, 0 vers +z) : nous au fond, les Sablais à droite, les Jadéens à gauche */
const WAY = [PI, PI / 3, -PI / 3];
const at = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r];

export interface EnvoyO { y?: number; sit?: boolean; L?: V3; R?: V3; nod?: number; hatless?: boolean }
/**
 * Un délégué, dessiné ici (dans une partie mahina, `folk` habille tout le monde en Mahina). `who` : 0 nous (torse nu, pagne bleu
 * nuit), 1 les Sablais (longue robe claire, écharpe d'ocre, turban), 2 les Jadéens (tunique verte, chapeau de paille pointu).
 * Tourné vers +z local ; `nod` : la tête tombe en avant. 60 à 75 triangles
 */
export function envoy(f: Lean, x: number, z: number, ry: number, who: number, o: EnvoyO = {}): Lean {
  const g = f.sub(x, z, ry), y = o.y ?? 0, sk = [0x9a6a44, 0xb8845a, 0xd8a878][who], t = y + (o.sit ? 0.012 : 0.075), body = [sk, CREAM, JADE][who];
  if (o.sit) { for (const s of [-1, 1]) g.shell('d', 0.021, 0.021, 0.062, s * 0.014, y, 0.026, [P1.nightBlue, CREAM, 0x3a3a34][who]); }
  else if (who === 1) g.wall(0.026, 0.04, 0.08, 7, 0, y, 0, CREAM); else { for (const s of [-1, 1]) g.shell('tb', 0.02, 0.075, 0.022, s * 0.014, y, 0, who ? 0x3a3a34 : sk); if (!who) g.shell('b', 0.056, 0.045, 0.038, 0, y + 0.035, 0, P1.nightBlue); }
  g.shell('b', 0.052, 0.074, 0.034, 0, t, 0, body); if (who === 1) facet(g, [[-0.027, t + 0.07, 0.0185], [-0.027, t + 0.045, 0.0185], [0.027, t + 0.004, 0.0185], [0.027, t + 0.03, 0.0185]], SABLE); if (who === 2) g.plate(0.05, 0.012, 0.004, 0, t + 0.004, 0.018, GOLD);
  const n = o.nod ?? 0, hz = Math.sin(n) * 0.03, hy = t + 0.076 - n * 0.014; g.shell('b', 0.032, 0.036, 0.032, 0, hy, hz, sk);
  if (who === 1) g.add(new THREE.OctahedronGeometry(0.027, 1).scale(1, 0.62, 1), 0, hy + 0.04, hz - 0.002, 0xf8f4ea); else { g.shell('b', 0.036, 0.015, 0.037, 0, hy + 0.028, hz - 0.003, 0x1e1a1a); if (who === 2 && !o.hatless) g.cone(0.044, 0.03, 8, 0, hy + 0.036, hz, STRAW); }
  ([[-1, o.L ?? [-0.04, t + 0.01, 0.018]], [1, o.R ?? [0.04, t + 0.01, 0.018]]] as [number, V3][]).forEach(([s, h]) => limb(g, [s * 0.028, t + 0.066, 0], h, 0.0105, 0.008, who ? body : sk, 4));
  return g;
}
/** Le même, endormi de tout son long, la tête vers -z local ; `side` : sur le côté. 50 triangles */
function asleep(f: Lean, x: number, z: number, ry: number, who: number, o: { y?: number; hat?: boolean } = {}) {
  const g = up(f.sub(x, z, ry), o.y ?? 0), sk = [0x9a6a44, 0xb8845a, 0xd8a878][who];
  g.shell('b', 0.056, 0.034, 0.08, 0, 0, -0.012, [sk, CREAM, JADE][who]); if (who === 1) g.shell('b', 0.06, 0.03, 0.1, 0, 0, 0.075, CREAM); else for (const s of [-1, 1]) g.shell('b', 0.021, 0.022, 0.09, s * 0.015, 0, 0.07, who ? 0x3a3a34 : s < 0 ? P1.nightBlue : sk);
  g.shell('b', 0.032, 0.032, 0.032, 0, 0.004, -0.072, sk); if (who === 1) g.add(new THREE.OctahedronGeometry(0.026, 1).scale(1, 1, 0.62), 0, 0.022, -0.094, 0xf8f4ea); else g.shell('b', 0.036, 0.036, 0.014, 0, 0.002, -0.093, 0x1e1a1a); if (who === 2 && o.hat !== false) g.add(new THREE.ConeGeometry(0.042, 0.028, 8), 0, 0.05, -0.068, STRAW);
  limb(g, [0.028, 0.03, -0.045], [0.062, 0.008, 0.0], 0.01, 0.008, who ? [0, CREAM, JADE][who] : sk, 3); limb(g, [-0.028, 0.03, -0.045], [0.004, 0.044, 0.01], 0.01, 0.008, who ? [0, CREAM, JADE][who] : sk, 3); return g;
}
/** Un mât, de `a` à `b`, aux couleurs de son peuple : le nôtre gravé, celui des Sablais à bandes, celui des Jadéens bagué. 90 à 130 triangles, 16 de loin */
function mast(f: Lean, a: V3, b: V3, r: number, who: number, o: { nacre?: boolean; far?: boolean } = {}) {
  const c = o.nacre ? [P5.shell, 0xf4ecdc, 0xe2ece0][who] : [P1.carved, 0xf2ece0, JADE][who], P = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], R = (t: number) => r * (1.1 - 0.35 * t);
  if (o.far) { limb(f, a, b, R(0), R(1), c, 5); return; }
  const B = [[P0.tapa, P2.lashRed, P0.tapa, P2.lashRed], [SABLE, SABLE, SABLE, SABLE], [STRAW, 0xc8a868, STRAW, 0xc8a868]][who], n = B.length;
  limb(f, a, b, R(0), R(1), c, 8); for (let i = 0; i < n; i++) { const t = 0.12 + i * 0.13, d = who === 1 ? 0.055 : 0.02; limb(f, P(t), P(t + d), R(t) * 1.07, R(t + d) * 1.07, B[i], 8); if (who === 0) limb(f, P(t + 0.032), P(t + 0.046), R(t) * 1.07, R(t) * 1.07, P0.tapaBlack, 8); }
  if (who === 1) f.ball(r * 1.1, b[0], b[1], b[2], GOLD); else if (who === 0) f.add(new THREE.OctahedronGeometry(r * 1.25).scale(0.8, 1.5, 0.8), b[0], b[1] + r, b[2], o.nacre ? P5.neon : P2.lashRed, o.nacre ? 'neon' : false); else f.add(new THREE.CylinderGeometry(0, r * 2.2, r * 1.6, 6, 1), b[0], b[1] + r * 0.6, b[2], dark(JADE, 0.8));
}
/** Drapeau de peuple, en pointe, au vent. 4 à 8 triangles */
export function flag(f: Lean, x: number, y: number, z: number, ry: number, who: number, s = 1) { const g = up(f.sub(x, z, ry, s), y / s), c = [P1.nightBlue, SABLE, JADE][who]; facet(g, [[0, 0.1, 0], [0, 0, 0], [0.19, 0.045, 0.02]], c, true); facet(g, [[0.03, 0.062, 0.006], [0.03, 0.038, 0.006], [0.09, 0.05, 0.012]], [P0.tapa, CREAM, GOLD][who], true); }

// ---------- Âge 2 : les mâts plantés ----------

/** La grande voile : ses trois coins (une corne par mât), le milieu de chaque bord, tiré vers le dedans, et le creux du centre */
const CLOTH = { top: 0.88, r: 0.6, mid: 0.33, midY: 0.79, c: [0, 0.71, -0.02] as V3 };
/** Un point de la voile du peuple `k` : u et v de 0 (la couture) à 1 (le bord) ; (1, 1) est la corne du mât */
function shade(k: number, u: number, v: number): V3 {
  const a = WAY[k], T = at(a, CLOTH.r), side = (s: number): V3 => { const m = at(a + (s * PI) / 3, CLOTH.mid); return [m[0], CLOTH.midY, m[1]]; }, A = side(1), B = side(-1), C = CLOTH.c, D: V3 = [T[0], CLOTH.top, T[1]], q = Math.sin(u * PI) * Math.sin(v * PI) * 0.035;
  const mix = (i: number) => C[i] * (1 - u) * (1 - v) + A[i] * u * (1 - v) + B[i] * (1 - u) * v + D[i] * u * v; return [mix(0), mix(1) + q, mix(2)];
}
/** Les trois voiles cousues : le tapa à chevrons, la toile à bandes d'ocre, la voile lattée verte ; de près, les gros points de couture et les ralingues */
function sewnSails(f: Lean, tapa: number, far = false, ink = P0.tapaBrown) {
  for (let k = 0; k < 3; k++) {
    const n = far ? 2 : 6, Q: number[][] = [[], []]; const flip = (o: number[], a: V3, b: V3, c: V3) => o.push(...a, ...b, ...c, ...a, ...c, ...b);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const u = i / n, v = j / n, w = 1 / n, a = shade(k, u, v), b = shade(k, u + w, v), c = shade(k, u + w, v + w), d = shade(k, u, v + w), m = far ? 0 : k === 0 ? ((i + j) % 3 === 0 ? 2 : 0) : k === 1 ? (Math.max(i, j) % 2 ? 1 : 0) : (Math.max(i, j) % 2 ? 1 : 0); flip(Q[m ? 1 : 0], a, b, c); flip(Q[m === 1 ? 1 : 0], a, c, d); }
    soup(f, Q[0], 0, 0, 0, [tapa, 0xf6f0e2, JADE][k]); if (Q[1].length) soup(f, Q[1], 0, 0, 0, [ink, SABLE, dark(JADE, 1.3)][k]); if (far) continue;
    for (let i = 0; i < 6; i++) { const e = (s: number, x: number): V3 => (s ? shade(k, 1, x) : shade(k, x, 1)); for (const s of [0, 1]) f.tube(e(s, i / 6), e(s, (i + 1) / 6), 0.0065, P0.sennit, false, 3); }
    // (chaque couture à gros points croisés, un fil de chaque peuple)
    for (let i = 0; i < 7; i++) { const x = 0.06 + (i / 7) * 0.9, w = (k + 2) % 3, hi = (q: V3): V3 => [q[0], q[1] + 0.007, q[2]]; f.tube(hi(shade(k, x, 0.07)), hi(shade(w, 0.07, x + 0.07)), 0.0055, [P2.lashRed, GOLD, 0xf6f0e2][k], false, 3); f.tube(hi(shade(k, x + 0.07, 0.07)), hi(shade(w, 0.07, x)), 0.0055, INK, false, 3); }
  }
}
/** Le navire d'un peuple, tiré au sec, démâté, le long de x : notre pirogue double, le boutre des Sablais, la jonque des Jadéens ; le trou du mât est vide */
function beached(f: Lean, x: number, z: number, ry: number, who: number, far = false): Lean {
  const g = f.sub(x, z, ry), y = 0.02;
  if (who === 0) { for (const s of [-1, 1]) canoeHull(g, 0, y, s * 0.075, 0.74, 0.036, 0.07, 0x7a4a34, { sheer: 0.075, far }); g.box(0.4, 0.012, 0.17, 0, 0.088, 0, P0.bamboo); if (!far) { for (const u of [-0.17, 0, 0.17]) { g.tube([u, 0.095, -0.12], [u, 0.095, 0.12], 0.008, P0.postD, false, 4); for (const s of [-1, 1]) lash(g, [u, 0.095, s * 0.05], [u, 0.095, s * 0.1], 0.5, 0.008); } for (const s of [-1, 1]) facet(g, [[0.35, 0.15, s * 0.075], [0.41, 0.24, s * 0.075], [0.36, 0.19, s * 0.075]], P2.lashRed, true); } }
  else if (who === 1) { canoeHull(g, 0, y, 0, 0.72, 0.105, 0.12, 0xf2ece0, { inside: 0x8a6a4a, sheer: 0.1, far }); if (!far) { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = (u: number): V3 => [u * 0.35, 0.12 + 0.1 * u ** 4, s * 0.109 * Math.pow(1 - u * u, 0.62)]; g.tube(q(-0.8 + i * 0.4), q(-0.4 + i * 0.4), 0.01, SABLE, false, 4); } g.box(0.03, 0.012, 0.19, -0.14, 0.11, 0, 0x8a6a4a); g.box(0.03, 0.012, 0.19, 0.16, 0.11, 0, 0x8a6a4a); } }
  else { const w = 0.1; g.box(0.5, 0.1, w * 2, 0, 0, 0, JADE); g.box(0.12, 0.17, w * 2, -0.3, 0.02, 0, dark(JADE, 0.86)); g.add(new THREE.CylinderGeometry(0.1 * 1.414, 0.06 * 1.414, 0.12, 4, 1).rotateY(PI / 4).translate(0, 0.08, 0), 0.29, 0, 0, dark(JADE, 0.92)); if (!far) { g.box(0.46, 0.006, w * 2 - 0.03, 0, 0.1, 0, 0x9a7a4a); for (const s of [-1, 1]) { g.box(0.5, 0.014, 0.012, 0, 0.1, s * w, STRAW); g.add(new THREE.CircleGeometry(0.022, 9), 0.29, 0.085, s * 0.09, 0xfaf6ea, false, 0, 0, s > 0 ? 0 : PI); g.add(new THREE.CircleGeometry(0.01, 7), 0.29, 0.085, s * 0.092, INK, false, 0, 0, s > 0 ? 0 : PI); } g.box(0.13, 0.012, w * 2 + 0.02, -0.3, 0.19, 0, STRAW); } }
  if (far) return g; const h = who === 0 ? 0.101 : who === 1 ? 0.045 : 0.107; g.wall(0.028, 0.028, 0.012, 8, 0, h, 0, P0.sennit); g.add(new THREE.CircleGeometry(0.024, 8).rotateX(-PI / 2), 0, h + 0.006, 0, 0x1e1814); return g;
}

function plantedMasts(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x4f8a4a, 0x7a9a3e][v], sand = [P0.sand, 0xdcd0b4, 0xeadfc4][v], tapa = [P2.sail, 0xe0cda4, 0xcfb88a][v];
  soil(f, [[0, 0.06, 0.66], [-0.36, 0.72, 0.32], [0.4, 0.74, 0.3], [0.5, -0.4, 0.36], [-0.5, -0.4, 0.36]], sand, 2210);
  // les trois mâts plantés dans la terre fraîche, calés de pierres, chacun son drapeau ; les lances servent de piquets aux haubans
  WAY.forEach((a, k) => {
    const [x, z] = at(a, 0.63); mast(f, [x, 0, z], [x, 1.02, z], 0.032, k); flag(f, x, 1.0, z, [0.5, -0.3, 0.2][k], k, 0.95); f.add(new THREE.OctahedronGeometry(0.09).scale(1, 0.45, 1), x, 0.01, z, 0x7a5e42); for (let i = 0; i < 6; i++) { const b = i * 1.05 + k; f.add(new THREE.OctahedronGeometry(0.03).scale(1.2, 0.8, 1), x + Math.cos(b) * 0.085, 0.014, z + Math.sin(b) * 0.085, i % 2 ? P0.basalt : P0.basaltL, false, 0, 0, b); }
    for (const s of [-1, 1]) { const [u, w] = at(a + s * 0.42, 0.86), d = [u - x, w - z], c = [0x7a4a34, 0xf2ece0, JADE][k]; f.tube([u, 0, w], [u + d[0] * 0.18, 0.26, w + d[1] * 0.18], 0.0065, c, false, 4); f.add(new THREE.ConeGeometry(0.014, 0.05, 4), u + d[0] * 0.2, 0.28, w + d[1] * 0.2, [P0.basalt, 0xb8bcc0, 0xc8a040][k]); rope(f, [x, 0.92, z], [u + d[0] * 0.07, 0.1, w + d[1] * 0.07], 0.02, 0.0045, P0.sennit); }
  });
  sewnSails(f, tapa, false, [P0.tapaBrown, P2.lashRed, P0.tapaBlack][v]); WAY.forEach((a) => { const [x, z] = at(a, 0.6), [u, w] = at(a, 0.63); f.tube([x, CLOTH.top, z], [u, 0.88, w], 0.007, P0.sennit, false, 4); });
  // des lampes tout le long des trois bords, une grosse au milieu, dessous
  for (let k = 0; k < 3; k++) for (const [u, w] of [[1, 0.0], [1, 0.36], [0.36, 1], [1, 0.7], [0.7, 1]]) { const q = shade(k, u, w), big = w === 0; f.tube(q, [q[0], q[1] - (big ? 0.1 : 0.05), q[2]], 0.002, P0.sennit, false, 3); f.add(new THREE.OctahedronGeometry(big ? 0.03 : 0.019).scale(0.9, 1.3, 0.9), q[0], q[1] - (big ? 0.12 : 0.065), q[2], [0xffd890, 0xffb870, 0xffe8b8][k], 'neon'); }
  { const [x, y, z] = CLOTH.c; f.tube([x, y, z], [x, y - 0.16, z], 0.0025, P0.sennit, false, 3); f.cup(0.05, 0.024, 0.035, 7, x, y - 0.21, z, 0x5a3a22); f.add(new THREE.OctahedronGeometry(0.03).scale(0.85, 1.7, 0.85), x, y - 0.14, z, P0.fire, 'neon'); }

  // les derniers points : trois couturières, une par peuple, assises sur leur ouvrage ; l'échelle par où elles sont montées
  for (let k = 0; k < 3; k++) { const q = shade(k, 0.5, 0.1), e = envoy(f, q[0], q[2], [2.3, 0.35, 0.9][k], k, { sit: true, y: q[1] + 0.012, L: [-0.02, q[1] + 0.05, 0.06], R: k === 1 ? [0.06, q[1] + 0.16, 0.04] : [0.03, q[1] + 0.06, 0.065] }); if (k === 1) e.tube([0.06, q[1] + 0.165, 0.04], [0.01, q[1] + 0.02, 0.07], 0.0022, INK, false, 3); }
  { const [x, , z] = shade(0, 1, 0), P = (t: number, s: number): V3 => [x * (1.75 - 0.75 * t) + s * 0.018, CLOTH.midY * 1.06 * t, z * (1.75 - 0.75 * t) - s * 0.03]; for (const s of [-1, 1]) f.tube(P(0, s), P(1, s), 0.007, P0.bamboo, false, 4); for (let i = 1; i < 9; i++) f.tube(P(i / 9, -1), P(i / 9, 1), 0.005, P0.postD, false, 3); }
  // le premier bol de kava de la paix : les trois délégations assises en rond, mêlées, la coupe passe de main en main
  { const g = f.sub(0.02, 0.33); g.add(new THREE.CircleGeometry(0.29, 14).rotateX(-PI / 2), 0, 0.003, 0, P1.mat); g.add(new THREE.RingGeometry(0.25, 0.27, 14).rotateX(-PI / 2), 0, 0.0045, 0, P0.tapaBrown); g.wall(0.075, 0.045, 0.045, 10, 0, 0.022, 0, 0x7a5236); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; g.wall(0.009, 0.007, 0.03, 4, Math.cos(a) * 0.045, 0, Math.sin(a) * 0.045, 0x5e3e28); } g.add(discWater(0.069, 10, 0.03), 0, 0.058, 0, 0xb8a078);
    ([[0.5, 1], [1.45, 0], [2.35, 2], [3.5, 1], [4.4, 0], [5.4, 2]] as [number, number][]).forEach(([a, w], i) => { const e = envoy(g, Math.sin(a) * 0.225, Math.cos(a) * 0.225, a + PI + (i % 2 ? 0.2 : -0.1), w, { sit: true, y: 0.012, nod: i === 4 ? 0.5 : 0, hatless: i === 2, R: i === 0 ? [0.02, 0.115, 0.05] : [0.045, 0.045, 0.045], L: i === 0 ? [-0.02, 0.115, 0.05] : i === 5 ? [-0.05, 0.1, 0.05] : undefined }); if (i === 0) e.cup(0.017, 0.01, 0.014, 7, 0, 0.115, 0.055, 0x5e4430); }); }

  // notre pirogue : le chef voulait repartir fâché, il s'est assis dedans, les bras croisés ; une petite lui porte un bol quand même
  { const g = beached(f, -0.46, 0.83, 0.14, 0); envoy(g, 0.06, 0, PI + 0.5, 0, { sit: true, y: 0.105, L: [0.022, 0.155, 0.03], R: [-0.022, 0.15, 0.034] }); g.box(0.07, 0.04, 0.05, -0.1, 0.1, 0.02, P1.mat); g.box(0.074, 0.008, 0.054, -0.1, 0.12, 0.02, P2.lashRed); sitDog(g, 0.16, 0.0, 1.2, 0xb8865a, 0.1); const h = f.sub(-0.44, 0.63, 0.25, 0.74); folk(K, h, 0, 0, 0, 0xe8c050, { long: true, L: [-0.018, 0.125, 0.07], R: [0.018, 0.125, 0.07] }); h.cup(0.024, 0.014, 0.018, 7, 0, 0.128, 0.078, 0x5e4430); }
  // le boutre des Sablais : les enfants des trois peuples y sont partis pour le bout du monde
  { const g = beached(f, 0.82, 0.02, PI / 2 - 0.1, 1); const c = (x: number, z: number, ry: number, w: number, o: EnvoyO) => envoy(g.sub(x, z, ry, 0.74), 0, 0, 0, w, o); c(0.23, 0, PI / 2, 2, { y: 0.17, R: [0.03, 0.32, 0.05], hatless: true }); c(0.08, 0, PI / 2, 0, { sit: true, y: 0.15, L: [-0.05, 0.19, 0.06], R: [0.05, 0.19, 0.06] }); c(-0.06, 0, PI / 2, 1, { sit: true, y: 0.15, L: [-0.05, 0.19, 0.06], R: [0.05, 0.19, 0.06] }); c(-0.24, 0, PI / 2, 0, { y: 0.13, L: [-0.02, 0.26, -0.06] }); for (const [x, s] of [[0.12, 1], [-0.02, -1]]) { g.tube([x, 0.15, s * 0.03], [x - 0.05, 0.06, s * 0.2], 0.005, P0.post, false, 3); g.box(0.03, 0.05, 0.008, x - 0.055, 0.01, s * 0.21, P0.bamboo, false, 0, 0.2); } }
  // la jonque des Jadéens : les poules y ont déjà fait leur nid, on y met le linge à sécher et les ignames au frais
  { const g = beached(f, -0.82, 0.02, -PI / 2 + 0.1, 2); hen(up(g, 0.1), 0.12, 0.02, 0.4); hen(up(g, 0.19), -0.3, 0.02, 2.4); basket(g, -0.12, 0.106, -0.03, 0.036, 0xf4ecd8); basket(g, 0.2, 0.106, -0.045, 0.03, 0x9a6a5a); rope(f, [-0.86, 0.34, -0.3], [-0.6, 0.62, 0.32], 0.02, 0.0035, P0.sennit); f.tube([-0.86, 0, -0.32], [-0.86, 0.36, -0.3], 0.008, P0.bamboo, false, 4); for (let i = 0; i < 3; i++) { const t = 0.24 + i * 0.23, x = -0.86 + 0.26 * t, y = 0.34 + 0.28 * t - 0.018, z = -0.3 + 0.62 * t; facet(f, [[x, y, z - 0.055], [x, y - 0.11, z - 0.055], [x + 0.03, y - 0.1, z + 0.055], [x + 0.012, y + 0.018, z + 0.055]], [CREAM, P1.nightBlue, SABLE][i], true); } }

  // le four de terre au fond, celui qui l'évente et goûte avant tout le monde ; les cadeaux échangés, à l'ombre
  { const x = 0.42, z = -0.74; f.add(new THREE.IcosahedronGeometry(0.1, 0).scale(1.2, 0.45, 1), x, 0, z, 0x7a5e42); for (let i = 0; i < 8; i++) { const a = i * 0.785; f.add(new THREE.OctahedronGeometry(0.026), x + Math.cos(a) * 0.13, 0.01, z + Math.sin(a) * 0.12, i % 2 ? P0.basalt : P0.basaltL); } for (let i = 0; i < 4; i++) facet(f, [[x - 0.1 + i * 0.05, 0.045, z - 0.06], [x - 0.08 + i * 0.05, 0.05, z + 0.08], [x - 0.04 + i * 0.05, 0.044, z - 0.02]], i % 2 ? leaf : dark(leaf, 0.8), true); smokeAt(K, f, x, 0.08, z); folk(K, f, x + 0.18, z + 0.02, -PI / 2, cloth(2, 1), { L: [-0.03, 0.18, 0.04], R: [0.04, 0.09, 0.07] }); }
  { const g = f.sub(0.0, -0.17, 0.12); g.box(0.36, 0.005, 0.2, 0, 0, 0, P1.mat); g.box(0.09, 0.05, 0.12, -0.1, 0.005, 0, P0.tapa); g.box(0.092, 0.012, 0.122, -0.1, 0.03, 0, P0.tapaBrown); g.wall(0.03, 0.038, 0.09, 8, 0.02, 0.005, -0.03, 0xf2ece0); g.wall(0.036, 0.036, 0.018, 8, 0.02, 0.04, -0.03, SABLE); g.box(0.07, 0.05, 0.05, 0.11, 0.005, 0.02, JADE); g.box(0.074, 0.01, 0.054, 0.11, 0.055, 0.02, GOLD); gourd(g, 0.03, 0.005, 0.05, 1.2); }
  // l'entrée : les torches, deux touffes rouges, les cocotiers, les sternes ; un crabe s'en va avec le chapeau du Jadéen
  for (const s of [-1, 1]) torch(f, s * 0.24 + 0.12, 0, 0.93, 0.27); torch(f, 0.36, 0, 0.52, 0.24); torch(f, -0.36, 0, 0.14, 0.24); torch(f, 0.42, 0, -0.52, 0.24); coconutCrab(f, 0.52, 0.72, 0.5); f.cone(0.044, 0.03, 8, 0.52, 0.04, 0.72, STRAW); for (const [x, z, s, c] of [[0.93, 0.56, 0.08, 0x9a3a42], [-0.94, 0.5, 0.07, 0x5e8f3e], [0.1, -0.92, 0.09, 0x5e8f3e], [0.74, 0.9, 0.06, 0x5e8f3e]]) fern(f, x, z, s, Math.round(x * 90 + z * 40), c);
  cocotier(f, -0.86, -0.82, 0.86, 2291, { lean: 0.04, ry: 2.6, leaf, crown: 0.19 }); cocotier(f, 0.88, -0.84, 0.74, 2292, { lean: 0.03, ry: 0.4, leaf, crown: 0.18 }); { const [x, z] = at(WAY[0], 0.63); tern(f, x, 1.09, z, 0.6); }

  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[0, 0.1, 0.62], [0.05, -0.36, 0.5]], sand, 2210); WAY.forEach((a, k) => { const [x, z] = at(a, 0.63); mast(q, [x, 0, z], [x, 1.02, z], 0.034, k, { far: true }); flag(q, x, 1.0, z, [0.5, -0.3, 0.2][k], k, 0.95); for (const s of [-1, 1]) { const [u, w] = at(a + s * 0.42, 0.86); q.tube([x, 0.92, z], [u, 0.05, w], 0.006, P0.sennit, false, 3); } }); sewnSails(q, tapa, true);
  beached(q, -0.46, 0.8, 0.14, 0, true); beached(q, 0.82, 0.02, PI / 2 - 0.1, 1, true); beached(q, -0.82, 0.02, -PI / 2 + 0.1, 2, true); q.add(new THREE.CircleGeometry(0.29, 9).rotateX(-PI / 2), 0.02, 0.004, 0.33, P1.mat); q.wall(0.075, 0.05, 0.06, 6, 0.02, 0, 0.33, 0x7a5236); ([[0.5, 1], [1.45, 0], [2.35, 2], [3.5, 1], [4.4, 0], [5.4, 2]] as [number, number][]).forEach(([a, w]) => dot(q, 0.02 + Math.sin(a) * 0.225, 0, 0.33 + Math.cos(a) * 0.225, [P1.nightBlue, CREAM, JADE][w], 0.085, [0x1e1a1a, 0xf8f4ea, STRAW][w]));
  for (let k = 0; k < 3; k++) { const c = shade(k, 0.5, 0.1); dot(q, c[0], c[1], c[2], [P1.nightBlue, CREAM, JADE][k], 0.085, [0x1e1a1a, 0xf8f4ea, STRAW][k]); } dot(q, -0.4, 0.1, 0.8, 0x9a6a44, 0.09); dot(q, -0.44, 0, 0.63, 0xe8c050, 0.1); for (const [z, w] of [[-0.2, 2], [-0.05, 0], [0.09, 1]]) dot(q, 0.82, 0.12, z, [P1.nightBlue, CREAM, JADE][w], 0.09); dot(q, 0.6, 0, -0.72, cloth(2, 1)); q.add(new THREE.OctahedronGeometry(0.13).scale(1, 0.4, 1), 0.42, 0, -0.74, 0x7a5e42);
  for (const s of [-1, 1]) { q.tube([s * 0.24 + 0.12, 0, 0.93], [s * 0.24 + 0.12, 0.27, 0.93], 0.01, P0.bamboo, false, 3); q.cone(0.02, 0.06, 4, s * 0.24 + 0.12, 0.27, 0.93, P0.fire, 'neon'); } for (let k = 0; k < 3; k++) for (const [u, w] of [[1, 0], [1, 0.6], [0.6, 1]]) { const m = shade(k, u, w); q.add(new THREE.OctahedronGeometry(0.03), m[0], m[1] - 0.07, m[2], P0.fire, 'neon'); } cocotier(q, -0.82, -0.8, 0.86, 2291, { far: true, lean: 0, crown: 0.14 }); cocotier(q, 0.82, -0.82, 0.74, 2292, { far: true, lean: 0, crown: 0.13 });
}

// ---------- Âge 3 : la grande ligature ----------

function lashing(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), lime = P3.lime, IRON = 0x4a5258, BR = 0xb8863a, CORD = [0xd8b884, 0xe0c898, 0xcaa878][v], TURN = [P2.lashBlack, 0xa8432c, P2.lashBlack, CORD, 0xa8432c, P2.lashBlack, CORD, 0xa8432c], S = still(K), TOP: V3 = [0, 0.93, 0], pave = [0xd2c8b6, 0xccc0ac, 0xd8cebc][v];
  // la terrasse ronde de basalte et ses deux marches, le pavage rayonnant
  soil(f, [[-0.72, 0.66, 0.24], [0.72, 0.7, 0.26], [0.74, -0.66, 0.24]], P0.sand, 1410); f.wall(0.74, 0.77, 0.05, 22, 0, 0, 0, P0.basalt); f.add(new THREE.CircleGeometry(0.74, 22).rotateX(-PI / 2), 0, 0.049, 0, P0.basaltL); for (let k = 0; k < 18; k++) { const a = (k / 18) * PI * 2, b = ((k + 1) / 18) * PI * 2 - 0.02; f.add(sector(0.3, 0.74, 0, 0, a, b, 1, 't'), 0, 0.05, 0, k % 2 ? pave : dark(pave, 0.92)); } f.add(new THREE.CircleGeometry(0.31, 16).rotateX(-PI / 2), 0, 0.0505, 0, dark(pave, 0.8)); f.add(sector(0.2, 0.24, 0, 0, 0, PI * 2, 20, 't'), 0, 0.052, 0, BR); for (const [r, h] of [[0.86, 0.017], [0.81, 0.034]]) f.add(sector(0.72, r, 0, h, -0.34, 0.34, 4, 'tolr'), 0, 0, 0, P0.basaltL);

  // les trois mâts, inclinés l'un vers l'autre, qui se croisent ; leurs sabots de fonte, leurs drapeaux, leurs lampions
  WAY.forEach((a, k) => { const [x, z] = at(a, 0.62), d = 1.32, B: V3 = [x + (TOP[0] - x) * d + Math.cos(a) * 0.05, 0.05 + (TOP[1] - 0.05) * d, z + (TOP[2] - z) * d - Math.sin(a) * 0.05]; mast(f, [x + Math.cos(a) * -0.03, 0.05, z + Math.sin(a) * 0.03], B, 0.05, k); f.wall(0.075, 0.09, 0.05, 8, x, 0.05, z, IRON); for (const s of [-1, 1]) { const [u, w] = at(a + s * 0.13, 0.62); f.tube([u, 0.05, w], [x, 0.12, z], 0.009, IRON, false, 4); } flag(f, B[0], B[1] + 0.05, B[2], [0.5, -0.3, 0.2][k], k, 1.05); });
  WAY.forEach((a, k) => { const n = WAY[(k + 1) % 3], L = (w: number, t: number): V3 => { const [x, z] = at(w, 0.62); return [x * (1 - t), 0.05 + 0.88 * t, z * (1 - t)]; }, A = L(a, 0.55), B = L(n, 0.55); rope(f, A, B, 0.09, 0.004, CORD); for (let i = 1; i < 4; i++) { const t = i / 4, m: V3 = [A[0] + (B[0] - A[0]) * t, A[1] - 0.36 * t * (1 - t) - 0.045, A[2] + (B[2] - A[2]) * t]; f.add(new THREE.OctahedronGeometry(0.026).scale(1, 1.2, 1), m[0], m[1], m[2], [0xffd890, 0xffb070, 0xffe8b8][(i + k) % 3], true); } });
  // la ligature géante : huit tours de câble, noirs, rouges et fibre, et le nœud plat devant
  TURN.forEach((c, i) => { const y = 0.78 + i * 0.038, r = 0.15 - 0.045 * Math.sin((i / 7) * PI); f.add(new THREE.TorusGeometry(r, 0.0225, 5, 14).rotateX(PI / 2 + (i % 2 ? 0.05 : -0.05)), 0, y, 0, c); });
  f.add(new THREE.OctahedronGeometry(0.055).scale(1.3, 1, 0.8), 0.03, 0.9, 0.13, 0xa8432c); for (const s of [-1, 1]) f.add(new THREE.TorusGeometry(0.05, 0.017, 4, 9).scale(1.25, 0.8, 1), 0.03 + s * 0.085, 0.925 + s * 0.012, 0.14, s > 0 ? CORD : P2.lashBlack, false, s * 0.35);
  // l'ambassadeur des Sablais pris dedans : la tête et un bras en haut, les jambes dessous ; on lui tire les pieds
  { const g = up(f.sub(0.115, 0.085, 0.75), 0); g.shell('b', 0.04, 0.05, 0.036, 0, 1.07, 0.02, CREAM); g.shell('b', 0.034, 0.038, 0.034, 0, 1.12, 0.024, 0xb8845a); g.add(new THREE.OctahedronGeometry(0.029, 1).scale(1, 0.62, 1), 0, 1.163, 0.022, 0xf8f4ea); limb(g, [0.02, 1.1, 0.02], [0.09, 1.2, 0.05], 0.012, 0.009, CREAM, 4); limb(g, [-0.02, 1.1, 0.02], [-0.08, 1.17, 0.06], 0.012, 0.009, CREAM, 4); for (const s of [-1, 1]) { limb(g, [s * 0.018, 0.77, 0.055], [s * 0.04, 0.65, 0.09], 0.017, 0.013, CREAM, 4); g.shell('b', 0.02, 0.014, 0.04, s * 0.04, 0.636, 0.1, 0x6a4a34); } }
  // l'échelle et celui qui tient le nœud du doigt depuis ce matin ; un autre, sur les épaules d'un troisième, tire les pieds
  { const A: V3 = [-0.2, 0.05, 0.4], B: V3 = [-0.075, 0.82, 0.17]; for (const s of [-0.035, 0.035]) f.tube([A[0] + s, A[1], A[2]], [B[0] + s, B[1], B[2]], 0.008, P0.bamboo, false, 4); for (let k = 1; k < 9; k++) { const t = k / 9; f.tube([A[0] - 0.035 + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t], [A[0] + 0.035 + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t], 0.005, P0.bamboo, false, 3); } envoy(f, -0.1, 0.25, PI - 0.45, 2, { y: 0.66, R: [-0.03, 0.85, 0.075], L: [-0.045, 0.79, 0.05] }); f.tube([-0.07, 0.86, 0.19], [0.0, 0.9, 0.165], 0.006, 0xd8a878, false, 3); }
  folk(S, f, 0.27, 0.27, PI + 0.6, cloth(3, 1), { y: 0.05, L: [-0.03, 0.27, 0.0], R: [0.03, 0.27, 0.0] }); envoy(f, 0.265, 0.262, PI + 0.6, 1, { sit: true, y: 0.265, L: [-0.03, 0.4, 0.07], R: [0.03, 0.4, 0.07] });

  // le câble part du nœud, passe à la poulie, et court au treuil à vapeur, sous pression, qui ne veut plus rien entendre
  { const g = up(f.sub(-0.66, -0.46, 0.95), 0); g.box(0.42, 0.03, 0.22, 0, 0, 0, 0x5a4636); g.add(new THREE.CylinderGeometry(0.065, 0.065, 0.2, 9, 1, true).rotateZ(PI / 2), -0.08, 0.115, 0, [P3.paintGreen, 0x8a3a30, P3.paintBlue][v]); for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.066, 9).rotateY((s * PI) / 2), -0.08 + s * 0.1, 0.115, 0, 0x26262a); for (const x of [-0.13, -0.03]) g.add(new THREE.CylinderGeometry(0.068, 0.068, 0.014, 9, 1, true).rotateZ(PI / 2), x, 0.115, 0, BR); g.wall(0.032, 0.018, 0.16, 7, -0.13, 0.17, 0, 0x26262a); g.ball(0.022, -0.05, 0.19, 0, BR); disc(g, -0.08, 0.1, 0.101, 0.028, 8, 0xff9a4a, true);
    // (le tambour et son câble, la roue dentée, le manomètre dans le rouge)
    g.add(new THREE.CylinderGeometry(0.055, 0.055, 0.13, 9, 1, true).rotateX(PI / 2), 0.12, 0.1, 0, CORD); for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 10).rotateX(PI / 2), 0.12, 0.1, s * 0.072, IRON); g.box(0.03, 0.09, 0.014, 0.12, 0.02, s * 0.09, IRON); } g.tube([0.02, 0.17, 0.05], [0.02, 0.25, 0.05], 0.006, BR, false, 4); disc(g, 0.02, 0.27, 0.056, 0.03, 9, 0xf6f0e2, true); g.box(0.024, 0.005, 0.003, 0.029, 0.276, 0.058, 0xb8402a, false, 0.6); smokeAt(K, g, -0.13, 0.36, 0, 2);
    folk(K, g, -0.28, 0.04, PI / 2, cloth(3, 5), { hat: 'cap', R: [0.03, 0.15, 0.09], L: [-0.05, 0.2, 0.03], work: { s: 1, amp: 0.35, freq: 1.4 } }); const D = g.w(0.12, 0.155, 0); rope(f, [D[0], D[1], D[2]], [-0.12, 0.86, -0.06], 0.02, 0.013, CORD); }
  // ceux qui tirent encore, par politesse : un de chaque peuple, puis le chien
  { const P: [number, number][] = [[0.2, 0.62], [0.36, 0.7], [0.52, 0.77]]; rope(f, [0.06, 0.88, 0.14], [0.16, 0.17, 0.6], 0.02, 0.0115, CORD); rope(f, [0.16, 0.17, 0.6], [0.74, 0.1, 0.88], 0.01, 0.0115, CORD); P.forEach(([x, z], k) => { const who = (k + 1) % 3; if (who) envoy(f, x, z, -PI / 2 - 0.42, who, { y: k ? 0 : 0.05, L: [-0.02, 0.15 - (k ? 0.02 : -0.03), 0.075], R: [0.02, 0.14 - (k ? 0.02 : -0.03), 0.07] }); else folk(K, f, x, z, -PI / 2 - 0.42, cloth(3, 0), { step: 0.045, L: [-0.02, 0.14, 0.075], R: [0.02, 0.13, 0.07] }); }); { const g = f.sub(0.78, 0.86, -2.7); g.shell('b', 0.036, 0.034, 0.075, 0, 0.034, 0, 0x8a5a34); g.shell('b', 0.03, 0.03, 0.036, 0, 0.066, 0.045, 0x8a5a34); for (const [a, b] of [[-0.012, -0.026], [0.012, -0.026], [-0.012, 0.026], [0.012, 0.026]]) g.shell('tb', 0.009, 0.036, 0.009, a, 0, b, 0x6a4428); } }
  // les rouleaux de câble de rechange, la poule qui y couve, le brodeur de nœuds, l'orateur et son discours, les invités
  { const g = f.sub(-0.68, 0.6, 0); for (let k = 0; k < 4; k++) g.add(new THREE.TorusGeometry(0.115 - (k === 3 ? 0.018 : 0), 0.021, 4, 12).rotateX(PI / 2), 0, 0.02 + k * 0.036, 0, k % 2 ? dark(CORD, 0.88) : CORD); hen(up(g, 0.09), 0.0, 0.0, 0.8, 0xb8683a); }
  { const g = f.sub(-0.38, 0.56, 0.5); g.shell('b', 0.09, 0.05, 0.06, 0, 0.05, 0.08, lime); g.shell('b', 0.075, 0.06, 0.05, 0, 0.1, 0.08, lime); tapaBand(g, 0, 0.055, 0.112, 0.085, 0.036); envoy(g, 0, 0, 0.1, 1, { y: 0.05, L: [-0.05, 0.24, 0.04], R: [0.05, 0.19, 0.07] }); }
  folk(S, f, -0.36, 0.86, PI - 0.2, cloth(3, 2), { long: true, L: [-0.03, 0.17, 0.05], R: [0.03, 0.17, 0.05] }); envoy(f, -0.5, 0.83, PI - 0.5, 2, { L: [-0.05, 0.23, 0.03], R: [0.05, 0.23, 0.03] }); kid(K, f, -0.24, 0.88, PI, cloth(3, 4), { R: [0.05, 0.22, 0.03] });
  { const g = f.sub(0.62, -0.62, -0.7); g.box(0.24, 0.012, 0.075, 0, 0.055, 0, 0x9a7a52); for (const s of [-1, 1]) g.box(0.012, 0.055, 0.06, s * 0.1, 0, 0, IRON); envoy(g, -0.05, 0, 0.2, 2, { sit: true, y: 0.067, hatless: true }); envoy(g, 0.055, 0, -0.2, 1, { sit: true, y: 0.067, R: [-0.02, 0.15, 0.06] }); }
  basket(f, -0.3, 0.05, 0.36, 0.034, 0xd8b04a); for (const [x, z, a] of [[0.14, 0.33, 0.4], [0.2, 0.2, -0.9]]) f.shell('b', 0.02, 0.012, 0.042, x, 0.051, z, 0x6a4a34, false, 0, a); hen(up(f, 0.05), -0.2, 0.5, 2.4, 0xe8e0d0);
  for (const [x, z] of [[-0.9, 0.2], [0.92, 0.42], [0.3, -0.92], [-0.24, -0.92]]) gasLamp(f, x, z, 0.32); cocotier(f, 0.9, -0.88, 0.8, 1471, { lean: 0.05, ry: 0.9 }); cocotier(f, -0.92, 0.9, 0.62, 1472, { lean: 0.06, ry: 2.6 }); for (const [x, z, s] of [[-0.9, -0.86, 0.09], [0.92, 0.04, 0.07], [0.5, 0.93, 0.06], [-0.94, 0.42, 0.06]]) fern(f, x, z, s, Math.round(x * 40 + z * 90));

  if (!K.far) return;
  const q = new Lean(K.far()); q.wall(0.74, 0.77, 0.05, 12, 0, 0, 0, P0.basalt); q.add(new THREE.CircleGeometry(0.74, 12).rotateX(-PI / 2), 0, 0.05, 0, pave); WAY.forEach((a, k) => { const [x, z] = at(a, 0.62), B: V3 = [x * -0.32, 1.21, z * -0.32]; mast(q, [x, 0.05, z], B, 0.052, k, { far: true }); flag(q, B[0], B[1], B[2], [0.5, -0.3, 0.2][k], k, 1.05); });
  for (const [y, c] of [[0.77, P2.lashBlack], [0.85, 0xa8432c], [0.93, CORD], [1.01, 0xa8432c]]) q.wall(y > 0.8 && y < 1 ? 0.13 : 0.16, y > 0.8 && y < 1 ? 0.13 : 0.16, 0.075, 7, 0, y, 0, c); q.shell('b', 0.05, 0.1, 0.05, 0.1, 1.06, 0.08, CREAM); { const g = q.sub(-0.66, -0.46, 0.95); g.shell('b', 0.42, 0.17, 0.16, 0, 0, 0, [P3.paintGreen, 0x8a3a30, P3.paintBlue][v]); g.wall(0.032, 0.018, 0.2, 5, -0.13, 0.15, 0, 0x26262a); g.shell('b', 0.055, 0.17, 0.045, -0.28, 0, 0.04, cloth(3, 5)); } q.tube([0.06, 0.88, 0.14], [0.2, 0.15, 0.62], 0.013, CORD, false, 3); q.tube([-0.12, 0.86, -0.06], [-0.6, 0.14, -0.5], 0.013, CORD, false, 3); q.wall(0.13, 0.13, 0.13, 7, -0.68, 0, 0.6, CORD);
  for (const [x, z, c] of [[0.2, 0.62, CREAM], [0.36, 0.7, JADE], [0.52, 0.77, cloth(3, 0)], [-0.36, 0.86, cloth(3, 2)], [-0.5, 0.83, JADE], [-0.38, 0.56, CREAM], [0.27, 0.27, cloth(3, 1)]]) q.shell('b', 0.055, 0.18, 0.045, x, 0.02, z, c); cocotier(q, 0.82, -0.82, 0.8, 1471, { far: true, lean: 0.02, ry: 0.9, crown: 0.14 }); cocotier(q, -0.82, 0.82, 0.62, 1472, { far: true, lean: 0.02, ry: 2.6, crown: 0.14 });
}

// ---------- Âge 4 : la paix profonde ----------

/** Frise de dents de tapa en couronne autour de (0, z), de [hauteur, rayon] à [hauteur, rayon] : à plat sur un pavage ou sur le flanc d'un bol. 4 triangles par dent */
function teeth(f: Lean, z: number, [y0, r0]: [number, number], [y1, r1]: [number, number], n: number) {
  const q = (a: number, y: number, r: number): V3 => { const [x, w] = at(a, r + 0.003); return [x, y, w + z]; }; for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2, d = PI / n; facet(f, [q(a - d, y0, r0), q(a + d, y0, r0), q(a, y1, r1)], P0.tapaBrown, true); if (k % 2) facet(f, [q(a + d * 0.5, y1, r1), q(a + d * 1.5, y1, r1), q(a + d, (y0 + y1) / 2, (r0 + r1) / 2)], P0.tapaBlack, true); }
}
function deepPeace(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), wood = [0x7a5236, 0x6a4630, 0x8a6242][v], KAVA = 0xb09a78, conc = P4.concrete, S = still(K), Z = -0.12;
  // le parvis rond de béton clair, son liseré de tapa ; le bol à kava géant sur ses huit pieds
  soil(f, [[-0.74, 0.7, 0.24], [0.74, 0.72, 0.24]], P0.sand, 1440); f.wall(0.86, 0.88, 0.022, 26, 0, 0, 0, P4.concreteD); f.add(new THREE.CircleGeometry(0.86, 26).rotateX(-PI / 2), 0, 0.022, 0, conc); teeth(f, 0, [0.0235, 0.83], [0.0235, 0.74], 32);
  for (let k = 0; k < 8; k++) { const [x, z] = at((k / 8) * PI * 2 + 0.2, 0.33); limb(f, [x, 0.13, z + Z], [x * 1.12, 0.022, z * 1.12 + Z], 0.05, 0.034, dark(wood, 0.82), 6); }
  { const prof: [number, number][] = [[0.28, 0.1], [0.43, 0.15], [0.5, 0.235], [0.515, 0.27]]; for (let i = 0; i < 3; i++) f.wall(prof[i + 1][0], prof[i][0], prof[i + 1][1] - prof[i][1], 22, 0, prof[i][1], Z, i % 2 ? dark(wood, 0.92) : wood); f.add(new THREE.RingGeometry(0.455, 0.515, 22).rotateX(-PI / 2), 0, 0.27, Z, dark(wood, 1.2)); f.add(new THREE.CylinderGeometry(0.455, 0.44, 0.04, 22, 1, true).scale(-1, 1, 1), 0, 0.25, Z, dark(wood, 0.7)); f.add(discWater(0.452, 22, 0.05), 0, 0.236, Z, KAVA); teeth(f, Z, [0.165, 0.446], [0.224, 0.495], 22); }
  // la couronne de côtes au-dessus, gardée de l'ancien monument : quinze lames de lamellé, l'anneau qu'elles portent, ses lampes
  for (let k = 0; k < 15; k++) { const a = 1.12 + (k / 14) * (PI * 2 - 2.24), P = (t: number): V3 => { const r = 0.74 - 0.2 * t * t, [x, z] = at(a, r); return [x, 0.022 + 0.78 * Math.sin(t * PI * 0.5), z + Z * 0.6]; }; for (let i = 0; i < 4; i++) limb(f, P(i / 4), P((i + 1) / 4), 0.017 - i * 0.002, 0.015 - i * 0.002, k % 2 ? P4.glulam : dark(P4.glulam, 0.88), 4); }
  { const a0 = 1.02, a1 = PI * 2 - 1.02; f.add(sector(0.515, 0.565, 0.785, 0.82, a0, a1, 20, 'toib'), 0, 0, Z * 0.6, P4.glulamD); f.add(sector(0.512, 0.516, 0.79, 0.812, a0, a1, 20, 'i'), 0, 0, Z * 0.6, 0xffdf9a, true); [PI, 1.5, -1.5].forEach((a, k) => { const [x, z] = at(a, 0.54); f.tube([x, 0.8, z + Z * 0.6], [x, 1.06, z + Z * 0.6], 0.008, P4.steel, false, 4); flag(f, x, 0.94, z + Z * 0.6, 0.3, k, 0.95); }); }
  // la délégation qui dort au bord du bol, la joue sur la margelle ; celui qui flotte ; la louche qui sert toute seule
  { const rim: [number, number][] = [[0.75, 1], [1.2, 2], [1.75, 0], [-0.8, 2], [-1.25, 1], [-1.8, 0]]; for (const [a, who] of rim) { const [x, z] = at(a, 0.6), g = f.sub(x, z + Z, a + PI); g.shell('b', 0.11, 0.12, 0.08, 0, 0.022, -0.02, P4.glulamD); envoy(g, 0, 0, 0, who, { sit: true, y: 0.142, nod: 1.2, L: [-0.05, 0.236, 0.09], R: [0.05, 0.236, 0.09] }); } }
  { const g = up(f.sub(0.12, Z - 0.1, 0.9), 0.232); g.add(new THREE.TorusGeometry(0.075, 0.024, 5, 12).rotateX(PI / 2), 0, 0.012, 0, 0xf0e8d8); asleep(g, 0, 0.02, 0, 1, { y: 0.022 }); } { const g = up(f.sub(-0.17, Z + 0.1, -0.5), 0.238); g.cup(0.045, 0.02, 0.03, 8, 0, 0, 0, 0x5a3a22); asleep(g, 0.14, -0.16, 1.8, 2, { y: -0.006, hat: true }); }
  for (const [x, z, r] of [[-0.04, Z + 0.28, 0.05], [0.27, Z + 0.12, 0.04], [-0.3, Z - 0.1, 0.045]]) { f.cup(r, r * 0.45, 0.026, 7, x, 0.236, z, 0x5a3a22); }

  // la garde d'honneur, debout, endormie en domino ; le photographe sous son voile ; l'interprète, le cuisinier, la fanfare
  { const g = f.sub(-0.5, 0.5, 0.45); for (let k = 0; k < 4; k++) leaning(up(g, 0.022), -0.16 + k * 0.1, 0, 0.09 + k * 0.1, (L) => { envoy(L, 0, 0, 0, k % 3, { nod: 0.6 }); L.tube([0.045, 0.0, 0.03], [0.045, 0.3, 0.03], 0.005, P0.bamboo, false, 3); }); asleep(g, 0.34, 0.02, PI / 2 + 0.2, 1, { y: 0.022 }); }
  { const g = f.sub(0.42, 0.66, PI + 0.25); for (const [x, z] of [[-0.05, 0.05], [0.05, 0.05], [0, -0.05]]) g.tube([x, 0.022, z], [0, 0.17, 0], 0.005, 0x9a7a52, false, 3); g.box(0.07, 0.055, 0.06, 0, 0.165, 0.0, 0x3a2f2a); g.cyl(0.02, 0.02, 0.03, 7, 0, 0.18, 0.045, 0x8a8f94); folk(S, g, 0, -0.1, 0, cloth(4, 2), { y: 0.022, L: [-0.04, 0.12, 0.05], R: [0.04, 0.12, 0.05] }); facet(g, [[-0.05, 0.235, 0.02], [-0.06, 0.12, -0.13], [0.06, 0.12, -0.13], [0.05, 0.235, 0.02]].reverse() as V3[], 0x2a2a30, true); }
  { const g = f.sub(0.72, 0.28, -1.1); g.box(0.24, 0.012, 0.09, 0, 0.075, 0, P4.glulam); for (const s of [-1, 1]) g.box(0.014, 0.055, 0.08, s * 0.09, 0.022, 0, P4.glulamD); asleep(g, 0.0, 0.0, PI / 2, 0, { y: 0.087 }); g.shell('b', 0.05, 0.03, 0.04, 0.17, 0.022, 0.05, 0x3a3a40); g.add(new THREE.TorusGeometry(0.02, 0.004, 3, 8, PI), 0.17, 0.05, 0.05, 0x3a3a40); }
  // le discours, déroulé jusque par terre, et l'orateur dessus ; « ZZZ » s'allume au-dessus du bol
  { const g = f.sub(-0.74, 0.12, 1.1); g.shell('b', 0.075, 0.12, 0.05, 0, 0.022, 0.06, P4.glulam); g.box(0.09, 0.008, 0.06, 0, 0.142, 0.06, P4.glulamD); envoy(g, 0, -0.01, 0, 2, { y: 0.022, nod: 1.3, L: [-0.05, 0.155, 0.07], R: [0.05, 0.155, 0.07], hatless: true }); const P: V3[] = [[0, 0.152, 0.06], [0, 0.15, 0.092], [0, 0.03, 0.1], [0.01, 0.0245, 0.2], [0.05, 0.0245, 0.32]]; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; facet(g, [[a[0] - 0.03, a[1], a[2]], [b[0] - 0.03, b[1], b[2]], [b[0] + 0.03, b[1], b[2]], [a[0] + 0.03, a[1], a[2]]], 0xf8f4ea, true); } }
  for (let k = 0; k < 3; k++) neonWord(f.sub(0.02 + k * 0.1, Z, 0.25), 'Z', 0, 0.42 + k * 0.12, 0, 0.75 + k * 0.3, 0xcfe0ff, 0xcfe0ff);

  // devant, seul éveillé : l'enfant sur son tabouret, le traité des trois peuples, sa plume plus grande que lui ; la poule témoin
  { const g = f.sub(0.02, 0.62, 0); g.box(0.36, 0.014, 0.17, 0, 0.115, 0, P4.glulam); for (const s of [-1, 1]) g.box(0.014, 0.093, 0.13, s * 0.14, 0.022, 0, P4.glulamD); tapaBand(g, 0, 0.085, 0.087, 0.34, 0.035); g.box(0.26, 0.003, 0.13, 0, 0.1295, 0.005, 0xfaf6ea); for (let k = 0; k < 4; k++) g.plate(0.18 - (k % 2) * 0.05, 0.002, 0.007, -0.02, 0.133, -0.04 + k * 0.018, INK); [P1.nightBlue, SABLE, JADE].forEach((c, k) => g.add(new THREE.CircleGeometry(0.014, 7).rotateX(-PI / 2), -0.07 + k * 0.05, 0.1335, 0.052, c)); g.box(0.07, 0.07, 0.07, 0.05, 0.022, 0.15, P4.glulamD); kid(K, g, 0.05, 0.15, PI, cloth(4, 0), { y: 0.092, L: [-0.05, 0.19, 0.06], R: [-0.01, 0.22, 0.09] }); g.tube([0.05, 0.14, 0.06], [0.16, 0.36, 0.12], 0.006, 0xf6f0e2, false, 3); facet(g, [[0.1, 0.22, 0.085], [0.2, 0.34, 0.11], [0.17, 0.4, 0.13], [0.08, 0.28, 0.09]], 0xf6f0e2, true); hen(up(g, 0.13), -0.13, -0.03, 0.4, 0xb8683a); g.wall(0.016, 0.02, 0.022, 6, 0.13, 0.13, -0.04, INK); }
  asleep(f, -0.2, 0.78, 1.4, 0, { y: 0.022 }); dog(up(f, 0.022), 0.26, 0.84, 0.4, 0x8a5a34); asleep(f, 0.62, 0.5, 0.9, 2, { y: 0.022 }); { const g = f.sub(-0.24, 0.9, 1.4); g.add(new THREE.TorusGeometry(0.03, 0.011, 4, 9), 0.1, 0.05, -0.06, GOLD, false, 0.4); g.add(new THREE.ConeGeometry(0.035, 0.07, 7, 1, true).rotateZ(1.2), 0.04, 0.055, -0.06, GOLD); }
  for (const [x, z, r] of [[-0.9, 0.42, 0.8], [0.92, 0.46, -0.9], [0.9, -0.5, -2.2], [-0.9, -0.5, 2.2]]) lamp4(f, x, z, r, 0.4); cocotier(f, -0.9, -0.88, 0.82, 1481, { lean: 0.05, ry: 2.4 }); cocotier(f, 0.9, -0.9, 0.7, 1482, { lean: 0.05, ry: 0.6 }); for (const [x, z, s] of [[-0.92, 0.88, 0.08], [0.92, 0.86, 0.08], [0.0, -0.94, 0.08], [-0.95, -0.1, 0.06]]) fern(f, x, z, s, Math.round(x * 40 + z * 90)); tern(f, 0.52, 0.83, Z * 0.6 - 0.12, 0.5);

  coconutCrab(up(f, 0.022), -0.56, 0.3, 0.9); { const g = up(f.sub(0.2, 0.42, 0.5), 0.022); g.cup(0.07, 0.066, 0.01, 9, 0, 0, 0, P4.glulamD); for (const [x, z, y] of [[-0.03, 0.01, 0.01], [0.03, -0.02, 0.01], [0.11, 0.05, 0]]) g.cup(0.021, 0.011, 0.02, 7, x, y, z, 0x5a3a22); }
  { const g = up(f.sub(0.6, 0.68, 0.6), 0.022); g.cup(0.05, 0.042, 0.085, 8, 0.1, 0, 0, 0x7a5236); g.add(new THREE.CircleGeometry(0.048, 8).rotateX(-PI / 2), 0.1, 0.0855, 0, 0xf0e6d0); envoy(g, 0, 0, PI / 2, 0, { sit: true, nod: 1.3, L: [-0.03, 0.09, 0.08], R: [0.03, 0.09, 0.08] }); }
  for (let k = 0; k < 9; k++) { const [x, z] = at(1.3 + (k / 8) * (PI * 2 - 2.6), 0.54); f.add(new THREE.OctahedronGeometry(0.018).scale(1, 1.3, 1), x, 0.755, z + Z * 0.6, k % 2 ? 0xffd890 : 0xffe8b8, true); }

  if (!K.far) return;
  const q = new Lean(K.far()); q.wall(0.86, 0.88, 0.022, 12, 0, 0, 0, P4.concreteD); q.add(new THREE.CircleGeometry(0.86, 12).rotateX(-PI / 2), 0, 0.022, 0, conc); q.wall(0.515, 0.3, 0.2, 11, 0, 0.07, Z, wood); q.add(new THREE.CircleGeometry(0.5, 11).rotateX(-PI / 2), 0, 0.262, Z, KAVA); for (let k = 0; k < 8; k++) { const a = 1.12 + (k / 7) * (PI * 2 - 2.24), [x, z] = at(a, 0.74), [x2, z2] = at(a, 0.54); q.tube([x, 0.02, z + Z * 0.6], [x2, 0.8, z2 + Z * 0.6], 0.015, P4.glulam, false, 3); } q.add(sector(0.515, 0.565, 0.78, 0.82, 1.02, PI * 2 - 1.02, 9, 'toi'), 0, 0, Z * 0.6, P4.glulamD); [PI, 1.5, -1.5].forEach((a, k) => { const [x, z] = at(a, 0.54); flag(q, x, 0.94, z + Z * 0.6, 0.3, k, 0.95); q.tube([x, 0.8, z + Z * 0.6], [x, 1.06, z + Z * 0.6], 0.008, P4.steel, false, 3); });
  for (const [a, who] of [[0.75, 1], [1.2, 2], [1.75, 0], [-0.8, 2], [-1.25, 1], [-1.8, 0]]) { const [x, z] = at(a, 0.58); q.shell('b', 0.06, 0.24, 0.06, x, 0.02, z + Z, [P1.nightBlue, CREAM, JADE][who]); } q.shell('b', 0.36, 0.11, 0.17, 0.02, 0.02, 0.62, P4.glulam); q.shell('b', 0.05, 0.2, 0.05, 0.07, 0.02, 0.77, cloth(4, 0)); for (const [x, z, c] of [[-0.6, 0.42, CREAM], [-0.5, 0.5, JADE], [-0.4, 0.58, P1.nightBlue], [0.42, 0.72, 0x2a2a30], [-0.74, 0.12, JADE]]) q.shell('b', 0.055, 0.18, 0.05, x, 0.02, z, c); q.box(0.09, 0.09, 0.01, 0.22, 0.62, Z, 0xcfe0ff, 'neon');
  cocotier(q, -0.82, -0.82, 0.82, 1481, { far: true, lean: 0.02, ry: 2.4, crown: 0.14 }); cocotier(q, 0.82, -0.82, 0.7, 1482, { far: true, lean: 0.02, ry: 0.6, crown: 0.14 });
}
/** Ce que `draw` dessine autour de l'origine, posé en (x, z) de `f` et penché de `rz` vers -x local, d'un bloc (un garde qui s'endort sur son voisin) */
function leaning(f: Lean, x: number, z: number, rz: number, draw: (g: Lean) => void) {
  const t = new Parts(); draw(new Lean(t)); const m = new THREE.Matrix4().makeTranslation(...f.w(x, 0, z)).multiply(new THREE.Matrix4().makeRotationY(f.ry)).multiply(new THREE.Matrix4().makeRotationZ(rz));
  for (const g of t.body) { g.applyMatrix4(m); f.p.body.push(g); }
}

// ---------- Âge 5 : le hamac des trois peuples ----------

/** Les trois attaches du filet, son creux ; un point du filet en coordonnées barycentriques (a, b, c) */
const TIP: V3[] = WAY.map((a) => { const [x, z] = at(a, 0.74); return [x, 0.92, z]; }), LOW = 0.27;
function net(a: number, b: number, c: number): V3 {
  const m = a * a + b * b + c * c, s = Math.min(1, (1 - m) / (2 / 3)), dip = Math.pow(s, 0.85), pull = 1 - 0.16 * Math.sin(PI * Math.min(1, s * 1.25)) * (Math.min(a, b, c) < 0.02 ? 1 : 0.4);
  return [(TIP[0][0] * a + TIP[1][0] * b + TIP[2][0] * c) * pull, 0.92 - (0.92 - LOW) * dip, (TIP[0][2] * a + TIP[1][2] * b + TIP[2][2] * c) * pull];
}

function hammock(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), nacre = [P5.shell, 0xf2ece2, 0xece8f2][v], neon = P5.neon, pearl = P5.neon2, S = still(K), N = 9;
  // l'anneau de nacre posé au sol, le bassin rond dedans, les trois avancées des mâts
  soil(f, [[0, 0.84, 0.16], [-0.76, 0.62, 0.22], [0.78, 0.6, 0.22]], P5.shellD, 1510); f.wall(0.62, 0.66, 0.045, 26, 0, 0, 0, nacre); f.add(new THREE.RingGeometry(0.5, 0.62, 26).rotateX(-PI / 2), 0, 0.045, 0, nacre); f.add(discWater(0.505, 26), 0, 0.03, 0, 0x5f8fa8); f.add(new THREE.TorusGeometry(0.635, 0.006, 3, 28).rotateX(PI / 2), 0, 0.048, 0, neon, 'neon'); starRing(f, 0, 0.0475, 0, 0.55, { t: 0.0035, ticks: false }); for (let k = 0; k < 24; k++) { const [x, z] = at((k / 24) * PI * 2, 0.585); f.sub(x, z, (k / 24) * PI * 2).plate(0.012, 0.003, k % 8 ? 0.024 : 0.05, 0, 0.0475, 0, k % 8 ? P5.shellD : pearl, k % 8 ? false : 'neon'); }
  // les trois mâts de nacre, courbés sous le poids, l'emblème de chaque peuple au bout, leurs haubans
  WAY.forEach((a, k) => { const pt = (r: number, y: number): V3 => { const [x, z] = at(a, r); return [x, y, z]; }, P = [pt(0.8, 0), pt(0.88, 0.35), pt(0.87, 0.7), pt(0.76, 0.98)], c = [nacre, 0xf4ecdc, 0xe2ece0][k], B = [[P5.neon, P2.lashBlack], [SABLE, GOLD], [JADE, STRAW]][k]; f.wall(0.085, 0.11, 0.06, 9, P[0][0], 0, P[0][2], c); for (let i = 0; i < 3; i++) limb(f, P[i], P[i + 1], 0.048 - i * 0.009, 0.039 - i * 0.009, i % 2 ? dark(c, 0.95) : c, 8); for (let i = 0; i < 4; i++) { const t = 0.2 + i * 0.16, m: V3 = [P[0][0] + (P[1][0] - P[0][0]) * t, 0.35 * t, P[0][2] + (P[1][2] - P[0][2]) * t], n: V3 = [m[0], m[1] + 0.018, m[2]]; limb(f, m, n, 0.05, 0.05, B[i % 2], 8); }
    const T = P[3]; if (k === 0) f.add(new THREE.OctahedronGeometry(0.05).scale(0.7, 1.5, 0.7), T[0], T[1] + 0.09, T[2], neon, 'neon'); else if (k === 1) { f.ball(0.05, T[0], T[1] + 0.07, T[2], GOLD); f.cone(0.012, 0.06, 5, T[0], T[1] + 0.11, T[2], GOLD); } else for (let i = 0; i < 2; i++) f.cone(0.075 - i * 0.025, 0.045, 6, T[0], T[1] + 0.02 + i * 0.045, T[2], i ? dark(JADE, 1.15) : JADE); flag(f, T[0], T[1] + 0.12, T[2], [0.6, -0.4, 0.3][k], k, 0.9); f.add(new THREE.TorusGeometry(0.034, 0.007, 4, 9).rotateX(PI / 2), TIP[k][0], TIP[k][1], TIP[k][2], pearl, 'neon'); });
  // le filet : trois familles de fils, le bord plus gros ; il touche presque l'eau
  { const L = (P: V3, Q: V3, edge: boolean) => f.tube(P, Q, edge ? 0.0085 : 0.0042, edge ? pearl : neon, 'neon', 3); for (let i = 0; i <= N; i++) for (let j = 0; j <= N - i; j++) { const k = N - i - j, a = net(i / N, j / N, k / N); if (k > 0) { L(a, net((i + 1) / N, j / N, (k - 1) / N), j === 0); L(a, net(i / N, (j + 1) / N, (k - 1) / N), i === 0); } if (j > 0) L(a, net((i + 1) / N, (j - 1) / N, k / N), k === 0); } }

  // au milieu, tout le monde : délégués, ministre, cochon, le traité ; des bras, des jambes, des chapeaux
  { const g = up(f, LOW + 0.022); const heap: [number, number, number, number, number][] = [[-0.09, 0.05, 0.4, 0, 0], [0.1, 0.02, 2.3, 1, 0.0], [0.0, -0.11, -1.4, 2, 0.01], [0.02, 0.1, -2.3, 2, 0.04], [-0.05, -0.02, 1.9, 1, 0.055], [0.07, -0.05, -0.5, 0, 0.06], [0.0, 0.03, 2.9, 2, 0.1]]; for (const [x, z, r, who, y] of heap) asleep(g, x, z, r, who, { y, hat: who === 2 && y < 0.09 }); pig(g, -0.02, 0.135, -0.02, 0.7, 0x4a3c36, 0.8);
    for (const [x, z, a, b, c] of [[0.15, 0.1, 0.24, 0.2, CREAM], [-0.16, 0.1, -0.22, 0.2, 0x9a6a44], [-0.12, -0.14, -0.17, 0.21, JADE], [0.17, -0.1, 0.2, 0.22, 0x9a6a44]]) limb(g, [x, 0.02, z], [a, b, z * 1.2], 0.012, 0.009, c, 4); facet(g, [[0.02, 0.13, 0.13], [0.2, 0.09, 0.2], [0.23, 0.12, 0.09], [0.06, 0.16, 0.03]], 0xfaf6ea, true); }
  // celui qui arrive : il glisse sur le bord, la tête la première ; celle d'avant a rebondi, on la voit encore en l'air
  { const q = net(0.12, 0.7, 0.18), g = up(f.sub(q[0], q[2], -2.0), q[1] + 0.02); asleep(g, 0, 0, PI, 1); const h = net(0.1, 0.16, 0.74); envoy(up(f.sub(h[0], h[2], 1.8), h[1] + 0.012), 0, 0, 0, 2, { sit: true, L: [-0.09, 0.1, 0.02], R: [0.09, 0.12, 0.01], hatless: true }); }
  { const pv = f.w(0.04, 0.78, 0.02), F = f.on(K.sway(pv, [0, 0, 1], 0.16, 0.5), pv); envoy(F, 0.04, 0.02, 0.6, 0, { y: 0.7, L: [-0.1, 0.86, 0.03], R: [0.1, 0.88, 0.02] }); }
  f.add(new THREE.ConeGeometry(0.044, 0.03, 8), -0.16, 0.66, 0.1, STRAW, false, 0.5);
  // la passerelle et l'échelle : le règlement dit trois au plus ; le gardien compte encore, la file attend
  { const g = f.sub(0.24, 0.8, PI - 0.25); for (const s of [-0.04, 0.04]) g.tube([s, 0, 0], [s, 0.5, 0.25], 0.007, nacre, false, 4); for (let k = 1; k < 7; k++) g.tube([-0.04, 0.071 * k, 0.0355 * k], [0.04, 0.071 * k, 0.0355 * k], 0.005, pearl, 'neon', 3); envoy(g, 0, 0.11, 0, 1, { y: 0.24, L: [-0.04, 0.44, 0.09], R: [0.04, 0.4, 0.07] }); }
  { const g = f.sub(-0.12, 0.85, 0.1); g.wall(0.006, 0.01, 0.24, 5, 0, 0, 0, P5.shellD); g.box(0.15, 0.13, 0.012, 0, 0.23, 0, 0x4a3f7a); neonWord(g, '3', 0.03, 0.255, 0.009, 1, pearl, pearl); g.shell('b', 0.02, 0.026, 0.003, -0.035, 0.272, 0.0075, pearl, 'neon'); g.shell('b', 0.036, 0.036, 0.003, -0.035, 0.245, 0.0075, pearl, 'neon'); folk(K, g, -0.14, 0, 0.3, 0x4a3f7a, { hat: 'cap', L: [-0.03, 0.18, 0.05], R: [0.06, 0.2, 0.05], work: { s: 1, amp: 0.3, freq: 1.1 } }); }
  envoy(f, 0.42, 0.86, PI + 0.2, 2, { R: [0.05, 0.22, 0.04] }); folk(S, f, 0.56, 0.84, PI + 0.4, cloth(5, 1), { long: true, L: [-0.05, 0.12, 0.04] }); envoy(f, 0.68, 0.78, PI + 0.6, 1, { L: [-0.05, 0.13, 0.05] });
  // dessous, les enfants des trois peuples dans leur bouée de nacre, qui chatouillent les pieds qui dépassent
  for (const [x, z, r, who] of [[0.24, 0.2, -2.4, 2], [-0.26, 0.16, 2.2, 0], [0.06, -0.3, 0.2, 1]]) { const g = up(f.sub(x, z, r, 0.72), 0.034); g.add(new THREE.TorusGeometry(0.075, 0.022, 4, 10).rotateX(PI / 2), 0, 0.012, 0, who === 1 ? 0xf0c8b0 : nacre); envoy(g, 0, 0, 0, who, { sit: true, y: 0.012, L: [-0.03, 0.2, 0.05], R: [0.03, 0.21, 0.05], hatless: true }); }
  // les invités restés au sec : le photographe, l'ancienne qui tricote déjà un filet plus grand, les sternes
  { const g = f.sub(-0.7, 0.62, 2.4); envoy(g, 0, 0, 0, 1, { L: [-0.02, 0.17, 0.06], R: [0.02, 0.17, 0.06] }); g.box(0.04, 0.028, 0.024, 0, 0.158, 0.066, INK); g.box(0.014, 0.01, 0.004, 0, 0.186, 0.076, pearl, 'neon'); }
  { const g = f.sub(-0.82, 0.16, 1.7); g.shell('b', 0.12, 0.05, 0.08, 0, 0, 0, nacre); folk(K, g, 0, 0, 0, cloth(5, 3), { sit: true, y: 0.062, long: true, L: [-0.03, 0.12, 0.07], R: [0.03, 0.12, 0.07], work: { s: 1, amp: 0.3, freq: 1.6 } }); for (let k = 0; k < 4; k++) { g.tube([-0.05 + k * 0.03, 0.115, 0.08], [-0.07 + k * 0.045, 0.004, 0.2], 0.003, neon, 'neon', 3); g.tube([-0.05, 0.1 - k * 0.028, 0.095 + k * 0.03], [0.05, 0.1 - k * 0.028, 0.095 + k * 0.03], 0.003, neon, 'neon', 3); } }
  for (const [x, z] of [[-0.92, 0.86], [0.92, 0.86], [0.92, -0.28], [-0.92, -0.28]]) lamp5(f, x, z, 0.2); for (const s of [-1, 1]) { f.wall(0.14, 0.15, 0.04, 9, s * 0.7, 0, -0.72, nacre); f.add(new THREE.CircleGeometry(0.135, 9).rotateX(-PI / 2), s * 0.7, 0.041, -0.72, 0x5a4434); for (let k = 0; k < 4; k++) { const [x, z] = at(k * 1.57, 0.07); fern(up(f, 0.04), s * 0.7 + x, -0.72 + z, 0.06, k + 3, k % 2 ? P5.algae : 0x4f8a3e); } } cocotier(f, -0.92, -0.92, 0.84, 1541, { lean: 0.04, ry: 2.4 }); cocotier(f, 0.93, -0.92, 0.72, 1542, { lean: 0.04, ry: 0.8 }); { const T = net(0.5, 0.5, 0); tern(f, T[0], T[1] + 0.012, T[2], 0.5); }

  if (!K.far) return;
  const q = new Lean(K.far()); q.wall(0.62, 0.66, 0.045, 12, 0, 0, 0, nacre); q.add(new THREE.RingGeometry(0.5, 0.62, 12).rotateX(-PI / 2), 0, 0.045, 0, nacre); q.add(new THREE.CircleGeometry(0.5, 12).rotateX(-PI / 2), 0, 0.04, 0, 0x5f8fa8);
  WAY.forEach((a, k) => { const pt = (r: number, y: number): V3 => { const [x, z] = at(a, r); return [x, y, z]; }, c = [nacre, 0xf4ecdc, 0xe2ece0][k]; limb(q, pt(0.8, 0), pt(0.88, 0.5), 0.052, 0.036, c, 5); limb(q, pt(0.88, 0.5), pt(0.76, 1.0), 0.036, 0.022, c, 5); const T = pt(0.76, 1.04); q.add(new THREE.OctahedronGeometry(0.055), T[0], T[1], T[2], [neon, GOLD, JADE][k], k ? false : 'neon'); flag(q, T[0], T[1] + 0.06, T[2], [0.6, -0.4, 0.3][k], k, 0.9); });
  { const n = 4; for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const k = n - i - j, a = net(i / n, j / n, k / n), L = (P: V3, e: boolean) => q.tube(a, P, e ? 0.011 : 0.007, e ? pearl : neon, 'neon', 3); if (k > 0) { L(net((i + 1) / n, j / n, (k - 1) / n), j === 0); L(net(i / n, (j + 1) / n, (k - 1) / n), i === 0); } if (j > 0) L(net((i + 1) / n, (j - 1) / n, k / n), k === 0); } }
  for (const [x, z, y, c] of [[-0.08, 0.04, 0, P1.nightBlue], [0.09, 0.02, 0.01, CREAM], [0.0, -0.09, 0.02, JADE], [0.0, 0.04, 0.06, SABLE]]) q.shell('b', 0.17, 0.07, 0.13, x, LOW + 0.02 + y, z, c, false, 0, x * 9); for (const [x, z, c] of [[-0.26, 0.86, 0x4a3f7a], [0.42, 0.86, JADE], [0.56, 0.84, cloth(5, 1)], [0.68, 0.78, CREAM], [-0.7, 0.62, CREAM]]) q.shell('b', 0.055, 0.18, 0.045, x, 0, z, c); q.shell('b', 0.15, 0.14, 0.012, -0.12, 0.22, 0.85, 0x4a3f7a);
  cocotier(q, -0.82, -0.82, 0.84, 1541, { far: true, lean: 0.02, ry: 2.4, crown: 0.14 }); cocotier(q, 0.82, -0.82, 0.72, 1542, { far: true, lean: 0.02, ry: 0.8, crown: 0.14 });
}

export const MODELS: MahinaMaquettes = { concord: { size: 2, ages: { 2: plantedMasts, 3: lashing, 4: deepPeace, 5: hammock } } };
