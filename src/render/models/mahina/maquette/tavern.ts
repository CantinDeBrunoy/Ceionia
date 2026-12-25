import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import { Parts, type Glow } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk } from '../../../barber';
import { tilted } from '../../../stable';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { carvedPost, facet, fern, gourd, lash, palmRoof, pig, smokeAt, soup, tapaBand, torch, up } from '../pieces';
import { BLACK, LIT, NIGHT, disc, gasLamp, half, kid, lamp5, rope, still } from './frontForge';
import { dot, elder } from './temple';

/**
 * La taverne des Mahina (1 × 1) façon maquette. On y écoute, le bol de kava au milieu du cercle.
 * - Âge 2 (lot 13h, 24 déc. 2026), le fare des conteurs et le lézard de fumée : le conteur en est au grand lézard de la légende, et la
 *   fumée du foyer l'a pris au mot. Il sort par le toit et se penche sur le cercle ; seul le plus petit n'a pas peur.
 * - Âge 3, le fale du kava et les perroquets conteurs : ils ont tout entendu depuis cinquante ans, le toit en est couvert. Quand le
 *   vieux conteur cherche un mot, ils finissent la phrase.
 * - Âge 4, la nasse à téléphones : ici on se parle, tous les téléphones sonnent dans une grande nasse, au bout d'une canne qui plie.
 *   La grand-mère a gardé le sien sous sa natte.
 * Chez les Septi (`atSeptis`), chacun est dessiné en plus simple, sous 3 000 triangles.
 *
 * Le bar à hologrammes (lot 12g, 24 déc. 2026), âge 5 : la grand-mère trop grande.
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

// ---------- L'Âge des Grands Voyages : le lézard de fumée ----------

/** Le fare des conteurs : sa place, le cap du lézard (`ALONG`), la hauteur de la terrasse */
const FC: [number, number] = [0.14, -0.15], ALONG: [number, number] = [-0.75, 0.66], T2 = 0.04;
/** Un point du lézard : `s` le long de son cap depuis le milieu du toit, `w` de côté, la hauteur `y` */
const liz = (s: number, y: number, w = 0): V3 => [FC[0] + ALONG[0] * s + ALONG[1] * w, y, FC[1] + ALONG[1] * s - ALONG[0] * w];
/** Son dos, du trou de fumée à la nuque : [s, y, rayon] */
const SPINE: [number, number, number][] = [[0, 0.5, 0.02], [-0.045, 0.57, 0.045], [-0.06, 0.67, 0.064], [-0.03, 0.78, 0.076], [0.06, 0.85, 0.08], [0.16, 0.845, 0.074], [0.245, 0.77, 0.063], [0.29, 0.66, 0.052], [0.315, 0.55, 0.045], [0.355, 0.46, 0.042], [0.42, 0.415, 0.047]];

/** Le lézard de la légende, tout en fumée : `n` tronçons à `seg` pans, le ventre éclairé par le feu */
function smokeLizard(f: Lean, n: number, seg: number, tone: number, full = true) {
  const at = new THREE.CatmullRomCurve3(SPINE.map(([s, y]) => new THREE.Vector3(...liz(s, y))), false, 'centripetal'), rad = (t: number) => { const u = t * (SPINE.length - 1), i = Math.min(SPINE.length - 2, Math.floor(u)); return SPINE[i][2] + (SPINE[i + 1][2] - SPINE[i][2]) * (u - i); };
  const side = new THREE.Vector3(ALONG[1], 0, -ALONG[0]), R: V3[][] = [], back: V3[] = [], bins = new Map<string, number[]>(), put = (c: number, g: Glow, ...P: V3[]) => { const k = `${c}|${g}`, q = bins.get(k) ?? []; bins.set(k, q); for (const v of P) q.push(...v); };
  for (let i = 0; i <= n; i++) { const t = i / n, q = at.getPoint(t), d = at.getTangent(t), u = new THREE.Vector3().crossVectors(d, side).normalize(), r = rad(t); R.push(Array.from({ length: seg }, (_, j): V3 => { const a = ((j + 0.5) / seg) * PI * 2, c = Math.cos(a) * r, w = Math.sin(a) * r * 0.86; return [q.x + u.x * c + side.x * w, q.y + u.y * c + side.y * w, q.z + u.z * c + side.z * w]; })); back.push([q.x + u.x * r, q.y + u.y * r, q.z + u.z * r]); }
  // `u` montre le dehors de la courbe ou le dedans selon le sens du tracé : le ventre est du côté où l'on revient sur soi
  const belly = (j: number) => { const a = Math.abs(((j + 1) / seg) * 2 - 1); return a < 0.42; };
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const e = (j + 1) % seg, a = R[i][j], b = R[i][e], c = R[i + 1][e], d = R[i + 1][j], bl = belly(j); put(bl ? ((i % 2) ? 0xf4dcb4 : 0xf0d0a0) : [tone, dark(tone, 0.93), dark(tone, 1.06)][Math.floor(H(i * 7 + j, 71) * 3)], bl ? 'neon' : false, a, c, b, a, d, c); }
  // la crête
  if (full) for (let i = 1; i < n; i++) { const a = back[i], b = back[i + 1], m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], q = at.getPoint((i + 0.5) / n), k = 0.55 * Math.sin((i / n) * PI) + 0.25, tip: V3 = [m[0] + (m[0] - q.x) * k * 1.3 - (b[0] - a[0]) * 0.4, m[1] + (m[1] - q.y) * k * 1.3 - (b[1] - a[1]) * 0.4, m[2] + (m[2] - q.z) * k * 1.3 - (b[2] - a[2]) * 0.4]; put(dark(tone, 0.8), false, a, b, tip, a, tip, b); }
  for (const [k, q] of bins) { const [c, g] = k.split('|'); soup(f, q, 0, 0, 0, Number(c), g === 'neon' ? 'neon' : false); }
}
/** Sa tête (repère : l'œil vers +x local, posée au bout du cou) : le museau, la gueule en sourire, les yeux de braise */
function lizardHead(f0: Lean, tone: number, full = true) { const o = liz(0.4, 0.418); tilted(f0.sub(o[0], o[2], 0, 1.42), 0, o[1] / 1.42, 0, Math.atan2(-ALONG[1], ALONG[0]), -0.3, (g) => skull(g, tone, full)); }
function skull(g: Lean, tone: number, full: boolean) {
  const d = dark(tone, 0.86);
  // le crâne et le museau : deux coques à facettes, de l'arrière vers l'avant [x, y haut, y bas, demi-largeur]
  const S: [number, number, number, number][] = [[-0.03, 0.036, -0.036, 0.036], [0.02, 0.05, -0.034, 0.052], [0.065, 0.034, -0.03, 0.042], [0.12, 0.012, -0.03, 0.032], [0.15, -0.004, -0.026, 0.016]], T: number[] = [], B: number[] = [], M: number[] = [], pt = ([x, a, , w]: number[], s: number): V3 => [x, a * 0.55, s * w], tp = ([x, a, , w]: number[], s: number): V3 => [x, a, s * w * 0.5], lo = ([x, , b, w]: number[], s: number): V3 => [x, b, s * w * 0.6], quad = (q: number[], a: V3, b: V3, c: V3, e: V3) => q.push(...a, ...b, ...c, ...a, ...c, ...e);
  for (let i = 0; i + 1 < S.length; i++) { const a = S[i], b = S[i + 1]; quad(T, tp(a, 1), tp(b, 1), tp(b, -1), tp(a, -1)); quad(M, pt(a, 1), pt(b, 1), tp(b, 1), tp(a, 1)); quad(M, tp(a, -1), tp(b, -1), pt(b, -1), pt(a, -1)); quad(B, lo(a, 1), lo(b, 1), pt(b, 1), pt(a, 1)); quad(B, pt(a, -1), pt(b, -1), lo(b, -1), lo(a, -1)); quad(B, lo(a, -1), lo(b, -1), lo(b, 1), lo(a, 1)); }
  { const e = S[S.length - 1]; quad(M, lo(e, 1), lo(e, -1), pt(e, -1), pt(e, 1)); quad(T, pt(e, 1), pt(e, -1), tp(e, -1), tp(e, 1)); }
  soup(g, T, 0, 0, 0, dark(tone, 1.06)); soup(g, M, 0, 0, 0, tone); soup(g, B, 0, 0, 0, 0xf0d0a0, 'neon');
  for (const s of [-1, 1]) { g.add(new THREE.OctahedronGeometry(0.019).scale(1, 1, 0.7), 0.042, 0.036, s * 0.036, 0xff9a30, 'neon'); g.box(0.007, 0.022, 0.004, 0.047, 0.026, s * 0.0495, 0x3a1c10); if (!full) continue; g.tube([0.018, 0.058, s * 0.034], [0.07, 0.05, s * 0.034], 0.007, d, false, 4); g.tube([0.012, -0.004, s * 0.05], [0.085, -0.008, s * 0.041], 0.0028, 0x6a5a50, false, 3); g.tube([0.085, -0.008, s * 0.041], [0.14, -0.006, s * 0.022], 0.0028, 0x6a5a50, false, 3); for (let k = 0; k < 3; k++) { const y = 0.03 - k * 0.028; facet(g, [[-0.01, y, s * 0.04], [-0.012, y - 0.024, s * 0.04], [-0.07, y + 0.012 - k * 0.012, s * (0.082 - k * 0.012)]], k % 2 ? tone : d, true); } g.ball(0.006, 0.146, 0.003, s * 0.012, 0x6a5a50); }
}
/** Une volute de fumée : une spirale d'un tour et demi, de plus en plus fine, debout dans le plan du lézard */
function volute(f: Lean, o: V3, r: number, m: number, tone: number) { const P = Array.from({ length: 9 }, (_, i): [V3, number] => { const a = i * 0.98, q = r * (1 - i / 10.5); return [[o[0] + ALONG[0] * Math.cos(a) * q * m, o[1] + Math.sin(a) * q, o[2] + ALONG[1] * Math.cos(a) * q * m], 0.0085 - i * 0.0006]; }); for (let i = 0; i + 1 < P.length; i++) f.tube(P[i][0], P[i + 1][0], P[i][1], dark(tone, 1.04), false, 4); }
/** Une patte de devant : l'épaule, le coude, la main à plat sur le chaume, quatre doigts */
function lizardArm(f: Lean, s: number, tone: number, seg = 5) {
  const a = liz(0.255, 0.735, s * 0.035), b = liz(0.13, 0.63, s * 0.165), c = liz(0.215, 0.45, s * 0.165); f.tube(a, b, 0.03, tone, false, seg); f.tube(b, c, 0.0225, dark(tone, 0.93), false, seg); f.ball(0.031, ...b, tone); f.ball(0.026, ...c, tone);
  for (let k = 0; k < 4; k++) f.tube(c, liz(0.27 + (k % 3 ? 0.018 : 0), 0.385, s * 0.165 + (k - 1.5) * 0.03), 0.0095, dark(tone, 1.05), false, 4);
}

function smokeTale(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), sep = atSeptis(), t = up(f, T2), tone = [0xc2ccd2, 0xcac6d0, 0xc4d0c6][v], thatch = [0xc09c5c, 0xae8a50, 0xcaa868][v], col = [[0xb0492e, 0xd8a040, 0x5a7a48], [0x3f5f7a, 0xc8683a, 0xe0c080], [0x7a4a6a, 0xd8a040, 0xa8452e]][v], cream = P0.tapa;
  // la terrasse de terre battue, sa bordure de rondins, les nattes du cercle
  f.shell('b', 0.94, T2 - 0.006, 0.9, 0, 0, 0, 0xa8865c); { const L = [[-0.47, -0.45, 0.47, -0.45], [-0.47, 0.45, 0.47, 0.45], [-0.47, -0.45, -0.47, 0.45], [0.47, -0.45, 0.47, 0.45]]; for (const [a, b, c, d] of L) f.tube([a, T2 - 0.012, b], [c, T2 - 0.012, d], 0.02, P2.palisade, false, sep ? 4 : 6); if (!sep) for (const x of [-0.47, 0.47]) for (const z of [-0.45, 0.45]) { f.wall(0.02, 0.024, 0.09, 6, x, 0, z, P1.carved); f.cone(0.024, 0.024, 6, x, 0.09, z, P1.carvedD); } }
  for (const [x, z, w, d, r, c] of [[-0.24, 0.16, 0.36, 0.26, 0.4, P1.mat], [0.0, 0.33, 0.32, 0.19, -0.15, 0xdcc48e], [-0.33, -0.18, 0.22, 0.3, 0.1, 0xc4a66c]] as number[][]) { t.box(w, 0.005, d, x, -0.004, z, c, false, 0, r); if (!sep) for (const s of [-1, 1]) { const g = t.sub(x, z, r); g.shell('b', w, 0.0015, 0.018, 0, 0.001, s * (d / 2 - 0.022), P0.tapaBrown); } }

  // le fare rond : le foyer, les poteaux, les écrans de roseaux du fond, le toit et son trou de fumée
  const h = f.sub(FC[0], FC[1]); h.cup(0.27, 0.285, 0.03, 12, 0, T2 - 0.01, 0, P0.basaltL); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2 + 0.2, x = Math.sin(a) * 0.245, z = Math.cos(a) * 0.245; h.wall(0.012, 0.015, 0.33, 5, x, T2, z, P1.carved); if (!sep) lash(h, [x, T2, z], [x, 0.37, z], 0.8, 0.013); }
  for (let k = 0; k < 5; k++) { const a = PI - 0.78 + k * 0.39, g = h.sub(Math.sin(a) * 0.25, Math.cos(a) * 0.25, a); g.box(0.1, 0.2, 0.008, 0, T2 + 0.02, 0, k % 2 ? 0xc8b070 : 0xb89c5c); if (!sep) g.shell('b', 0.1, 0.02, 0.012, 0, T2 + 0.12, 0, P2.lashRed); }
  palmRoof(h, 0, 0.36, 0, 0, 0.31, 0.2, { c: thatch, rows: sep ? 3 : 5, segs: sep ? 5 : 7 });
  { const g = up(h, T2 + 0.02); for (let k = 0; k < (sep ? 4 : 7); k++) { const a = (k / (sep ? 4 : 7)) * PI * 2; g.box(0.034, 0.024, 0.026, Math.sin(a) * 0.066, 0, Math.cos(a) * 0.066, k % 2 ? P0.basalt : P0.basaltL, false, 0, a); } g.cone(0.045, 0.075, 6, 0, 0.004, 0, 0xff8a3a, true); g.cone(0.026, 0.11, 5, 0.012, 0.004, 0.008, P0.fire, true); g.cone(0.022, 0.06, 5, -0.024, 0.004, -0.01, 0xffd08a, true); g.tube([-0.06, 0.008, 0.02], [0.03, 0.03, -0.01], 0.008, P0.postD, false, 4); g.tube([0.05, 0.008, 0.03], [-0.02, 0.034, -0.01], 0.008, P0.postD, false, 4); }

  // le lézard : le corps, les pattes, la tête ; des volutes au trou du toit et aux naseaux
  smokeLizard(f, sep ? 14 : 18, sep ? 7 : 9, tone); for (const s of [-1, 1]) lizardArm(f, s, tone, sep ? 4 : 6); lizardHead(f, tone);
  for (const [s, y, w, r] of [[0.0, 0.555, 0.0, 0.052], [0.035, 0.53, 0.04, 0.042], [-0.045, 0.545, -0.04, 0.045], [0.05, 0.525, -0.035, 0.036], [-0.05, 0.535, 0.045, 0.036], [-0.1, 0.6, 0.01, 0.026], [0.02, 0.6, 0.055, 0.022]].slice(0, sep ? 3 : 7)) f.add(new THREE.IcosahedronGeometry(r, 0).scale(1.2, 0.8, 1), ...liz(s, y, w), dark(tone, 0.96 + H(Math.round(r * 999), 3) * 0.12), false, 0, 0, s * 30);
  if (!sep) { for (const [s, y, w, r, m] of [[-0.12, 0.64, 0.05, 0.036, 1], [-0.1, 0.62, -0.07, 0.03, -1], [0.06, 0.585, 0.085, 0.03, 1]]) volute(f, liz(s, y, w), r, m, tone); const [hx, hy, hz] = liz(-0.02, 0.56); smokeAt(K, f, hx, hy, hz); }

  // le plus petit, qui lui tend une banane, et sa mère qui le retient par la ceinture
  const nose = Math.atan2(-ALONG[0], -ALONG[1]), kd = liz(0.72, 0), T = still(K); kid(T, t, kd[0], kd[2], nose, col[1], { L: [-0.03, 0.09, 0.05], R: [0.034, 0.2, 0.055] }); { const b = t.sub(kd[0], kd[2], nose, 0.74); for (const [a, c, r] of [[[0.034, 0.205, 0.05], [0.036, 0.225, 0.085], 0.0095], [[0.036, 0.225, 0.085], [0.036, 0.262, 0.1], 0.0085]] as [V3, V3, number][]) b.tube(a, c, r, 0xf2d040, false, 4); }
  const mum = liz(0.735, 0, 0.13); folk(T, t, mum[0], mum[2], -2.5, col[0], { long: true, skirt: col[0], L: [-0.06, 0.1, 0.06], R: [0.02, 0.1, 0.075] });
  // le conteur, sur son bloc de pierre, les bras au ciel ; il n'en revient pas lui-même
  { const x = 0.3, z = 0.3, r = -1.45; t.box(0.13, 0.05, 0.11, x, 0, z, P0.basalt, false, 0, 0.2); t.box(0.14, 0.012, 0.12, x, 0.05, z, P0.basaltL, false, 0, 0.2); const g = elder(T, t, x, z, r, cream, { y: 0.062, skirt: P0.tapaBrown, L: [-0.075, 0.265, 0.03], R: [0.075, 0.265, 0.03] }); facet(g, [[-0.034, 0.195, -0.02], [0.034, 0.195, -0.02], [0.056, 0.07, -0.045], [-0.056, 0.07, -0.045]], col[0], true); for (let k = 0; k < 5; k++) g.add(new THREE.ConeGeometry(0.009, 0.05, 3), (k - 2) * 0.012, 0.275 - Math.abs(k - 2) * 0.006, -0.012, k % 2 ? P1.nacre : 0xb8342a, false, -(k - 2) * 0.22); }
  // la natte et ceux qui se cachent dessous : quatre yeux, des pieds
  { const g = t.sub(-0.35, -0.16, 0.75), n = sep ? 5 : 8, pr = [[-0.12, 0.004], [-0.095, 0.075], [-0.035, 0.115], [0.03, 0.085], [0.09, 0.11], [0.13, 0.07], [0.15, 0.004]], A: number[] = [], B: number[] = []; for (let k = 0; k + 1 < pr.length; k++) { const [x0, y0] = pr[k], [x1, y1] = pr[k + 1]; (k % 2 ? A : B).push(x0, y0, 0.075, x1, y1, 0.075, x1, y1, -0.08, x0, y0, 0.075, x1, y1, -0.08, x0, y0, -0.08); }
    soup(g, A, 0, 0, 0, 0xd8bc80); soup(g, B, 0, 0, 0, 0xc8a868); facet(g, pr.map(([x, y]): V3 => [x, y, 0.072]).reverse(), 0x3a2c22); facet(g, pr.map(([x, y]): V3 => [x, y, -0.078]), 0x3a2c22); for (const x of [-0.055, 0.075]) for (const s of [-1, 1]) { disc(g, x + s * 0.014, 0.05, 0.0735, 0.0105, 6, 0xf6f2e6, 'neon'); g.plate(0.007, 0.008, 0.002, x + s * 0.014 + 0.002, 0.046, 0.074, 0x1a1412); } for (const [x, s] of [[-0.04, 1], [0.0, 1], [0.06, 1], [0.1, 1]].slice(0, n > 5 ? 4 : 2)) g.box(0.018, 0.022, 0.03, x, 0, -0.09 * s, 0x8a5c3c); }
  // celui qui brandit le cochon devant lui, ceux qui se serrent l'un contre l'autre
  { const g = t.sub(-0.1, -0.37, -0.35); folk(T, g, 0, 0, 0, col[2], { step: 0.03, L: [-0.034, 0.125, 0.07], R: [0.034, 0.125, 0.07] }); if (!sep) pig(g, 0.0, 0.1, 0.085, 0.3, 0x4a3c36, 0.8); }
  if (!sep) { folk(T, t, -0.1, 0.33, -2.05, col[2], { sit: true, L: [-0.012, 0.075, 0.05], R: [0.05, 0.07, -0.01] }); folk(T, t, -0.035, 0.355, -1.95, 0xd8b070, { sit: true, long: true, L: [-0.05, 0.075, 0.02], R: [0.012, 0.13, 0.03] }); }
  // celui qui est tombé à la renverse, les jambes en l'air
  if (!sep) tilted(t, -0.2, 0.026, 0.07, 0.55, PI / 2, (g) => folk(T, g, 0, 0, PI / 2, 0xc8783a, { sit: true, L: [-0.09, 0.09, 0.0], R: [0.09, 0.09, 0.0] }));
  // la grand-mère, qui connaît la fin, et son tressage
  { const g = elder(K, t, 0.1, 0.385, -2.5, cream, { sit: true, bun: true, skirt: col[1], L: [-0.02, 0.05, 0.075], R: [0.03, 0.055, 0.075], work: { s: 1, amp: 0.35, freq: 2.2 } }); g.box(0.09, 0.004, 0.1, 0, 0.028, 0.1, 0xe0c890); if (!sep) for (let k = 0; k < 4; k++) g.shell('b', 0.012, 0.003, 0.05, -0.036 + k * 0.024, 0.029, 0.165 + (k % 2) * 0.01, 0xcbb070); }
  if (sep) { torch(t, 0.42, 0, 0.4, 0.26); return; }
  // autour : le chien la tête dans la calebasse, les demi-noix, les torches, la grande perche sculptée de la maison
  { const g = t.sub(0.3, 0.12, 0.9), c = 0xb8865a; g.box(0.034, 0.034, 0.075, 0, 0.03, -0.02, c); for (const x of [-0.011, 0.011]) for (const z of [-0.048, 0.008]) g.shell('tb', 0.01, 0.034, 0.01, x, 0, z, dark(c, 0.8)); g.tube([0, 0.04, -0.056], [0.004, 0.016, -0.068], 0.005, c, false, 3); g.add(new THREE.IcosahedronGeometry(0.031, 0), 0, 0.036, 0.04, 0xb0783a); }
  for (const [x, z] of [[-0.15, 0.24], [-0.01, 0.28], [-0.29, 0.02]]) half(t, x, 0.002, z); gourd(t, 0.4, 0, 0.14, 1.3); gourd(t, 0.41, 0, 0.08, 1);
  torch(t, 0.42, 0, 0.4, 0.27); torch(t, -0.42, 0, -0.38, 0.27);
  // le plus costaud du village, en haut de la grande perche
  { const x = 0.41, z = -0.38; carvedPost(t, x, 0, z, 0.62, 0.017, { c: 0x8a4a30 }); const g = t.sub(x, z, -0.75); folk(T, g, 0, -0.045, 0, col[1], { y: 0.36, sit: true, L: [-0.016, 0.47, 0.066], R: [0.016, 0.44, 0.066] }); for (const s of [-1, 1]) g.tube([s * 0.014, 0.37, -0.005], [s * 0.016, 0.335, 0.034], 0.0095, 0x8a5c3c, false, 4); }
  for (const [x, z, s] of [[0.3, -0.42, 0.06], [-0.27, -0.4, 0.05], [0.0, 0.475, 0.035]]) fern(f, x, z, s, 2601 + x * 9, 0x6a9440);

  if (!K.far) return;
  const Q = new Lean(K.far()); Q.shell('b', 0.94, T2, 0.9, 0, 0, 0, 0xb4945e); for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; Q.wall(0.014, 0.014, 0.33, 3, FC[0] + Math.sin(a) * 0.245, T2, FC[1] + Math.cos(a) * 0.245, P1.carved); } palmRoof(Q, FC[0], 0.36, FC[1], 0, 0.32, 0.2, { c: thatch, far: true }); Q.cone(0.05, 0.1, 4, FC[0], T2, FC[1], P0.fire, true);
  smokeLizard(Q, 9, 5, tone, false); for (const s of [-1, 1]) lizardArm(Q, s, tone, 3); lizardHead(Q, tone, false);
  dot(Q, kd[0], T2, kd[2], col[1], 0.1); dot(Q, mum[0], T2, mum[2], col[0]); dot(Q, 0.3, T2 + 0.06, 0.3, cream); dot(Q, -0.1, T2, -0.37, col[2]); dot(Q, -0.1, T2, 0.33, col[2], 0.08); dot(Q, -0.03, T2, 0.355, 0xd8b070, 0.08); dot(Q, 0.1, T2, 0.385, cream, 0.08, 0xe8e4dc); Q.add(new THREE.OctahedronGeometry(0.13).scale(1, 0.75, 0.6), -0.35, T2 + 0.03, -0.16, 0xd0b274, false, 0, 0, 0.75); for (const [x, z] of [[0.42, 0.4], [-0.42, -0.38]]) { Q.wall(0.01, 0.01, 0.27, 3, x, T2, z, P0.bamboo); Q.cone(0.018, 0.06, 4, x, T2 + 0.28, z, P0.fire, true); }
}

// ---------- L'Âge de la Vapeur : les perroquets conteurs ----------

/** Les plumes : dos, ailes, ventre et tête */
const LORI = [[0xc8322a, 0x2a6a3a, 0xe8b030], [0x2f8a3e, 0x2a5a9a, 0xd83a2a], [0x2a5aa8, 0xc8322a, 0xf0c040], [0xe0a020, 0x3a7a3a, 0xc8322a]];
/** Perroquet perché, tourné vers +z local ; `open` : l'aile ouverte pour ponctuer (-1 ou 1, 2 : les deux), `sing` : le bec ouvert. 50 à 62 triangles */
function parrot(f: Lean, x: number, y: number, z: number, ry: number, c: number, s = 1, o: { open?: number; low?: boolean } = {}) {
  const g = up(f.sub(x, z, ry, s), y / s), [a, b, e] = LORI[c % LORI.length];
  g.add(new THREE.OctahedronGeometry(0.026).scale(0.78, 1.25, 0.8), 0, 0.034, 0, a, false, 0, -0.3); g.add(new THREE.ConeGeometry(0.0115, 0.075, 4, 1, true).rotateX(PI + 0.45), 0, 0.002, -0.034, b); if (o.low) { g.add(new THREE.OctahedronGeometry(0.018), 0, 0.076, 0.012, e); return; }
  g.add(new THREE.OctahedronGeometry(0.0135).scale(1, 1.4, 0.6), 0, 0.034, 0.0125, e); g.add(new THREE.OctahedronGeometry(0.019).scale(0.95, 1, 1), 0, 0.076, 0.012, a);
  facet(g, [[-0.007, 0.084, 0.024], [0.0, 0.068, 0.048], [0.007, 0.084, 0.024]], 0x2a2420, true); facet(g, [[-0.006, 0.066, 0.024], [0.0, 0.052, 0.038], [0.006, 0.066, 0.024]], 0x2a2420, true); for (const k of [-1, 1]) g.box(0.0035, 0.007, 0.007, k * 0.0145, 0.078, 0.018, 0xf8f4ea);
  for (const k of [-1, 1]) if (o.open === k || o.open === 2) { facet(g, [[k * 0.014, 0.056, 0], [k * 0.05, 0.088, -0.004], [k * 0.076, 0.082, -0.01], [k * 0.056, 0.05, -0.012], [k * 0.016, 0.026, -0.008]], b, true); facet(g, [[k * 0.05, 0.088, -0.003], [k * 0.076, 0.082, -0.009], [k * 0.08, 0.066, -0.011], [k * 0.056, 0.062, -0.01]], e, true); } else g.add(new THREE.OctahedronGeometry(0.021).scale(0.4, 1.25, 0.8), k * 0.019, 0.034, -0.008, b, false, 0, -0.35);
}

/** Le fale des perroquets : sa place, le faîte le long de x, le rayon et la hauteur de l'égout */
const F3 = { x: 0, z: -0.16, m: 0.36, R: 0.27, y: 0.4, h: 0.3 };
function parrotTales(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), sep = atSeptis(), T = still(K), Y3 = 0.05, t = up(f, Y3), thatch = [0xd0a858, 0xc09a54, 0xd8b468][v], tin = [P3.paintGreen, P3.paintBlue, P3.paintRust][v], cream = 0xf2e6cc, col = [[0xc8583a, 0x4a78a0, 0xe0b04a, 0x6e8a4a], [0x4a7a9a, 0xd8a040, 0xb04a3a, 0xe0c898], [0xa8603a, 0x5a8a5a, 0xe0b04a, 0x7a5a8a]][v];
  // l'assise de basalte, le plancher clair, la grande natte du cercle, la marche
  f.box(0.92, Y3 - 0.012, 0.88, 0, 0, 0, P0.basaltL); f.shell('b', 0.94, 0.012, 0.9, 0, Y3 - 0.012, 0, 0xb89066); if (!sep) for (let k = 0; k < 8; k++) f.shell('bfdrl', 0.94, 0.001, 0.004, 0, Y3, -0.39 + k * 0.112, 0x94704c); f.box(0.2, 0.026, 0.06, 0.12, 0, 0.47, P1.coral);
  { const n = 16, A: number[] = [], B: number[] = [], C: number[] = [], q = (a: number, r: number): V3 => [Math.sin(a) * r * 1.12, 0.003, 0.17 + Math.cos(a) * r]; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, b = ((i + 1) / n) * PI * 2; A.push(...q(a, 0), ...q(a, 0.19), ...q(b, 0.19)); (i % 2 ? B : C).push(...q(a, 0.19), ...q(a, 0.25), ...q(b, 0.25), ...q(a, 0.19), ...q(b, 0.25), ...q(b, 0.19)); } soup(t, A, 0, 0, 0, 0xe0c890); soup(t, B, 0, 0, 0, 0x8a4a2c); soup(t, C, 0, 0, 0, 0xd4b474); }

  // le fale : ses poteaux, la galerie peinte du fond, le grand toit de palmes, sa bande de tôle au-dessus de l'entrée
  const h = f.sub(F3.x, F3.z); for (const [x, z] of [[-0.36, 0.17], [-0.12, 0.23], [0.12, 0.23], [0.36, 0.17], [-0.4, -0.1], [0.4, -0.1], [-0.18, -0.23], [0.18, -0.23]]) { h.wall(0.013, 0.015, F3.y - Y3, 5, x, Y3, z, P1.carved); if (!sep) { lash(h, [x, Y3, z], [x, F3.y, z], 0.82, 0.014, [P0.sennit, P2.lashBlack, P0.sennit]); h.box(0.036, 0.016, 0.036, x, Y3, z, P1.coral); } }
  h.box(0.62, 0.16, 0.014, 0, Y3, -0.21, tin); if (!sep) for (let k = 0; k < 9; k++) h.plate(0.01, 0.15, 0.004, -0.28 + k * 0.07, Y3 + 0.005, -0.201, dark(tin, 1.22)); h.box(0.64, 0.012, 0.022, 0, Y3 + 0.16, -0.21, cream); if (!sep) { tapaBand(h, 0, Y3 + 0.05, -0.2185, 0.58, 0.06, { ry: PI }); for (const [x, s] of [[-0.24, 1.3], [-0.19, 1], [0.22, 1.15]]) gourd(h, x, Y3, -0.26, s); }
  palmRoof(h, 0, F3.y, 0, F3.m, F3.R, F3.h, { c: thatch, rows: sep ? 3 : 5, segs: sep ? 3 : 6, lash: [P2.lashBlack, P2.lashRed] });

  // les perroquets : la rangée du faîte, qui raconte, et ceux des pentes
  const slope = (u: number, d: number): [V3, number] => { const w = d * F3.R; return [[F3.x + u, F3.y + F3.h * (1 - d) + 0.012, F3.z + w + 0.012], 0]; };
  for (let k = 0; k < 9; k++) { const n = 9, x = F3.x - 0.2 + (k / (n - 1)) * 0.4; parrot(f, x, F3.y + F3.h + 0.03, F3.z, (H(k, 311) - 0.5) * 0.7 + 0.1, k + (k > 4 ? 1 : 0), 1.12, { open: k === 1 ? 2 : k === 4 ? 1 : k === 7 ? -1 : 0 }); }
  for (const [u, d, r, c, w] of ([[-0.24, 0.42, 0.3, 1, 0], [-0.08, 0.32, -0.2, 0, 1], [0.1, 0.45, 0.2, 2, 0], [0.24, 0.36, -0.3, 3, 2], [-0.14, 0.68, 0.1, 2, 0], [0.03, 0.72, 0.4, 1, -1], [0.2, 0.7, -0.1, 0, 0], [-0.3, 0.76, 0.3, 3, 0]] as number[][]).slice(0, sep ? 5 : 8)) { const [q] = slope(u, d); parrot(f, ...q, r, c, 1.1, { open: w }); }
  if (!sep) for (const [x, z, r, c] of [[0.33, -0.2, 2.0, 0], [-0.32, -0.26, -2.2, 1], [0.06, -0.3, 3.0, 2]]) parrot(f, x, F3.y + 0.13, z, r, c, 1.1);

  // le cercle du kava : le bol, le vieux conteur qui cherche son mot, celle qui sert, ceux qui écoutent le nez en l'air
  { const g = t.sub(0, 0.17); for (let k = 0; k < (sep ? 4 : 7); k++) { const a = (k / (sep ? 4 : 7)) * PI * 2; g.wall(0.009, 0.006, 0.026, 4, Math.cos(a) * 0.044, 0, Math.sin(a) * 0.044, P1.carvedD); } g.wall(0.078, 0.044, 0.032, 10, 0, 0.02, 0, 0x7a4a2a); g.wall(0.079, 0.079, 0.006, 10, 0, 0.05, 0, 0x9a6438); g.add(new THREE.CircleGeometry(0.075, 10).rotateX(-PI / 2), 0, 0.048, 0, 0xb0a084); }
  const seat = (a: number, r = 0.215): [number, number, number] => [Math.sin(a) * r * 1.12, 0.17 + Math.cos(a) * r, a + PI];
  { const [x, z, r0] = seat(-1.9), g = elder(T, t, x, z, r0 + 0.2, cream, { sit: true, y: 0.02, skirt: 0x8a4a2c, L: [-0.05, 0.03, 0.05], R: [0.03, 0.125, 0.035] }); t.box(0.1, 0.02, 0.1, x, 0, z, 0xb89a5c, false, 0, r0); parrot(g, 0.0, 0.146, -0.004, 0.0, 0, 1.0, { open: 2 }); g.add(new THREE.TorusGeometry(0.03, 0.006, 3, 8).rotateX(PI / 2.4), 0, 0.094, 0.006, 0xd8484a); }
  { const [x, z, r0] = seat(-0.95); folk(T, t, x, z, r0, col[0], { sit: true, L: [-0.04, 0.03, 0.05], R: [0.04, 0.03, 0.05], look: { amp: 0.4, freq: 0.5 } }); } { const [x, z, r0] = seat(0.2, 0.225); folk(T, t, x, z, r0, col[1], { sit: true, long: true, skirt: col[1], L: [-0.015, 0.125, 0.05], R: [0.02, 0.12, 0.05] }); half(t, x - 0.0, 0.12, z - 0.055, 0.85); }
  { const [x, z, r0] = seat(1.15); folk(K, t, x, z, r0, col[2], { sit: true, L: [-0.04, 0.03, 0.05], R: [0.045, 0.15, 0.03], look: { amp: 0.4, freq: 0.5, phase: 1.4 } }); } { const [x, z, r0] = seat(2.1); folk(T, t, x, z, r0, col[3], { sit: true, apron: cream, L: [-0.03, 0.05, 0.075], R: [0.02, 0.06, 0.09] }); }
  // le souffleur : un petit prend tout en note, sous la dictée ; un autre donne la graine à ceux du toit, à la perche
  { const x = 0.36, z = 0.34, r0 = -2.6; kid(T, t, x, z, r0, col[0], { sit: true, L: [-0.02, 0.05, 0.075], R: [0.03, 0.06, 0.07] }); const g = t.sub(x, z, r0, 0.74); g.box(0.075, 0.004, 0.06, 0.0, 0.036, 0.085, 0xf6f2e6); if (!sep) for (let k = 0; k < 4; k++) g.shell('bfdrl', 0.054 - (k % 2) * 0.014, 0.001, 0.004, -0.004, 0.0405, 0.066 + k * 0.012, 0x3a3430); parrot(t, x + 0.045, 0.0, z - 0.09, -1.2, 3, 1.05, { open: -1 }); }
  if (sep) { gasLamp(f, 0.42, 0.42, 0.3); return; }
  { const x = -0.41, z = 0.3; folk(T, t, x, z, 1.9, col[2], { hat: 'brim', hatColor: 0xe0c078, L: [-0.05, 0.15, 0.04], R: [0.02, 0.19, 0.045] }); f.tube([x + 0.02, Y3 + 0.14, z + 0.01], [x + 0.14, 0.47, z - 0.07], 0.0045, P0.bamboo, false, 4); half(f, x + 0.144, 0.468, z - 0.073, 1.1); parrot(f, x + 0.165, 0.484, z - 0.082, -2.0, 1, 1.05, { open: 2 }); }
  // dehors : l'enseigne au perroquet, la malle du capitaine à la jambe de bois, les sandales, la lampe à gaz, le réverbère
  { const x = 0.42, z = 0.1; f.wall(0.011, 0.014, 0.5, 5, x, Y3, z, P1.carved); f.tube([x, 0.52, z], [x + 0.0, 0.52, z + 0.15], 0.007, P1.carvedD, false, 4); const s = f.sub(x, z + 0.09); s.box(0.012, 0.11, 0.1, 0, 0.385, 0, cream); s.box(0.016, 0.012, 0.112, 0, 0.495, 0, P2.lashRed); s.box(0.016, 0.012, 0.112, 0, 0.375, 0, P2.lashRed); for (const q of [-1, 1]) { const k = q * 0.0072; facet(s, [[k, 0.4, 0.02], [k, 0.45, 0.03], [k, 0.47, 0.01], [k, 0.45, -0.012], [k, 0.41, -0.022]], 0xc8322a, true); facet(s, [[k * 1.05, 0.462, 0.024], [k * 1.05, 0.445, 0.044], [k * 1.05, 0.442, 0.028]], 0x2a2420, true); facet(s, [[k * 1.05, 0.44, 0.012], [k * 1.05, 0.42, -0.014], [k * 1.05, 0.396, -0.034], [k * 1.05, 0.41, 0.006]], 0x2a6a3a, true); } }
  { const g = up(f.sub(-0.4, -0.02, 1.35), Y3); g.box(0.12, 0.05, 0.075, 0, 0, 0, 0x7a5234); g.box(0.124, 0.024, 0.079, 0, 0.05, 0, 0x8a6040); for (const q of [-0.04, 0.04]) g.box(0.012, 0.076, 0.082, q, 0, 0, 0xc8a040); parrot(g, 0.02, 0.074, 0, -0.4, 2, 1.05); half(g, -0.036, 0.074, 0.01, 1); }
  for (let k = 0; k < 5; k++) for (const s of [-0.009, 0.009]) f.box(0.012, 0.008, 0.032, -0.1 + k * 0.042 + s - 0.14, 0.002, 0.475 + (k % 2) * 0.006, [col[0], 0xc8a060, col[1], 0x6a4226, col[3]][k]);
  for (const x of [-0.24, 0, 0.24]) { const zz = F3.z + 0.25; f.tube([x, 0.41, zz], [x, 0.36, zz], 0.002, BLACK, false, 3); f.box(0.03, 0.034, 0.03, x, 0.326, zz, LIT, true); f.cone(0.026, 0.018, 4, x, 0.36, zz, BLACK); }
  gasLamp(f, 0.47, -0.06, 0.34); gasLamp(f, -0.44, 0.45, 0.32); for (const [x, z, s] of [[-0.45, -0.42, 0.06], [0.45, -0.42, 0.065], [-0.3, 0.485, 0.03]]) fern(f, x, z, s, 2701 + x * 9, 0x6a9440);
  for (let k = 0; k < 6; k++) facet(t, [[-0.3 + H(k, 321) * 0.62, 0.004, 0.0 + H(k, 322) * 0.36], [-0.28 + H(k, 321) * 0.62, 0.006, 0.012 + H(k, 322) * 0.36], [-0.285 + H(k, 321) * 0.62, 0.004, -0.012 + H(k, 322) * 0.36]], LORI[k % 4][0], true);

  if (!K.far) return;
  const Q = new Lean(K.far()); Q.shell('b', 0.94, Y3, 0.9, 0, 0, 0, 0xb89066); palmRoof(Q, F3.x, F3.y, F3.z, F3.m, F3.R + 0.015, F3.h + 0.02, { c: thatch, far: true }); for (const [x, z] of [[-0.36, 0.17], [0.36, 0.17], [-0.12, 0.23], [0.12, 0.23], [-0.36, -0.17], [0.36, -0.17]]) Q.wall(0.015, 0.015, F3.y - Y3, 3, F3.x + x, Y3, F3.z + z, P1.carved); Q.box(0.62, 0.16, 0.014, 0, Y3, F3.z - 0.21, tin); Q.add(new THREE.CircleGeometry(0.25, 9).rotateX(-PI / 2), 0, Y3 + 0.004, 0.17, 0xc89a60);
  for (let k = 0; k < 9; k++) parrot(Q, F3.x - 0.2 + k * 0.05, F3.y + F3.h + 0.018, F3.z, 0.1, k + (k > 4 ? 1 : 0), 1.2, { low: true }); for (const [u, d, c] of [[-0.24, 0.42, 1], [-0.08, 0.32, 0], [0.1, 0.45, 2], [0.24, 0.36, 3], [-0.14, 0.68, 2], [0.03, 0.72, 1], [0.2, 0.7, 0], [-0.3, 0.76, 3]]) { const [q] = slope(u, d); parrot(Q, ...q, 0, c, 1.2, { low: true }); }
  Q.cyl(0.078, 0.05, 0.05, 6, 0, Y3, 0.17, 0x7a4a2a); ([[-1.9, cream], [-0.95, col[0]], [0.2, col[1]], [1.15, col[2]], [2.1, col[3]]] as [number, number][]).forEach(([a, c]) => { const [x, z] = seat(a); dot(Q, x, Y3, z, c, 0.085, c === cream ? 0xe8e4dc : undefined); }); dot(Q, -0.41, Y3, 0.3, col[2]); dot(Q, 0.36, Y3, 0.34, col[0], 0.07); Q.shell('b', 0.014, 0.12, 0.11, 0.42, 0.38, 0.19, cream); Q.wall(0.012, 0.014, 0.5, 3, 0.42, Y3, 0.1, P1.carved); for (const [x, z] of [[-0.44, 0.45], [0.47, -0.06]]) { Q.wall(0.01, 0.012, 0.32, 3, x, 0, z, BLACK); Q.shell('b', 0.042, 0.05, 0.042, x, 0.32, z, LIT, true); } Q.shell('b', 0.5, 0.03, 0.03, 0, 0.33, F3.z + 0.25, LIT, true);
}

// ---------- L'Époque moderne : la nasse à téléphones ----------

const SCREEN = [0x8ab8ff, 0xfff4e0, 0x9ae0a0, 0xffa0b8, 0xffd880, 0xb8a8ff];
/** Un téléphone, l'écran vers +z local, basculé de `rx` ; `big` : de près, son cadre et ses pastilles. 6 à 20 triangles */
function phone(f: Lean, x: number, y: number, z: number, ry: number, rx: number, k: number, s = 1, big = true) {
  const m = (g: THREE.BufferGeometry, c: number, glow: Glow = false) => f.add(g.scale(s, s, s), x, y, z, c, glow, 0, rx, ry), w = 0.034, h = 0.062;
  if (big) m(new THREE.BoxGeometry(w, h, 0.006), [0x26262c, 0xe8e4dc, 0x3a4a6a, 0xa84a4a][k % 4]); m(new THREE.PlaneGeometry(w * 0.86, h * 0.88).translate(0, 0, 0.0036), SCREEN[k % 6], 'neon');
  if (big) m(new THREE.CircleGeometry(0.0085, 5).translate(0, 0.008, 0.0042), [0x2a8a4a, 0xd8402a, 0x2a4a9a][k % 3], 'neon'); if (big) m(new THREE.PlaneGeometry(w * 0.55, 0.005).translate(0, -0.014, 0.0042), 0x3a3a44, 'neon');
}
/** La nasse d'osier, centrée au repère, rayon `r` : `n` montants, `m` cercles ; pleine de téléphones qui sonnent */
function fullTrap(f: Lean, r: number, n: number, m: number, phones: number, c: number, big = true) {
  const at = (a: number, t: number): V3 => { const y = 0.86 - t * 1.72, q = Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.max(-0.96, y), 2))) * (y > 0.6 ? 0.92 : 1); return [Math.sin(a) * r * q, y * r * 1.06, Math.cos(a) * r * q]; };
  const seg = big ? 4 : 3; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) f.tube(at((i / n) * PI * 2, j / m), at((i / n) * PI * 2, (j + 1) / m), big ? 0.0042 : 0.007, c, false, 3); if (big) for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) f.tube(at((i / n) * PI * 2, j / m), at(((i + 1) / n) * PI * 2, j / m), j ? 0.0036 : 0.009, j ? dark(c, 0.88) : dark(c, 0.7), false, j ? 3 : seg);
  for (let k = 0; k < phones; k++) { const y = 0.72 - ((k + 0.5) / phones) * 1.6, a = k * 2.4 + 0.4, q = Math.sqrt(Math.max(0, 1 - y * y)) * r * 0.8; phone(f, Math.sin(a) * q, y * r * 0.9, Math.cos(a) * q, a + (H(k, 401) - 0.5) * 0.9, -Math.asin(Math.max(-0.9, Math.min(0.9, y))) * 0.7, k, big ? 1.12 : 1.9, big); }
  // les sonneries : des arcs de chaque côté
  for (const s of [-1, 1]) for (const [d, l] of big ? [[1.22, 0.7], [1.42, 0.85]] : [[1.3, 0.8]]) f.add(new THREE.TorusGeometry(r * d, big ? 0.0045 : 0.007, 3, big ? 6 : 3, l).rotateZ((s > 0 ? 0 : PI) - l / 2).rotateY(0.62), 0, 0, 0, 0xfff0c8, 'neon');
}

/** Où pend la nasse, le bout de la canne qui plie sous elle */
const TRAP: V3 = [-0.1, 0.74, 0.16], TIP: V3 = [-0.1, 1.04, 0.16], TR = 0.165;
function phoneTrap(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), sep = atSeptis(), T = still(K), Y4 = 0.04, t = up(f, Y4), wood = [0xc89a6a, 0xb88858, 0xd4aa78][v], osier = [0xd8b070, 0xe0c080, 0xc89a58][v], accent = [0xd8604a, 0x4a78a8, 0xe0a840][v], cream = 0xf2ece0, col = [[0xe0b04a, 0x4a8a7a, 0xd8604a, 0x5a78a8], [0xd8604a, 0xf0e0b8, 0x6a8a4a, 0x8a5a8a], [0x4a78a8, 0xd87848, 0x4a8a6a, 0xe0c060]][v];
  // la terrasse de lattes, son bord clair allumé, les marches
  f.shell('b', 0.94, Y4 - 0.01, 0.92, 0, 0, 0, P4.concrete); f.shell('b', 0.95, 0.01, 0.93, 0, Y4 - 0.01, 0, wood); if (!sep) for (let k = 0; k < 11; k++) f.shell('bfdrl', 0.004, 0.001, 0.93, -0.43 + k * 0.086, Y4, 0, dark(wood, 0.8)); f.box(0.22, 0.02, 0.05, 0.22, 0, 0.482, P4.concrete); for (const s of [-1, 1]) f.shell('b', 0.004, 0.006, 0.86, s * 0.477, 0.014, 0, LIT, true);
  { const n = 14, A: number[] = [], B: number[] = [], q = (a: number, r: number): V3 => [0.02 + Math.sin(a) * r * 1.1, 0.003, 0.16 + Math.cos(a) * r]; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, b = ((i + 1) / n) * PI * 2; A.push(...q(a, 0), ...q(a, 0.26), ...q(b, 0.26)); if (i % 2) B.push(...q(a, 0.255), ...q((a + b) / 2, 0.2), ...q(b, 0.255)); } soup(t, A, 0, 0, 0, 0xe4d0a0); soup(t, B, 0, 0.0015, 0, accent); }

  // le fale moderne : quatre béquilles de bois, le toit en ailes, ses lattes, la noue ; au fond le comptoir et ses étagères
  { const z0 = -0.47, z1 = -0.04, L: V3 = [-0.49, 0.66, 0], G: V3 = [0.06, 0.47, 0], R: V3 = [0.49, 0.6, 0], pan = (a: V3, b: V3, n: number) => { const E: number[][] = [[], []], U: number[] = []; for (let i = 0; i < n; i++) { const m = (k: number): [number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], [x0, y0] = m(i / n), [x1, y1] = m((i + 1) / n); E[i % 2].push(x0, y0, z1, x1, y1, z1, x1, y1, z0, x0, y0, z1, x1, y1, z0, x0, y0, z0); U.push(x0, y0 - 0.016, z1, x1, y1 - 0.016, z0, x1, y1 - 0.016, z1, x0, y0 - 0.016, z1, x0, y0 - 0.016, z0, x1, y1 - 0.016, z0); } soup(f, E[0], 0, 0, 0, wood); soup(f, E[1], 0, 0, 0, dark(wood, 0.9)); soup(f, U, 0, 0, 0, dark(wood, 0.72)); facet(f, [[a[0], a[1] - 0.018, z1], [b[0], b[1] - 0.018, z1], [b[0], b[1], z1], [a[0], a[1], z1]], cream); facet(f, [[b[0], b[1] - 0.018, z0], [a[0], a[1] - 0.018, z0], [a[0], a[1], z0], [b[0], b[1], z0]], cream); };
    pan(L, G, sep ? 4 : 8); pan(G, R, sep ? 3 : 6); f.box(0.03, 0.012, 0.45, 0.06, 0.467, -0.255, P4.steel); for (const [e, s] of [[L, -1], [R, 1]] as [V3, number][]) facet(f, s < 0 ? [[e[0], e[1] - 0.018, z0], [e[0], e[1] - 0.018, z1], [e[0], e[1], z1], [e[0], e[1], z0]] : [[e[0], e[1] - 0.018, z1], [e[0], e[1] - 0.018, z0], [e[0], e[1], z0], [e[0], e[1], z1]], cream);
    for (const z of [-0.09, -0.42]) { f.tube([-0.36, Y4, z], [-0.44, 0.63, z], 0.013, P4.glulamD, false, 5); f.tube([-0.36, Y4, z], [-0.2, 0.55, z], 0.011, P4.glulamD, false, 5); f.tube([0.4, Y4, z], [0.45, 0.575, z], 0.013, P4.glulamD, false, 5); f.tube([0.4, Y4, z], [0.22, 0.51, z], 0.011, P4.glulamD, false, 5); }
    if (!sep) for (let k = 0; k < 3; k++) { const x = -0.4 + k * 0.115, y = 0.66 - ((x + 0.49) / 0.55) * 0.19 + 0.006; facet(f, [[x, y, -0.12], [x + 0.095, y - 0.033, -0.12], [x + 0.095, y - 0.033, -0.36], [x, y, -0.36]], P4.solar); for (const q of [0.33, 0.66]) facet(f, [[x, y + 0.001, -0.12 - 0.24 * q], [x + 0.095, y - 0.032, -0.12 - 0.24 * q], [x + 0.095, y - 0.032, -0.125 - 0.24 * q], [x, y + 0.001, -0.125 - 0.24 * q]], P4.steel); } }
  { f.box(0.6, 0.3, 0.02, 0.02, Y4, -0.42, cream); if (!sep) for (const [y, k] of [[0.09, 0], [0.17, 1], [0.25, 0]]) tapaBand(f, 0.02, y, -0.4315, 0.54, 0.05, { ry: PI, kind: k ? 'losanges' : 'dents', a: accent }); for (let k = 0; k < (sep ? 0 : 3); k++) { f.box(0.5, 0.008, 0.045, 0.02, 0.16 + k * 0.07, -0.39, wood); for (let j = 0; j < 7; j++) if (H(j + k * 7, 411) > 0.25) half(f, -0.18 + j * 0.066, 0.168 + k * 0.07, -0.385, 0.8); } f.box(0.5, 0.012, 0.012, 0.02, 0.325, -0.4, 0xffe2a8, true);
    f.box(0.46, 0.1, 0.08, 0.02, Y4, -0.27, P4.concrete); f.box(0.5, 0.012, 0.11, 0.02, Y4 + 0.1, -0.265, wood); if (!sep) for (let k = 0; k < 14; k++) f.plate(0.012, 0.09, 0.006, -0.18 + k * 0.031, Y4 + 0.004, -0.229, k % 2 ? P4.glulamD : wood); folk(K, t, 0.06, -0.34, 0.1, col[3], { apron: cream, L: [-0.03, 0.12, 0.055], R: [0.03, 0.125, 0.055], work: { s: 1, amp: 0.3, freq: 1.6 } }); gourd(f, -0.12, Y4 + 0.112, -0.27, 1.2); f.wall(0.034, 0.024, 0.04, 7, 0.08, Y4 + 0.112, -0.262, 0x7a4a2a); for (let k = 0; k < (sep ? 1 : 3); k++) half(f, 0.16 + k * 0.045, Y4 + 0.112, -0.255, 0.9); }

  // la canne qui plie sous sa prise, la corde, le taquet ; la nasse et celui qui voulait juste regarder l'heure
  { const P: V3[] = [[-0.44, 0, 0.02], [-0.43, 0.42, 0.03], [-0.39, 0.74, 0.05], [-0.3, 0.97, 0.09], [-0.2, 1.05, 0.125], TIP]; const cv = new THREE.CatmullRomCurve3(P.map((q) => new THREE.Vector3(...q))), n = sep ? 6 : 13, C = Array.from({ length: n + 1 }, (_, i) => cv.getPoint(i / n).toArray() as V3), w = (i: number) => 0.018 - (i / n) * 0.0115; for (let i = 0; i < n; i++) f.tube(C[i], C[i + 1], w(i), P4.glulam, false, sep ? 4 : 6); if (!sep) for (const i of [2, 5, 8, 11]) lash(f, C[i], C[i + 1], 0.5, w(i)); f.box(0.07, 0.03, 0.07, -0.44, 0, 0.02, P4.concreteD); f.box(0.012, 0.012, 0.05, -0.42, 0.17, 0.03, BLACK); f.tube([-0.42, 0.18, 0.03], [-0.385, 0.74, 0.055], 0.0025, cream, false, 3); }
  f.tube(TIP, [TRAP[0], TRAP[1] + TR * 0.92, TRAP[2]], 0.0035, cream, false, 3); fullTrap(up(f.sub(TRAP[0], TRAP[2]), TRAP[1]), TR, sep ? 8 : 10, sep ? 5 : 6, sep ? 26 : 38, osier);
  if (!sep) { const pv = f.w(TRAP[0] + 0.03, TRAP[1] - TR + 0.01, TRAP[2] + 0.055), g = up(f.on(K.sway(pv, [0.5, 0, 1], 0.16, 1.3), pv).sub(TRAP[0] + 0.03, TRAP[2] + 0.055, PI - 0.3), TRAP[1] - TR - 0.225); folk(T, g, 0, 0, 0, col[2], { step: 0.03, legs: 0x3a4a6a, L: [-0.045, 0.235, 0.03], R: [0.04, 0.235, 0.03] }); }

  // le cercle : le bol, celui qui raconte, ceux qui rient ; la grand-mère et la lumière sous sa natte
  const cx = 0.02, cz = 0.16, seat = (a: number, r = 0.215): [number, number, number] => [cx + Math.sin(a) * r * 1.1, cz + Math.cos(a) * r, a + PI]; { const g = t.sub(cx, cz); for (let k = 0; k < (sep ? 4 : 7); k++) { const a = (k / (sep ? 4 : 7)) * PI * 2; g.wall(0.009, 0.006, 0.026, 4, Math.cos(a) * 0.044, 0, Math.sin(a) * 0.044, P1.carvedD); } g.wall(0.078, 0.044, 0.032, 10, 0, 0.02, 0, 0x7a4a2a); g.wall(0.079, 0.079, 0.006, 10, 0, 0.05, 0, 0x9a6438); g.add(new THREE.CircleGeometry(0.075, 10).rotateX(-PI / 2), 0, 0.048, 0, 0xb0a084); }
  { const [x, z, r0] = seat(-1.5); folk(K, t, x, z, r0, col[0], { sit: true, L: [-0.08, 0.13, 0.05], R: [0.085, 0.16, 0.04], work: { s: 1, amp: 0.4, freq: 1.1 } }); } { const [x, z, r0] = seat(-2.6); folk(T, t, x, z, r0, col[1], { sit: true, long: true, skirt: col[1], L: [-0.03, 0.05, 0.05], R: [0.03, 0.085, 0.045] }); } { const [x, z, r0] = seat(2.5); folk(T, t, x, z, r0, col[3], { sit: true, L: [-0.04, 0.03, 0.05], R: [0.05, 0.05, 0.05] }); }
  { const [x, z, r0] = seat(1.45); folk(T, t, x, z, r0 + 0.2, col[2], { sit: true, L: [-0.03, 0.11, 0.05], R: [0.03, 0.11, 0.05] }); half(t, x - 0.045, 0.115, z - 0.01, 0.85); }
  { const [x, z, r0] = seat(0.35, 0.235), g = elder(T, t, x, z, r0 - 1.25, cream, { sit: true, bun: true, skirt: accent, L: [-0.02, 0.05, 0.075], R: [0.025, 0.05, 0.075] }); facet(g, [[-0.05, 0.003, 0.05], [0.05, 0.003, 0.05], [0.05, 0.04, 0.125], [-0.05, 0.034, 0.12]], 0xcfae6c, true); phone(g, 0.0, 0.036, 0.07, 0, -1.2, 0, 1.15); }
  { const [x, z, r0] = seat(-0.45, 0.225); folk(T, t, x, z, r0, 0xe8d8b0, { sit: true, hat: 'brim', hatColor: 0xd8b878, L: [-0.045, 0.11, 0.045], R: [0.045, 0.03, 0.05] }); half(t, x + 0.034, 0.105, z - 0.05, 0.85); }
  if (sep) { f.box(0.02, 0.3, 0.02, 0.43, 0, 0.43, P4.glulam); f.box(0.05, 0.05, 0.05, 0.43, 0.3, 0.43, LIT, true); return; }
  // à l'entrée : l'homme d'affaires en a sorti quatre, l'hôtesse attend le cinquième, son panier tendu
  { const x = 0.29, z = 0.4; folk(T, t, x, z, 0.75, accent, { long: true, skirt: accent, L: [-0.045, 0.1, 0.075], R: [0.045, 0.1, 0.075] }); const g = t.sub(x, z, 0.75); g.wall(0.046, 0.036, 0.034, 8, 0, 0.075, 0.1, osier); for (let k = 0; k < 4; k++) phone(g, -0.026 + k * 0.017, 0.112, 0.094 + (k % 2) * 0.014, k * 0.4 - 0.5, -0.25, k + 1, 0.85); }
  { const x = 0.42, z = 0.455; folk(T, t, x, z, -1.9, 0x3a4a5c, { legs: 0x2c3440, L: [-0.012, 0.125, 0.045], R: [0.012, 0.12, 0.045] }); phone(t.sub(x, z, -1.9), 0, 0.13, 0.052, PI, 0.1, 1, 0.9); }
  // la vie autour : le chien endormi sous la nasse, les planches de surf, les bacs, les lampions
  { const g = t.sub(-0.32, 0.36, 0.7); g.add(new THREE.OctahedronGeometry(0.036).scale(1.5, 0.62, 0.95), 0, 0.02, 0, 0xc8a070); g.box(0.034, 0.022, 0.028, 0.05, 0, 0.014, 0xc8a070); g.box(0.014, 0.012, 0.018, 0.07, 0, 0.014, 0x9a7448); for (const s of [-1, 1]) g.box(0.014, 0.005, 0.01, 0.044, 0.022, 0.014 + s * 0.012, 0x9a7448); g.tube([-0.045, 0.01, 0.0], [-0.03, 0.006, 0.04], 0.006, 0xc8a070, false, 3); }
  for (const [x, c, h, a] of [[0.4, 0xf2ece0, 0.34, 0.1], [0.44, accent, 0.3, 0.16]] as number[][]) { const g = f.sub(x + 0.05, 0.12, -PI / 2 + 0.2), w = 0.032, P: V3[] = [[-w * 0.6, 0.0, 0.07], [w * 0.6, 0.0, 0.07], [w, h * 0.35, 0.05], [w * 0.85, h * 0.75, 0.03], [0, h, 0.012 + a * 0.05], [-w * 0.85, h * 0.75, 0.03], [-w, h * 0.35, 0.05]]; facet(g, P, c, true); facet(g, [[-0.003, 0.01, 0.0715], [0.003, 0.01, 0.0715], [0.003, h * 0.75, 0.0325], [-0.003, h * 0.75, 0.0325]], 0x4a3a2a, true); }
  for (const [x, z] of [[-0.42, 0.42], [0.44, -0.2]]) { f.box(0.07, 0.05, 0.07, x, Y4, z, P4.concrete); fern(up(f, Y4 + 0.046), x, z, 0.06, 2801 + x * 9, 0x5e9a4a); }
  for (let k = 0; k < 7; k++) { const x = -0.4 + k * 0.135, y = (x < 0.06 ? 0.63 - ((x + 0.49) / 0.55) * 0.19 : 0.45 + ((x - 0.06) / 0.43) * 0.13) - 0.03, d = 0.03 + (k % 2) * 0.02; f.tube([x, y + 0.02, -0.05], [x, y - d, -0.05], 0.0018, BLACK, false, 3); f.ball(0.0155, x, y - d - 0.012, -0.05, 0xffe2a0, true); }

  if (!K.far) return;
  const Q = new Lean(K.far()); Q.shell('b', 0.95, Y4, 0.93, 0, 0, 0, wood); Q.add(new THREE.CircleGeometry(0.26, 8).rotateX(-PI / 2), cx, Y4 + 0.003, cz, 0xe4d0a0); for (const [a, b] of [[[-0.49, 0.66], [0.06, 0.47]], [[0.06, 0.47], [0.49, 0.6]]]) { facet(Q, [[a[0], a[1], -0.04], [b[0], b[1], -0.04], [b[0], b[1], -0.47], [a[0], a[1], -0.47]], wood, true); facet(Q, [[a[0], a[1] - 0.02, -0.04], [b[0], b[1] - 0.02, -0.04], [b[0], b[1], -0.04], [a[0], a[1], -0.04]], cream, true); } facet(Q, [[-0.4, 0.638, -0.12], [-0.07, 0.524, -0.12], [-0.07, 0.524, -0.36], [-0.4, 0.638, -0.36]], P4.solar);
  Q.box(0.6, 0.3, 0.02, 0.02, Y4, -0.42, cream); Q.box(0.5, 0.112, 0.1, 0.02, Y4, -0.27, dark(wood, 0.9)); for (const z of [-0.09, -0.42]) for (const x of [-0.38, 0.41]) Q.tube([x, Y4, z], [x * 1.12, 0.58, z], 0.014, P4.glulamD, false, 3); { const P: V3[] = [[-0.44, 0, 0.02], [-0.39, 0.74, 0.05], [-0.2, 1.05, 0.125], TIP]; for (let i = 0; i + 1 < P.length; i++) Q.tube(P[i], P[i + 1], 0.015, P4.glulam, false, 3); }
  Q.tube(TIP, [TRAP[0], TRAP[1] + TR * 0.9, TRAP[2]], 0.005, cream, false, 3); fullTrap(up(Q.sub(TRAP[0], TRAP[2]), TRAP[1]), TR, 6, 4, 16, osier, false); Q.cyl(0.078, 0.05, 0.05, 6, cx, Y4, cz, 0x7a4a2a); ([[-1.5, col[0]], [-2.6, col[1]], [2.5, col[3]], [1.45, col[2]], [0.35, cream], [-0.45, 0xe8d8b0]] as [number, number][]).forEach(([a, c]) => { const [x, z] = seat(a); dot(Q, x, Y4, z, c, 0.085, c === cream ? 0xe8e4dc : undefined); }); dot(Q, 0.29, Y4, 0.4, accent); dot(Q, 0.42, Y4, 0.455, 0x3a4a5c); Q.shell('b', 0.8, 0.02, 0.02, 0, 0.48, -0.05, 0xffe2a0, true);
}

export const MODELS: MahinaMaquettes = { tavern: { size: 1, ages: { 2: smokeTale, 3: parrotTales, 4: phoneTrap, 5: tooBig } } };
