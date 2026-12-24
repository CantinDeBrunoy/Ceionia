import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { P0, P1, P2, P4, P5, cloth, dark } from '../kit';
import { basket, cocotier, facet, fern, hen, pig, soil, soup, up } from '../pieces';
import { NIGHT, kid, lamp5, still } from './frontForge';

/**
 * La salle immersive des Mahina (2 × 2) façon maquette (lot 12g, 24 déc. 2026), âge 5 : le grand tambour.
 * L'héritière de la maison des danses est un tambour géant de bois sombre, sa peau tendue par des cordes noires et rouges. On
 * danse dessus : chaque pas allume un rond de lumière, et le son monte en colonnes violettes au bord de la peau. À chaque
 * coup, tout ce qui est au pied décolle : la poule, le cochon, les fruits de la marchande. Le voisin tape au balai pour
 * demander le silence, ce qui fait un tambour de plus. Un seul dort, dans son hamac noué au poteau de la porte : le bébé.
 * La ligne z = 0,97 et le milieu du parvis restent libres (lampes, affiche et salut de `render/shows/play.ts`)
 */
const PI = Math.PI, CZ = -0.17, R = 0.71, SKIN = 0.72;
const at = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, CZ + Math.cos(a) * r];

/** Le fût : évasé en haut, serré à la taille, le pied sculpté ; `n` pans */
function barrel(f: Lean, n: number, c: number, prof: [number, number][]) {
  const A: number[] = [], B: number[] = []; for (let k = 0; k + 1 < prof.length; k++) for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, b = ((i + 1) / n) * PI * 2, [r0, y0] = prof[k], [r1, y1] = prof[k + 1]; (i % 2 ? A : B).push(...at(a, r0, y0), ...at(b, r0, y0), ...at(b, r1, y1), ...at(a, r0, y0), ...at(b, r1, y1), ...at(a, r1, y1)); } soup(f, A, 0, 0, 0, c); soup(f, B, 0, 0, 0, dark(c, 1.14));
}
/** La peau et son rebord en dents, tendus sur le cercle */
function skin(f: Lean, n: number, c: number) {
  const A: number[] = [], B: number[] = [], D: number[] = [], o: V3 = [0, SKIN, CZ]; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, b = ((i + 1) / n) * PI * 2, m = (a + b) / 2; A.push(...at(a, 0.46, SKIN), ...at(b, 0.46, SKIN), ...o); B.push(...at(a, R + 0.02, SKIN), ...at(b, R + 0.02, SKIN), ...at(b, 0.46, SKIN), ...at(a, R + 0.02, SKIN), ...at(b, 0.46, SKIN), ...at(a, 0.46, SKIN)); D.push(...at(a, R + 0.024, SKIN - 0.065), ...at(b, R + 0.024, SKIN - 0.065), ...at(b, R + 0.02, SKIN), ...at(a, R + 0.024, SKIN - 0.065), ...at(b, R + 0.02, SKIN), ...at(a, R + 0.02, SKIN), ...at(a, R + 0.024, SKIN - 0.065), ...at(m, R + 0.018, SKIN - 0.115), ...at(b, R + 0.024, SKIN - 0.065)); }
  soup(f, A, 0, 0, 0, c); soup(f, B, 0, 0, 0, dark(c, 0.93)); soup(f, D, 0, 0, 0, dark(c, 0.97));
}
/** Rond de lumière sous un pas : deux anneaux plats */
const ripple = (f: Lean, x: number, z: number, r: number, c: number) => { for (const [a, b] of [[0.72, 1], [0.36, 0.5]]) f.add(new THREE.RingGeometry(r * a, r * b, 9).rotateX(-PI / 2), x, SKIN + 0.005, z, c, 'neon'); };
/** Petit tambour debout et ses cordes */
const drum = (f: Lean, x: number, z: number, r: number, h: number, c: number) => { const g = f.sub(x, z); g.wall(r, r * 0.82, h, 8, 0, 0, 0, c); g.wall(r * 1.04, r * 1.04, h * 0.14, 8, 0, h * 0.88, 0, 0xf0e2c4); g.add(new THREE.CircleGeometry(r * 1.03, 8).rotateX(-PI / 2), 0, h * 1.02, 0, 0xf4e8d0); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2, b = ((k + 0.5) / 6) * PI * 2; g.tube([Math.sin(a) * r * 1.03, h * 0.88, Math.cos(a) * r * 1.03], [Math.sin(b) * r * 0.93, h * 0.34, Math.cos(b) * r * 0.93], 0.0035, k % 2 ? P2.lashRed : P2.lashBlack, false, 3); } };

function bigDrum(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), wood = [0x82563a, 0x6c5444, 0x98623c][v], hide = [0xf2e4c6, 0xeeddc0, 0xf4e8d0][v], vio = [0x7a5cf0, 0x9a58e0, 0x5c74ec][v], ink = [0xd8563a, 0xe0a030, 0x4a78a0, 0x6e9a4a, 0x8a62b8, 0xd87890], cream = 0xf2e6cc, S = up(f, SKIN);
  soil(f, [[0, -0.12, 0.84], [-0.62, 0.62, 0.32], [0.62, 0.62, 0.32]], 0xb09a78, 2501);
  { const n = 9; for (let i = 0; i < n; i++) { const a = -0.62 + (i / n) * 1.24, b = -0.62 + ((i + 1) / n) * 1.24; facet(f, [at(a, 0.74, 0.012), at(a, 1.06, 0.012), at(b, 1.06, 0.012), at(b, 0.74, 0.012)], i % 2 ? 0xdcc49a : 0xc8a878, true); } }

  // le fût, ses deux bagues de tapa, le pied percé d'arches allumées
  barrel(f, 24, wood, [[0.7, 0], [0.7, 0.05], [0.625, 0.1], [0.625, 0.27], [0.665, 0.42], [R, 0.66]]); for (const [y, h, r] of [[0.25, 0.032, 0.632]]) { f.add(new THREE.CylinderGeometry(r + 0.008, r, h, 24, 1, true), 0, y + h / 2, CZ, cream); for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * PI * 2, g = up(f.sub(...([at(a, r + 0.007, 0)[0], at(a, r + 0.007, 0)[2]] as [number, number]), a), y); facet(g, [[-0.05, 0.004, 0.002], [0.05, 0.004, 0.002], [0, 0.029, 0.003]], P0.tapaBrown, true); } }
  for (let i = 1; i < 14; i++) { const a = (i / 14) * PI * 2, q = at(a, 0.629, 0), g = up(f.sub(q[0], q[2], a), 0.1); g.add(new THREE.CircleGeometry(0.066, 8, 0, PI).scale(1, 1.55, 1), 0, 0.012, 0.002, dark(wood, 0.6)); g.add(new THREE.CircleGeometry(0.05, 8, 0, PI).scale(1, 1.6, 1), 0, 0.012, 0.006, 0xffd890, true); }
  f.add(new THREE.TorusGeometry(0.703, 0.007, 3, 28).rotateX(PI / 2), 0, 0.052, CZ, P5.neon, 'neon');
  // la porte : l'arche, le rideau de lumière, les deux poteaux
  { const q = at(0, 0.63, 0), g = f.sub(0, q[2]); g.add(new THREE.CircleGeometry(0.15, 10, 0, PI).scale(1, 1.05, 1), 0, 0.2, 0.045, P1.carved); g.box(0.3, 0.2, 0.04, 0, 0, 0.026, P1.carved); g.add(new THREE.CircleGeometry(0.115, 10, 0, PI).scale(1, 1.05, 1), 0, 0.2, 0.049, vio, 'neon'); g.plate(0.23, 0.2, 0.006, 0, 0, 0.047, vio, 'neon'); for (let k = 0; k < 7; k++) g.plate(0.007, 0.2 + 0.1 * Math.cos((k - 3) * 0.42), 0.004, -0.09 + k * 0.03, 0.0, 0.052, dark(vio, 0.45)); for (const s of [-1, 1]) { g.wall(0.02, 0.024, 0.36, 6, s * 0.18, 0, 0.06, P1.carved); g.cone(0.024, 0.04, 5, s * 0.18, 0.36, 0.06, 0xd8b080); g.wall(0.024, 0.024, 0.02, 6, s * 0.18, 0.24, 0.06, P2.lashRed); } g.box(0.34, 0.018, 0.12, 0, 0, 0.08, P1.coral); }
  // la peau, son cercle, les cordes en dents de scie
  skin(f, 28, hide); f.add(new THREE.TorusGeometry(R + 0.03, 0.013, 4, 28).rotateX(PI / 2), 0, SKIN - 0.062, CZ, P2.lashBlack); { const n = 22; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, h = PI / n; for (const s of [-1, 1]) f.tube(at(a, R + 0.034, SKIN - 0.066), at(a + s * h, 0.668, 0.33), 0.0075, s > 0 ? P2.lashRed : P2.lashBlack, false, 3); f.ball(0.015, ...at(a + h, 0.672, 0.322), 0xd8b080); } f.add(new THREE.TorusGeometry(0.662, 0.011, 3, 28).rotateX(PI / 2), 0, 0.322, CZ, P2.lashBlack); }
  for (const r of [0.2, 0.46]) f.add(new THREE.RingGeometry(r, r + 0.012, 28).rotateX(-PI / 2), 0, SKIN + 0.004, CZ, vio, 'neon');

  // les colonnes de son, au bord de la peau
  { const n = 23; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = 1.72 + t * (PI * 2 - 3.44), h = 0.06 + 0.27 * Math.pow(Math.abs(Math.sin(t * 9.4 + 0.5) * Math.cos(t * 3.1 - 1.3)), 0.8) + H(i, 21) * 0.05, q = at(a, R - 0.05, SKIN); f.shell('b', 0.055, h, 0.014, q[0], q[1], q[2], i % 3 ? vio : dark(vio, 0.7), 'neon', 0, a); f.shell('bd', 0.055, 0.012, 0.014, q[0], q[1] + h + 0.016, q[2], P5.neon2, 'neon', 0, a); } }

  // la ronde des danseurs (elle tourne) : un pas, un rond ; celui du milieu a sauté
  { const pv = f.w(0, SKIN, CZ), T = f.on(K.turn(pv, [0, 1, 0], 0.32), pv), k = still(K); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2, q = at(a, 0.35, 0), hop = i % 2 ? 0.045 : 0; ripple(T, q[0], q[2], i % 2 ? 0.075 : 0.055, i % 2 ? vio : P5.neon); folk(k, up(T, SKIN + 0.006 + hop), q[0], q[2], a + PI / 2, ink[(i * 5) % 6], { skirt: i % 2 ? 0xd8b868 : ink[(i * 5 + 2) % 6], long: i % 3 === 0, step: 0.05, L: [-0.07, 0.2, 0.02], R: i % 2 ? [0.07, 0.2, 0.02] : [0.08, 0.11, 0.03] }); } }
  ripple(f, 0, CZ, 0.13, vio); folk(K, up(S, 0.13), 0, CZ, 0.25, ink[0], { skirt: 0xd8b868, legs: 0x8a5a3c, step: 0.06, L: [-0.085, 0.19, 0.02], R: [0.085, 0.19, 0.02] });
  // les deux vieux qui dansent un slow sur le bord, à leur rythme ; le petit couché, l'oreille contre la peau
  { const q = at(0.62, 0.59, 0), g = S.sub(q[0], q[2], 0.9); folk(K, g, -0.028, 0, PI / 2, NIGHT, { hair: 0xe8e4dc, L: [-0.02, 0.12, 0.055], R: [0.035, 0.1, 0.05] }); folk(K, g, 0.034, 0, -PI / 2, ink[5], { hair: 0xe8e4dc, long: true, skirt: ink[5], L: [-0.03, 0.13, 0.05], R: [0.03, 0.13, 0.05] }); }
  { const q = at(-0.35, 0.59, 0); tilted(S, q[0] - 0.08, 0.03, q[2], 0.2, -PI / 2, (g) => folk(still(K), g.sub(0, 0, -PI / 2, 0.74), 0, 0, 0, ink[3], { L: [-0.05, 0.19, 0.03], R: [0.04, 0.08, 0.04] })); }
  // l'escalier qui monte au bord, ceux qui l'empruntent
  { const n = 10, P = (i: number, r: number, d = 0): V3 => at(-1.0 - i * 0.105, r, 0.066 * (i + 1) + d); for (let i = 0; i < n; i++) { const q = P(i, 0.8), a = -1.0 - i * 0.105; f.shell('b', 0.095, 0.018, 0.13, q[0], q[1] - 0.018, q[2], i % 2 ? 0xb48a58 : 0xc49c68, false, 0, a); if (i % 2) f.wall(0.008, 0.01, q[1] - 0.018, 4, ...([P(i, 0.85)[0], 0, P(i, 0.85)[2]] as V3), P1.carvedD); if (i % 3 === 0) f.tube([P(i, 0.86)[0], q[1], P(i, 0.86)[2]], [P(i, 0.86)[0], q[1] + 0.11, P(i, 0.86)[2]], 0.005, P0.bamboo, false, 3); } for (let i = 0; i < 9; i += 3) f.tube(P(i, 0.86, 0.105), P(i + 3, 0.86, 0.105), 0.005, P0.bamboo, false, 3); for (const [i, c] of [[2, 2], [6, 1]]) { const q = P(i, 0.79); folk(K, up(f, q[1]), q[0], q[2], -1.0 - i * 0.105 - PI / 2, ink[c], { step: 0.05, hat: c === 1 ? 'brim' : undefined, L: [-0.05, 0.12, 0.05], R: [0.04, 0.09, 0.03] }); } }

  // le bébé dans son hamac, noué au poteau de la porte ; sa mère fait « chut » à tout le monde
  { const a: V3 = [-0.2, 0.27, 0.535], b: V3 = [-0.59, 0.29, 0.6], B = f.w((a[0] + b[0]) / 2, 0.29, (a[2] + b[2]) / 2), T = f.on(K.sway(B, [b[0] - a[0], 0, b[2] - a[2]], 0.22, 0.9), B); f.wall(0.012, 0.015, 0.29, 5, b[0] - 0.01, 0, b[2], P1.carved); const m = (t: number, s: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * 0.13 + Math.abs(s) * 0.05 * Math.sin(t * PI), a[2] + (b[2] - a[2]) * t + s * 0.08 * Math.sin(t * PI)]; for (let i = 0; i < 6; i++) { const t = i / 6, u = (i + 1) / 6; for (const s of [-1, 1]) facet(T, [m(t, 0), m(u, 0), m(u, s), m(t, s)], i % 2 ? 0xe8b838 : cream, true); } const c = m(0.5, 0), e = m(0.32, 0); T.ball(0.042, c[0] + 0.015, c[1] + 0.036, c[2], 0x9cc0d8, false, 1.5, 0.75, 1); T.ball(0.028, e[0], e[1] + 0.042, e[2], 0xa86c48); T.ball(0.023, e[0] - 0.009, e[1] + 0.053, e[2] - 0.003, 0x26201c); for (let k = 0; k < 2; k++) { const s = 0.013 + k * 0.006, g = up(f, 0.29 + k * 0.05).sub(e[0] + 0.02 + k * 0.018, e[2] + 0.03, 0.2); for (const [x, y, w, rz] of [[0, 0, 2, 0], [0, 2, 2, 0], [0, 1, 2.4, 0.8]]) g.box(w * s, 0.0045, 0.004, x, y * s, 0, 0xffffff, false, rz); }
    folk(K, f, -0.25, 0.8, 0.3, ink[4], { long: true, skirt: ink[4], L: [-0.06, 0.09, 0.04], R: [0.008, 0.172, 0.055] }); }

  // les deux tambourinaires des coins, déchaînés
  for (const s of [-1, 1]) { const x = s * 0.76, z = 0.66; drum(f, x, z, 0.075, 0.13, wood); drum(f, x + s * 0.13, z - 0.08, 0.05, 0.1, dark(wood, 1.3)); const g = f.sub(x, z - 0.14, 0); folk(K, g, 0, 0, 0, s > 0 ? ink[1] : ink[2], { skirt: 0xd8b868, L: [-0.05, s > 0 ? 0.23 : 0.14, 0.07], R: [0.05, s > 0 ? 0.14 : 0.23, 0.07], work: { s: 1, amp: 0.7, freq: 5 } }); for (const [e, y] of [[-1, s > 0 ? 0.23 : 0.14], [1, s > 0 ? 0.14 : 0.23]]) { g.tube([e * 0.05, y, 0.07], [e * 0.035, y + 0.02, 0.15], 0.005, P0.bamboo, false, 3); g.ball(0.013, e * 0.034, y + 0.021, 0.155, cream); } }
  // tout ce qui décolle au pied : la marchande et ses fruits, la poule, le cochon, le chapeau de celui qui passe
  { const g = f.sub(0.45, 0.7, -0.1); g.shell('b', 0.2, 0.09, 0.09, 0, 0, 0, P4.glulam); g.box(0.22, 0.01, 0.11, 0, 0.09, 0, cream); for (let k = 0; k < 7; k++) g.ball(0.016, -0.08 + (k % 5) * 0.04, 0.145 + H(k, 31) * 0.1, (H(k, 32) - 0.5) * 0.07, [0xe0a030, 0xd8563a, 0x86b84a][k % 3]); folk(K, g, 0, -0.09, 0, ink[3], { apron: cream, long: true, L: [-0.06, 0.19, 0.05], R: [0.06, 0.19, 0.05] }); }
  hen(up(f, 0.11), -0.52, 0.86, 0.9, 0xb0603a); for (const [x, y, z] of [[-0.55, 0.08, 0.84], [-0.48, 0.2, 0.83], [-0.56, 0.17, 0.89]]) f.box(0.02, 0.003, 0.007, x, y, z, 0xd8a070, false, 0.5, x * 9); pig(f, 0.84, 0.075, 0.24, -1.9, 0x4a3c36, 0.85); tilted(f, 0.66, 0.13, 0.86, 0.5, 0.35, (g) => basket(g, 0, 0, 0, 0.035, 0xe0a030));
  // le voisin en chemise de nuit, qui tape au balai
  { const q = at(1.25, 0.86, 0), g = f.sub(q[0], q[2], 1.25 + PI); folk(K, g, 0, 0, 0, 0xe8ecf0, { skirt: 0xe8ecf0, hair: 0xe8e4dc, beard: [0xe8e4dc, 0.03], L: [-0.03, 0.12, 0.07], R: [0.04, 0.16, 0.06] }); g.cone(0.024, 0.07, 6, 0, 0.195, -0.004, 0x4a78a0); g.ball(0.011, 0.012, 0.268, -0.008, cream); g.tube([-0.05, 0.07, 0.03], [0.04, 0.28, 0.13], 0.006, P0.bamboo, false, 4); tilted(g, 0.04, 0.27, 0.13, 0, 0.0, (h) => h.cone(0.03, 0.06, 6, 0, 0.0, 0, 0xc8a050)); for (const [x, y, rz] of [[-0.02, 0.38, 0.5], [0.05, 0.4, 0], [0.11, 0.37, -0.5]]) g.box(0.006, 0.035, 0.004, x, y, 0.14, 0xffffff, false, rz); }
  { const q = at(2.35, 0.86, 0); kid(K, f, q[0], q[2], 2.35, ink[5], { L: [-0.028, 0.17, 0.0], R: [0.028, 0.17, 0.0] }); folk(K, f, q[0] - 0.1, q[2] - 0.05, 2.7, cloth(5, 2), { L: [-0.03, 0.165, 0.0], R: [0.03, 0.165, 0.0] }); }
  for (const [x, z, h, s, r] of [[-0.8, -0.82, 1.0, 2511, 0.7], [0.82, -0.82, 0.82, 2512, -0.7]]) cocotier(f, x, z, h, s, { lean: 0.09, ry: r, crown: 0.2 }); for (const [x, z] of [[-0.9, 0.86], [0.9, 0.86]]) lamp5(f, x, z, 0.3); for (const [x, z, s] of [[-0.92, 0.32, 0.09], [0.93, -0.4, 0.09], [0.1, -0.94, 0.08], [-0.93, -0.5, 0.08]]) fern(f, x, z, s, 2520 + x * 9, 0x6fae4e);

  if (!K.far) return;
  const Q = new Lean(K.far()); barrel(Q, 14, wood, [[0.7, 0], [0.625, 0.1], [0.665, 0.42], [R, 0.66]]); skin(Q, 14, hide); Q.add(new THREE.TorusGeometry(0.703, 0.009, 3, 12).rotateX(PI / 2), 0, 0.052, CZ, P5.neon, 'neon'); Q.add(new THREE.CylinderGeometry(0.642, 0.634, 0.034, 14, 1, true), 0, 0.266, CZ, cream);
  for (let i = 1; i < 14; i += 2) { const a = (i / 14) * PI * 2, q = at(a, 0.632, 0); up(Q.sub(q[0], q[2], a), 0.11).plate(0.1, 0.09, 0.012, 0, 0, 0, 0xffd890, true); } { const q = at(0, 0.63, 0); Q.box(0.36, 0.33, 0.05, 0, 0, q[2] + 0.03, P1.carved); Q.plate(0.22, 0.28, 0.008, 0, 0, q[2] + 0.057, vio, 'neon'); }
  { const n = 14; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, h = PI / n; for (const s of [-1, 1]) Q.tube(at(a, R + 0.034, SKIN - 0.066), at(a + s * h, 0.672, 0.33), 0.009, s > 0 ? P2.lashRed : P2.lashBlack, false, 3); } }
  { const n = 13; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = 1.72 + t * (PI * 2 - 3.44), h = 0.07 + 0.27 * Math.pow(Math.abs(Math.sin(t * 9.4 + 0.5) * Math.cos(t * 3.1 - 1.3)), 0.8), q = at(a, R - 0.05, SKIN); Q.shell('b', 0.08, h, 0.02, q[0], q[1], q[2], i % 3 ? vio : dark(vio, 0.7), 'neon', 0, a); } } Q.add(new THREE.RingGeometry(0.09, 0.13, 8).rotateX(-PI / 2), 0, SKIN + 0.006, CZ, vio, 'neon'); Q.box(0.06, 0.19, 0.05, 0, SKIN + 0.13, CZ, ink[0]);
  for (const s of [-1, 1]) { Q.wall(0.075, 0.062, 0.13, 6, s * 0.76, 0, 0.66, wood); Q.shell('b', 0.055, 0.19, 0.045, s * 0.76, 0, 0.52, s > 0 ? ink[1] : ink[2]); } Q.box(0.2, 0.1, 0.1, 0.45, 0, 0.7, P4.glulam); Q.shell('b', 0.055, 0.19, 0.045, 0.45, 0, 0.61, ink[3]); Q.shell('b', 0.06, 0.19, 0.05, -0.3, 0, 0.74, ink[4]); { const q = at(1.25, 0.86, 0); Q.shell('b', 0.055, 0.24, 0.045, q[0], 0, q[2], 0xe8ecf0); } for (let i = 0; i < 10; i += 2) { const a = -1.0 - i * 0.105, q = at(a, 0.8, 0.066 * (i + 1)); Q.box(0.17, 0.03, 0.13, q[0], q[1] - 0.03, q[2], 0xb48a58, false, 0, a); }
  for (const [x, z, h, s, r] of [[-0.8, -0.8, 1.0, 2511, 0.7], [0.8, -0.8, 0.82, 2512, -0.7]]) cocotier(Q, x, z, h, s, { lean: 0.05, ry: r, crown: 0.17, far: true });
}

export const MODELS: MahinaMaquettes = { theater: { size: 2, ages: { 5: bigDrum } } };
