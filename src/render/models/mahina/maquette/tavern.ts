import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import { Parts, type Glow } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { P0, P1, P2, P4, P5, cloth, dark } from '../kit';
import { facet, fern, gourd, lash, soup, up } from '../pieces';
import { NIGHT, disc, half, kid, lamp5, rope } from './frontForge';

/**
 * Le bar à hologrammes des Mahina (1 × 1) façon maquette (lot 12g, 24 déc. 2026), âge 5 : la grand-mère trop grande.
 * L'héritier du fale du kava. On boit le kava en cercle, assis autour du bol, et les cousins des autres îles sont là aussi, en
 * lumière violette. Aujourd'hui l'appareil est mal réglé : la grand-mère a dépassé du toit, elle le porte en chapeau, sans se
 * fâcher, et en profite pour pincer la joue du plus grand de ses petits-fils. Un cousin, lui, tient sur un tabouret.
 * Le technicien cherche le bon bouton ; dans le cercle, personne ne s'interrompt
 */
const PI = Math.PI, Y = 0.07, C: V3 = [0, 0.95, -0.2], TILT = 0.62, RR = 0.34, HD: V3 = [0, 0.755, -0.19];
/** Un point du toit basculé : l'angle `a` (0 : devant), le rayon `r`, la hauteur `h` au-dessus du bord */
const roofAt = (a: number, r: number, h = 0): V3 => { const x = Math.cos(a) * r, c = Math.cos(TILT), s = Math.sin(TILT); return [C[0] - Math.sin(a) * r, C[1] + x * s + h * c, C[2] + x * c - h * s]; };

/** Cousin de lumière, assis en tailleur sur son rond, à l'échelle `s` ; `cut` : l'image saute, le haut n'est plus sur le bas */
function ghost(f: Lean, x: number, y: number, z: number, ry: number, s: number, H: number[], o: { cut?: number; up?: boolean } = {}) {
  const g = up(f, y).sub(x, z, ry, s), [a, b, c, d] = H, k = o.cut ?? 0; g.wall(0.058, 0.05, 0.008, 9, 0, 0, 0.012, P5.shell); g.add(new THREE.TorusGeometry(0.055, 0.004, 3, 10).rotateX(PI / 2), 0, 0.01, 0.012, P5.neon, 'neon');
  g.box(0.1, 0.03, 0.05, 0, 0.014, 0.02, b, 'neon'); g.box(0.05, 0.026, 0.046, 0, 0.016, 0.045, dark(b, 0.86), 'neon'); g.box(0.056, 0.075, 0.036, k, 0.046, 0, b, 'neon'); g.box(0.04, 0.044, 0.038, k, 0.124, 0.002, a, 'neon'); g.box(0.044, 0.02, 0.042, k, 0.158, -0.002, c, 'neon'); g.box(0.044, 0.05, 0.012, k, 0.125, -0.02, c, 'neon'); for (const e of [-1, 1]) { g.box(0.006, 0.006, 0.003, k + e * 0.01, 0.148, 0.021, d, 'neon'); const h: V3 = o.up ? [k + e * 0.075, 0.19, 0.02] : [k + e * 0.03, 0.06, 0.06]; g.tube([k + e * 0.03, 0.112, 0], h, 0.009, a, 'neon', 4); } if (k) for (const [yy, w] of [[0.046, 0.09], [0.09, 0.07], [0.125, 0.06]]) g.box(w, 0.004, 0.05, k * 1.4, yy, 0, P5.neon, 'neon');
}

/** La grand-mère de lumière, à la mauvaise taille : une main tient le toit, l'autre pince une joue */
function granny(f: Lean, [skin, dress, hair, ink]: number[]) {
  // la grand-mère de lumière : la jupe étalée, le corsage, le collier de graines, les bras ; elle est assise dans le cercle, au fond
  const S = (r: number, x: number, yy: number, z: number, c: number, sx: number, sy: number, sz: number, a = 10, b = 6) => f.add(new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz), x, yy, z, c, 'neon');
  S(0.2, 0, 0.125, -0.2, dress, 1.42, 0.44, 1.02, 12, 5); for (const s of [-1, 1]) S(0.1, s * 0.15, 0.135, -0.07, dark(dress, 1.1), 1.2, 0.62, 0.9, 8, 5);
  S(0.19, 0, 0.34, -0.21, dress, 1.02, 1.12, 0.84, 12, 8); S(0.125, 0, 0.51, -0.22, dress, 1.36, 0.62, 0.9);
  { const n = 9, A: number[] = [], q = (a: number, r: number, yy: number): V3 => [Math.sin(a) * r, yy, -0.215 + Math.cos(a) * r * 0.8]; for (let i = 0; i < n; i++) { const a = -2.3 + (i / n) * 4.6, b = -2.3 + ((i + 1) / n) * 4.6, m = (a + b) / 2, d = 0.4 - 0.06 * Math.cos(m); A.push(...q(a, 0.2, 0.46), ...q(b, 0.2, 0.46), ...q(b, 0.1, 0.585), ...q(a, 0.2, 0.46), ...q(b, 0.1, 0.585), ...q(a, 0.1, 0.585), ...q(a, 0.2, 0.46), ...q(m, 0.216, d), ...q(b, 0.2, 0.46)); } soup(f, A, 0, 0, 0, hair, 'neon'); }
  for (const [a, yy, r] of [[-0.75, 0.3, 0.198], [0.1, 0.27, 0.198], [0.8, 0.33, 0.2], [-0.25, 0.36, 0.2], [0.5, 0.22, 0.19]]) { const g = up(f.sub(Math.sin(a) * r, -0.21 + Math.cos(a) * r * 0.82, a), yy); for (let k = 0; k < 5; k++) { const t = (k / 5) * PI * 2; facet(g, [[0, 0, 0], [Math.cos(t - 0.4) * 0.03, Math.sin(t - 0.4) * 0.03, 0], [Math.cos(t + 0.4) * 0.03, Math.sin(t + 0.4) * 0.03, 0]], skin, true, 'neon'); } } f.add(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8, 1, true), 0, 0.6, -0.21, skin, 'neon');
  for (let k = 0; k < 7; k++) { const a = -1.2 + k * 0.4; f.ball(0.017, Math.sin(a) * 0.12, 0.53 - Math.cos(a) * 0.05, -0.215 + Math.cos(a) * 0.15, k % 2 ? hair : skin, 'neon'); } for (const [yy, r] of [[0.21, 0.165], [0.405, 0.19]]) f.add(new THREE.TorusGeometry(r, 0.0045, 3, 14).rotateX(PI / 2).scale(1, 1, 0.82), 0, yy, -0.21, P5.neon, 'neon');
  // sa tête : les cheveux blancs, les lunettes rondes, les yeux plissés, le sourire
  S(0.135, HD[0], HD[1], HD[2], skin, 0.96, 1.04, 0.94, 12, 8); S(0.142, HD[0], HD[1] + 0.022, HD[2] - 0.028, hair, 1.02, 1.0, 0.94, 12, 7); for (const s of [-1, 1]) { S(0.036, s * 0.13, HD[1] - 0.02, HD[2], skin, 0.5, 1, 0.7, 6, 4); f.ball(0.013, s * 0.137, HD[1] - 0.062, HD[2] + 0.005, P5.neon2, 'neon'); }
  { const g = up(f, HD[1]).sub(HD[0], HD[2]), z = 0.118; for (const s of [-1, 1]) { g.add(new THREE.TorusGeometry(0.037, 0.005, 3, 12), s * 0.047, 0.004, z + 0.006, P5.neon2, 'neon'); g.tube([s * 0.084, 0.008, z + 0.004], [s * 0.128, 0.01, z - 0.1], 0.004, P5.neon2, 'neon', 3); const e: V3[] = [[s * 0.026, 0.0, z + 0.002], [s * 0.046, 0.013, z + 0.002], [s * 0.067, 0.0, z - 0.004]]; g.tube(e[0], e[1], 0.0045, ink, 'neon', 3); g.tube(e[1], e[2], 0.0045, ink, 'neon', 3); g.add(new THREE.CircleGeometry(0.017, 7).rotateY(s * 0.5), s * 0.074, -0.042, z - 0.016, dark(0xf0a0e0, 1), 'neon'); } g.box(0.02, 0.005, 0.005, 0, 0.004, z + 0.008, P5.neon2, 'neon'); g.add(new THREE.OctahedronGeometry(0.02).scale(0.8, 1, 0.8), 0, -0.022, z + 0.008, dark(skin, 0.9), 'neon'); const m: V3[] = [[-0.044, -0.056, z - 0.006], [-0.022, -0.073, z - 0.002], [0.022, -0.073, z - 0.002], [0.044, -0.056, z - 0.006]]; for (let i = 0; i < 3; i++) g.tube(m[i], m[i + 1], 0.005, ink, 'neon', 3); }
  const limb = (P: V3[], r: number[]) => { for (let i = 0; i + 1 < P.length; i++) { f.tube(P[i], P[i + 1], r[i], i ? skin : dress, 'neon', 6); f.ball(r[i] * 1.05, ...P[i + 1], skin, 'neon'); } };
  // une main au bord du chapeau, l'autre qui pince une joue
  { const e = roofAt(1.15, RR + 0.01), h: V3 = [e[0] - 0.012, e[1] - 0.012, e[2] + 0.012]; limb([[-0.12, 0.52, -0.2], [-0.3, 0.62, -0.1], h], [0.044, 0.032]); for (let k = 0; k < 4; k++) f.tube(h, [h[0] + 0.045 - k * 0.012, h[1] + 0.03, h[2] - 0.035 + k * 0.022], 0.009, skin, 'neon', 4); }
  const CH: V3 = [0.305, 0.236, 0.03]; limb([[0.12, 0.52, -0.2], [0.33, 0.43, -0.15], [0.35, 0.3, -0.02]], [0.044, 0.032]); f.tube([0.35, 0.3, -0.02], [CH[0] + 0.024, CH[1] + 0.008, CH[2] + 0.006], 0.01, skin, 'neon', 4); f.tube([0.35, 0.3, -0.02], [CH[0] + 0.016, CH[1] - 0.018, CH[2] + 0.014], 0.01, skin, 'neon', 4); for (let k = 0; k < 3; k++) f.tube([0.355, 0.3, -0.02], [0.385 + k * 0.004, 0.275 - k * 0.012, 0.02 - k * 0.018], 0.009, skin, 'neon', 4);
}
/** Le toit du fale : trois rangs de chaume, les ligatures, les chevrons dessous */
function thatchHat(g: Lean, thatch: number) {
  g.wall(0.235, RR, 0.09, 14, 0, 0, 0, thatch); g.wall(0.245, 0.245, 0.01, 14, 0, 0.083, 0, dark(thatch, 0.72)); g.wall(0.125, 0.245, 0.1, 14, 0, 0.09, 0, dark(thatch, 1.1)); g.wall(0.14, 0.14, 0.01, 12, 0, 0.183, 0, dark(thatch, 0.72)); g.cone(0.135, 0.12, 12, 0, 0.19, 0, thatch); g.wall(0.016, 0.03, 0.05, 6, 0, 0.29, 0, P2.lashBlack); g.ball(0.018, 0, 0.345, 0, P5.neon2, true); g.wall(RR + 0.004, RR + 0.004, 0.018, 14, 0, -0.012, 0, P2.lashBlack);
  const n = 14, I: number[] = [], J: number[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, b = ((i + 1) / n) * PI * 2, q = (t: number, r: number, h: number): V3 => [Math.cos(t) * r, h, Math.sin(t) * r]; (i % 2 ? I : J).push(...q(a, RR, -0.01), ...q(b, RR, -0.01), ...q(b, 0.1, 0.17), ...q(a, RR, -0.01), ...q(b, 0.1, 0.17), ...q(a, 0.1, 0.17)); } soup(g, I, 0, 0, 0, 0x9a7440); soup(g, J, 0, 0, 0, 0x8a6638);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; g.tube([Math.cos(a) * (RR - 0.01), -0.016, Math.sin(a) * (RR - 0.01)], [Math.cos(a) * 0.12, 0.14, Math.sin(a) * 0.12], 0.009, P1.carved, false, 4); }
}
/**
 * Les Septi reprennent ce dessin, à leurs couleurs, pour leur maison des conteurs (`septiKin`), avec un budget de 3 000 triangles.
 * `Parts` y remplace le néon violet des Mahina : c'est à cela qu'on les reconnaît. Chez eux le fale garde son toit et l'appareil
 * est bien réglé : le cercle et ses cousins de lumière, sans la grand-mère
 */
function atSeptis() { const q = new Parts(), c = new THREE.Color(P5.neon); q.box(1, 1, 1, 0, 0, 0, P5.neon); const a = q.body[0].attributes.color; return Math.abs(a.getX(0) - c.r) + Math.abs(a.getZ(0) - c.b) > 0.01; }

function tooBig(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), sep = atSeptis(), G = sep ? [0xe8b040, 0xb07c1c, 0xf0c45a, 0x4a2a10] : [[0x7c6ad6, 0x4a389c, 0xa99ae6, 0x150e3a], [0x9a72d6, 0x65368c, 0xc0a0e4, 0x1c0a34], [0x6c80d6, 0x36469c, 0x9aace6, 0x0c1238]][v], [skin, dress, hair, ink] = G, thatch = [0xcaa25a, 0xb88a50, 0xd6b46a][v], col = [0xd8563a, 0xe0a030, 0x4a78a0, 0x6e9a4a, 0xb0603a], cream = 0xf2e6cc, y = up(f, Y);
  // l'assise de basalte, la natte en rayons, la marche
  f.cyl(0.455, 0.485, 0.05, 14, 0, 0, 0, P0.basaltL); f.cyl(0.44, 0.44, 0.02, 14, 0, 0.05, 0, P4.glulam); { const A: number[] = [], B: number[] = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * PI * 2, b = ((i + 1) / 20) * PI * 2; for (const [r0, r1, e] of [[0, 0.2, 0], [0.2, 0.31, 1], [0.31, 0.42, 0]] as [number, number, number][]) { const Q = (i + e) % 2 ? A : B, q = (t: number, r: number): V3 => [Math.sin(t) * r, 0.0715, Math.cos(t) * r]; if (r0) Q.push(...q(a, r0), ...q(b, r1), ...q(b, r0), ...q(a, r0), ...q(a, r1), ...q(b, r1)); else Q.push(0, 0.0715, 0, ...q(a, r1), ...q(b, r1)); } } soup(f, A, 0, 0, 0, 0xd8b878); soup(f, B, 0, 0, 0, 0xc49c60); }
  f.add(new THREE.TorusGeometry(0.444, 0.006, 3, 20).rotateX(PI / 2), 0, 0.066, 0, P5.neon, 'neon'); f.box(0.18, 0.03, 0.06, 0, 0, 0.468, P1.coral);

  // le bol du kava et sa cordelette à coquillages, tendue vers l'aînée
  { const g = y.sub(0, 0.19); for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2; g.wall(0.01, 0.007, 0.03, 4, Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05, P1.carvedD); } g.wall(0.086, 0.05, 0.035, 12, 0, 0.022, 0, 0x7a4a2a); g.wall(0.087, 0.087, 0.007, 12, 0, 0.055, 0, 0x9a6438); g.add(new THREE.CircleGeometry(0.082, 12).rotateX(-PI / 2), 0, 0.053, 0, 0xb0a084); for (let k = 0; k < 6; k++) { const z = -0.1 - k * 0.022; g.box(0.005, 0.004, 0.022, 0, 0.002, z, P0.sennit); if (k % 2) g.ball(0.008, 0, 0.007, z, 0xfaf4e6); } }
  // le cercle : ceux d'ici et ceux de loin ; on passe la demi-noix, on frappe dans ses mains, on écoute
  const seat = (a: number, r = 0.205): [number, number, number] => [Math.sin(a) * r, 0.19 + Math.cos(a) * r, a + PI];
  { const [x, z, r] = seat(0.72); folk(K, y, x, z, r, col[2], { sit: true, y: 0.012, L: [-0.012, 0.085, 0.075], R: [0.012, 0.085, 0.075] }); } { const [x, z, r] = seat(-0.72); folk(K, y, x, z, r, col[0], { sit: true, y: 0.012, long: true, skirt: col[0], L: [-0.03, 0.09, 0.07], R: [0.035, 0.105, 0.08] }); half(y, x + 0.03, 0.115, z - 0.075, 0.8); }
  { const [x, z, r] = seat(-1.7); folk(K, y, x, z, r, cream, { sit: true, y: 0.012, beard: [0xe8e4dc, 0.04], hair: 0xe8e4dc, L: [-0.04, 0.03, 0.05], R: [0.04, 0.03, 0.05] }); } { const [x, z, r] = seat(1.55), pv = y.w(x, 0, z); ghost(y.on(K.sway(pv, [0, 0, 1], 0.05, 9), pv), x, 0, z, r, 0.95, G, { cut: 0.03 }); } { const [x, z, r] = seat(-2.55, 0.21); ghost(y, x, 0, z, r, 0.95, G, { up: true }); }
  { const x = 0.12, z = 0.03; folk(K, y, x, z, -0.3, col[3], { sit: true, y: 0.012, apron: cream, L: [-0.05, 0.05, 0.09], R: [0.0, 0.05, 0.1] }); }
  // chez les Septi : le toit droit sur ses quatre poteaux, trois lampions, les sandales, et c'est tout
  if (sep) {
    for (const [x, z] of [[-0.36, 0.27], [0.36, 0.27], [-0.36, -0.27], [0.36, -0.27]]) { f.tube([x, 0.05, z], [x, 0.44, z], 0.014, P1.carved, false, 6); lash(f, [x, 0.05, z], [x, 0.44, z], 0.86, 0.017); } thatchHat(up(f, 0.42).sub(0, 0, 0, 1.4), thatch);
    for (const a of [-0.5, 0, 0.5]) { const x = Math.sin(a) * 0.45, z = Math.cos(a) * 0.45; f.tube([x, 0.42, z], [x, 0.35, z], 0.0022, P0.sennit, false, 3); f.add(new THREE.OctahedronGeometry(0.022).scale(0.85, 1.15, 0.85), x, 0.33, z, 0xffdc90, true); }
    for (let k = 0; k < 4; k++) for (const s of [-0.009, 0.009]) f.box(0.012, 0.008, 0.032, -0.37 + k * 0.042 + s, 0.002, 0.445 + k * 0.006, [col[0], 0xc8a060, 0x6a4226, col[3]][k]); gourd(y, -0.1, 0, 0.385, 1.2); return;
  }

  // le toit, basculé en arrière comme un chapeau, et ses lampions (il salue) ; ce qui reste du fale
  granny(f, G);
  const hp = f.w(0, 0.9, -0.2), U = f.on(K.sway(hp, [1, 0, 0.35], 0.055, 1.1), hp);
  tilted(U, C[0], C[1], C[2], -PI / 2, TILT, (g) => thatchHat(g, thatch));
  for (const a of [-1.75, -1.0, -0.36, 0.3, 0.9, 1.75]) { const e = roofAt(a, RR - 0.01, -0.01), d = 0.06 + Math.abs(Math.sin(a * 7)) * 0.03; U.tube(e, [e[0], e[1] - d, e[2]], 0.0022, P0.sennit, false, 3); U.add(new THREE.OctahedronGeometry(0.022).scale(0.85, 1.15, 0.85), e[0], e[1] - d - 0.022, e[2], 0xffdc90, true); }
  { const P: V3[] = [[-0.4, 0.4, 0.17], [0.4, 0.4, 0.17], [-0.4, 0.36, -0.2], [0.41, 0.31, -0.2]]; for (const [x, h, z] of P) { f.tube([x, 0.05, z], [x, h, z], 0.014, P1.carved, false, 6); lash(f, [x, 0.05, z], [x, h, z], 0.86, 0.017); f.cone(0.013, 0.03, 4, x, h, z, 0xd8b080); f.tube([x, h - 0.05, z], [x + (x > 0 ? 0.03 : -0.03), h - 0.13, z + 0.02], 0.0035, P0.sennit, false, 3); } f.tube([-0.4, 0.37, 0.17], [-0.3, 0.44, 0.2], 0.011, P1.carvedD, false, 4); for (const [a, b] of [[P[0], P[2]], [P[1], P[3]]]) { const o = a[0] > 0 ? 0.05 : -0.05, at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t + Math.sin(t * PI) * o, a[1] - 0.03 + (b[1] - a[1]) * t - Math.sin(t * PI) * 0.05, a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < 5; i++) f.tube(at(i / 5), at((i + 1) / 5), 0.0025, P0.tapaBlack, false, 3); for (let i = 1; i < 5; i++) { const q = at(i / 5); f.add(new THREE.OctahedronGeometry(0.014), q[0], q[1] - 0.014, q[2], i % 2 ? 0xffdc90 : P5.neon, i % 2 ? true : 'neon'); } } }

  // le petit-fils pincé, raide comme un poteau, et le petit qui en rit
  folk(K, y, 0.275, 0.035, 0.45, col[1], { L: [-0.036, 0.075, 0.0], R: [0.036, 0.075, 0.0] }); kid(K, y, 0.37, 0.07, -1.2, col[4], { L: [-0.02, 0.1, 0.05], R: [0.04, 0.17, 0.08] });
  // le cousin minuscule sur son tabouret, celui qui tend l'oreille
  { const g = y.sub(0.33, 0.27); g.cyl(0.036, 0.03, 0.012, 8, 0, 0.05, 0, P4.glulam); for (let k = 0; k < 3; k++) g.tube([Math.sin(k * 2.1) * 0.022, 0.05, Math.cos(k * 2.1) * 0.022], [Math.sin(k * 2.1) * 0.034, 0, Math.cos(k * 2.1) * 0.034], 0.005, P1.carved, false, 3); ghost(g, 0, 0.062, 0, 2.6, 0.42, G, { up: true }); folk(K, g, 0.0, -0.09, 0, cloth(5, 1), { sit: true, y: 0.01, hat: 'brim', L: [-0.035, 0.05, 0.05], R: [0.045, 0.165, 0.02] }); }
  // l'appareil : la conque à lentille sur son trépied, trois traits de lumière, le technicien et sa notice
  { const g = y.sub(-0.35, -0.02, 2.2), o: V3 = [0, 0.17, 0]; for (let k = 0; k < 3; k++) g.tube([0, 0.15, 0], [Math.sin(k * 2.1) * 0.05, 0, Math.cos(k * 2.1) * 0.05], 0.006, P5.shellD, false, 4); g.add(new THREE.ConeGeometry(0.05, 0.1, 8, 1, true).rotateX(-PI / 2), ...o, P1.nacre); disc(g, 0, 0.17, 0.05, 0.042, 8, P5.neon, 'neon'); g.add(new THREE.TorusGeometry(0.048, 0.006, 3, 10), 0, 0.17, 0.05, P5.shell); g.box(0.05, 0.036, 0.02, 0, 0.06, 0, NIGHT); for (let k = 0; k < 3; k++) g.box(0.008, 0.008, 0.004, -0.014 + k * 0.014, 0.075, -0.012, [0xffdc90, 0xd8563a, P5.neon][k], 'neon');
    const a: V3 = [-0.35 + Math.sin(2.2) * 0.05, Y + 0.17, -0.02 + Math.cos(2.2) * 0.05]; for (const b of [[-0.17, 0.3, -0.16], [-0.22, 0.12, -0.12], [-0.13, 0.5, -0.17]] as V3[]) f.tube(a, b, 0.0028, P5.neon, 'neon', 3); folk(K, y, -0.375, 0.07, PI - 0.3, 0x4a6a78, { hat: 'cap', apron: 0x2c3a52, L: [-0.05, 0.12, 0.06], R: [0.03, 0.09, 0.075] }); facet(y, [[-0.35, 0.115, 0.1], [-0.3, 0.12, 0.12], [-0.3, 0.17, 0.115], [-0.35, 0.165, 0.095]], 0xf6f2e6, true); }
  // dehors : les sandales rangées, le passant qui salue plus haut que d'habitude, les calebasses, les lampes
  for (let k = 0; k < 5; k++) for (const s of [-0.009, 0.009]) f.box(0.012, 0.008, 0.032, -0.25 + k * 0.042 + s - 0.12, 0.002, 0.445 + k * 0.006, [col[0], 0xc8a060, col[2], 0x6a4226, col[3]][k]); { const g = f.sub(0.25, 0.455, PI + 0.3); folk(K, g, 0, 0, 0, col[2], { L: [-0.035, 0.08, 0.02], R: [0.055, 0.26, 0.03] }); g.cyl(0.034, 0.034, 0.004, 8, 0.055, 0.28, 0.03, P0.thatchL); g.wall(0.016, 0.02, 0.016, 7, 0.055, 0.284, 0.03, P0.thatchL); }
  gourd(y, -0.1, 0, 0.385, 1.2); gourd(y, -0.05, 0, 0.4, 0.95); lamp5(f, 0.45, 0.45, 0.24); lamp5(f, -0.45, 0.45, 0.24); for (const [x, z, s] of [[-0.44, -0.42, 0.07], [0.45, -0.4, 0.07], [0.0, -0.47, 0.06]]) fern(f, x, z, s, 2401 + x * 9, 0x6fae4e); rope(f, [0.41, 0.28, -0.2], [0.26, 0.09, -0.36], 0.02, 0.004, P0.sennit);

  if (!K.far) return;
  const Q = new Lean(K.far()), T = (r: number, x: number, yy: number, z: number, c: number, sx: number, sy: number, sz: number, a = 7, b = 5) => Q.add(new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz), x, yy, z, c, 'neon'); Q.cyl(0.445, 0.485, 0.07, 10, 0, 0, 0, 0xcaa468); Q.add(new THREE.TorusGeometry(0.45, 0.008, 3, 10).rotateX(PI / 2), 0, 0.066, 0, P5.neon, 'neon');
  T(0.2, 0, 0.125, -0.2, dress, 1.42, 0.46, 1.1); T(0.19, 0, 0.34, -0.21, dress, 1.02, 1.12, 0.84, 9, 6); T(0.13, 0, 0.51, -0.21, hair, 1.42, 0.66, 1.0, 8, 4); T(0.05, 0, 0.6, -0.21, skin, 1, 1.2, 1); T(0.135, ...HD, skin, 0.96, 1.04, 0.94, 10, 6); T(0.142, 0, HD[1] + 0.022, HD[2] - 0.028, hair, 1.02, 1, 0.94, 10, 5);
  for (const s of [-1, 1]) { Q.box(0.036, 0.012, 0.008, s * 0.046, HD[1] + 0.002, HD[2] + 0.12, ink, 'neon'); Q.add(new THREE.TorusGeometry(0.037, 0.006, 3, 7), s * 0.047, HD[1] + 0.004, HD[2] + 0.124, P5.neon2, 'neon'); } Q.box(0.06, 0.01, 0.008, 0, HD[1] - 0.066, HD[2] + 0.118, ink, 'neon'); { const e = roofAt(1.15, RR); Q.tube([-0.12, 0.52, -0.2], [-0.3, 0.62, -0.1], 0.044, dress, 'neon', 4); Q.tube([-0.3, 0.62, -0.1], e, 0.032, skin, 'neon', 4); Q.tube([0.12, 0.52, -0.2], [0.33, 0.43, -0.15], 0.044, dress, 'neon', 4); Q.tube([0.33, 0.43, -0.15], [0.33, 0.27, 0.0], 0.03, skin, 'neon', 4); }
  for (const [x, h, z] of [[-0.4, 0.4, 0.17], [0.4, 0.4, 0.17], [-0.4, 0.36, -0.2], [0.41, 0.31, -0.2]]) Q.box(0.026, h - 0.05, 0.026, x, 0.05, z, P1.carved);
  const E = up(Q, Y); E.cyl(0.085, 0.05, 0.055, 7, 0, 0, 0.19, 0x7a4a2a); const body = (a: number, c: number, g: Glow, r = 0.205) => { const [x, z, ry] = seat(a, r); E.sub(x, z, ry).shell('b', 0.075, 0.14, 0.05, 0, 0, 0, c, g); }; body(0.72, col[2], false); body(-0.72, col[0], false); body(-1.7, cream, false); body(-2.55, skin, 'neon', 0.21); E.shell('b', 0.055, 0.19, 0.045, 0.275, 0, 0.035, col[1]); E.shell('b', 0.055, 0.19, 0.045, -0.375, 0, 0.07, 0x4a6a78); E.shell('b', 0.055, 0.13, 0.05, 0.33, 0, 0.18, cloth(5, 1)); Q.shell('b', 0.055, 0.19, 0.045, 0.25, 0, 0.455, col[2]);
}

export const MODELS: MahinaMaquettes = { tavern: { size: 1, ages: { 5: tooBig } } };
