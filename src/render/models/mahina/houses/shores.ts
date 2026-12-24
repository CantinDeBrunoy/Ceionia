import * as THREE from 'three';
import type { V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk } from '../../../barber';
import { P0, P1, cloth, dark } from '../kit';
import { torch, basket, canoeHull, chips, cocoLamp, cocotier, facet, fern, gourd, hen, lash, log, nuts, palmRoof, smokeAt, soil, soup, stone, up, vaa } from '../pieces';
import { type Home, FLOWERS, palm, banana, dot, fishes, hibiscus, ladder, net, pans, plain, rod, rolls, sheetOf, tapaFrame, taros, thatch, umu } from './kit';

/**
 * Les Premiers Rivages, le fare de palmes. Six formes, que l'on reconnaît de loin à leur toit : 0, l'ovale dont le toit descend
 * jusqu'au sol ; 1, le rond ouvert sur ses poteaux ; 2, la hutte sur pilotis ; 3, l'abri en A de palmes encore vertes ; 4,
 * l'appentis du pêcheur ; 5, les deux jumeaux et leur tonnelle.
 *
 * Une sur dix, « on vient de s'installer » :
 * - 0, 2 et 4, le cocotier a poussé : on avait attaché le fare à un petit cocotier. Il a grandi, la maison est restée en haut.
 * - 1, 3 et 5, les pieds : la famille est trop grande pour le fare. Tout le monde dort, des pieds dépassent tout autour.
 */
const PI = Math.PI, NIGHT = 0x2a201a, EMBER = 0xffa04a, SKIN = 0xb87f58;
const ROOF = [0xc4a468, 0xd0b478, 0x94784c, 0x8f9a4c, 0xa89c80, 0xcaa65c];

/** L'entrée basse : deux perches, un petit toit de palmes, le noir du dedans et la lueur du foyer */
function mouth(f: Lean, x: number, z: number, c: number, w = 0.075, h = 0.15, d = 0.11, seed = 3) {
  const [a, b] = pans(x, h - 0.045, z - 0.05, z + d, w + 0.018, 0.085, 0.02); thatch(f, a, 2, 2, c, seed); thatch(f, b, 2, 2, c, seed + 2);
  for (const e of [-1, 1]) { rod(f, [x + e * w, 0, z + d - 0.02], [x + e * (w - 0.006), h, z + d - 0.02], 0.008, P0.post); rod(f, [x + e * (w + 0.026), h - 0.05, z + d + 0.004], [x - e * 0.03, h + 0.085, z + d + 0.004], 0.006, P0.postD); }
  facet(f, [[x - w, 0, z + 0.052], [x + w, 0, z + 0.052], [x + w * 0.9, h - 0.035, z + 0.052], [x, h + 0.02, z + 0.052], [x - w * 0.9, h - 0.035, z + 0.052]], NIGHT); facet(f, [[x - w * 0.62, 0.004, z + 0.054], [x + w * 0.62, 0.004, z + 0.054], [x + w * 0.5, h * 0.55, z + 0.054], [x, h * 0.86, z + 0.054], [x - w * 0.5, h * 0.55, z + 0.054]], EMBER, false, true); for (let i = 0; i < 3; i++) f.add(new THREE.OctahedronGeometry(0.009), x - 0.028 + i * 0.028, h - 0.006 - (i % 2) * 0.012, z + d + 0.008, 0xf4ead8);
}
/** Foyer entre trois pierres. 40 triangles */
function hearth(f: Lean, x: number, y: number, z: number) { const g = up(f, y); for (let i = 0; i < 3; i++) stone(g, x + Math.cos(i * 2.1) * 0.03, 0, z + Math.sin(i * 2.1) * 0.03, 0.017, P0.basalt, i + 5); g.cone(0.022, 0.064, 5, x, 0.004, z, EMBER, true); g.cone(0.012, 0.044, 4, x + 0.014, 0.004, z + 0.01, 0xffd08a, true); g.add(new THREE.CircleGeometry(0.034, 6).rotateX(-PI / 2), x, 0.005, z, 0xe8602a, true); }
/** Natte par terre et sa bordure. 4 triangles */
function mat(f: Lean, x: number, y: number, z: number, w: number, d: number, ry = 0, c = P1.mat) { const g = f.sub(x, z, ry); g.shell('rlbdf', w, 0.001, d, 0, y, 0, dark(c, 0.72)); g.shell('rlbdf', w - 0.02, 0.0015, d - 0.02, 0, y, 0, c); }
/** Store de palmes tressées, baissé à demi */
function blind(f: Lean, x: number, y: number, z: number, w: number, h: number, ry: number, c = P0.thatchL) { const g = f.sub(x, z, ry), at = (u: number, v: number, o = 0): V3 => [u * w, y + v * h, o]; facet(g, [at(-0.5, 0), at(0.5, 0), at(0.5, 1), at(-0.5, 1)], c, true); for (let i = 0; i < 3; i++) facet(g, [at(-0.5, 0.12 + i * 0.3, 0.002), at(0.5, 0.12 + i * 0.3, 0.002), at(0.5, 0.2 + i * 0.3, 0.002), at(-0.5, 0.2 + i * 0.3, 0.002)], dark(c, 0.76)); }

/** 0, l'ovale : le toit descend jusqu'au sol */
function oval(h: Home) { const { f, s } = h, c = ROOF[0]; palmRoof(f, -s * 0.03, 0.022, -0.1, 0.19, 0.265, 0.47, { c, rows: 5, segs: 6 }); mouth(f, -s * 0.03, 0.12, c); mat(f, s * 0.2, 0.004, 0.2, 0.12, 0.08, 0.5); gourd(f, s * 0.2, 0.004, 0.2, 1.1); gourd(f, s * 0.24, 0.004, 0.17, 0.85, 0xc89a50); vaa(f, s * 0.25, 0, 0.36, 0.36, { ry: s * 0.12 }); }
/** 1, le rond : le toit pointu sur ses poteaux, ouvert devant, les stores baissés derrière */
function round(h: Home) {
  const { f, s } = h, c = ROOF[1], z0 = -0.07, y = 0.028; f.cup(0.275, 0.29, y, 12, 0, 0, z0, P0.basaltL); f.add(new THREE.CircleGeometry(0.245, 12).rotateX(-PI / 2), 0, y + 0.002, z0, 0xd8c49a); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.1; stone(f, Math.cos(a) * 0.285, 0, z0 + Math.sin(a) * 0.285, 0.03, i % 2 ? P0.basalt : 0x5a5650, i + 20, 0.8); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2 + PI / 2 + PI / 9; f.wall(0.0105, 0.012, 0.17, 5, Math.cos(a) * 0.235, y, z0 + Math.sin(a) * 0.235, P0.post); } for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * 0.7; blind(f, Math.cos(a) * 0.236, 0.075, z0 + Math.sin(a) * 0.236, 0.155, 0.12, PI / 2 - a); }
  palmRoof(f, 0, y + 0.17, z0, 0, 0.315, 0.35, { c, rows: 5, segs: 6 }); for (const e of [-1, 1]) rod(f, [-e * 0.02, 0.535, z0], [e * 0.055, 0.61, z0], 0.007); hearth(f, s * 0.12, 0, 0.29); mat(f, -s * 0.13, y + 0.003, z0 + 0.02, 0.1, 0.17, s * 0.2, 0xb8864a); mat(f, s * 0.13, y + 0.003, z0 - 0.02, 0.1, 0.17, -s * 0.3); up(f, y).shell('b', 0.05, 0.02, 0.03, -s * 0.13, 0, z0 - 0.04, P0.post); gourd(f, s * 0.07, y, z0 - 0.12, 1.1);
  for (const e of [-1, 1]) cocoLamp(f, e * 0.09, y + 0.09, z0 + 0.225, 0.07); vaa(f, -s * 0.22, 0, 0.34, 0.38, { ry: s * 0.15, c: 0x7a5a40 });
}
/** 2, la hutte sur pilotis : l'échelle, les murs tressés, la pirogue et les filets à l'ombre dessous */
function stilts(h: Home) {
  const { f, s } = h, c = ROOF[2], y = 0.24, x = -s * 0.04, z = -0.1; for (const a of [-0.17, 0, 0.17]) for (const b of [-0.13, 0.13]) rod(f, [x + a * 1.06, 0, z + b * 1.08], [x + a, y + 0.02, z + b], 0.013, P0.post); for (const b of [-0.13, 0.13]) { rod(f, [x - 0.17, 0.03, z + b], [x, y, z + b], 0.007); rod(f, [x + 0.17, 0.03, z + b], [x, y, z + b], 0.007); }
  f.shell('', 0.44, 0.018, 0.37, x, y, z + 0.015, P0.bamboo); for (let i = 0; i < 5; i++) f.shell('rlbdf', 0.006, 0.001, 0.36, x - 0.17 + i * 0.085, y + 0.0185, z + 0.015, P0.postD);
  const g = up(f, y + 0.018); g.shell('bt', 0.33, 0.13, 0.25, x, 0, z - 0.02, 0xc8a86c); for (let i = 0; i < 7; i++) g.plate(0.008, 0.13, 0.006, x - 0.15 + i * 0.05, 0, z + 0.106, i % 2 ? P0.postD : dark(P1.mat, 0.8)); for (const e of [-1, 1]) for (let i = 0; i < 2; i++) g.shell('b', 0.004, 0.07, 0.03, x + e * 0.166, 0.03, z - 0.06 + i * 0.08, EMBER, true); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) g.plate(0.008, 0.13, 0.006, x + e * 0.169, 0, z - 0.1 + i * 0.08, P0.postD, false, 0, (e * PI) / 2);
  g.shell('bd', 0.09, 0.115, 0.012, x + s * 0.06, 0, z + 0.107, NIGHT); g.shell('rlbdt', 0.05, 0.06, 0.002, x + s * 0.06, 0.004, z + 0.114, EMBER, true); blind(g, x - s * 0.09, 0.05, z + 0.115, 0.09, 0.065, 0); palmRoof(g, x, 0.125, z - 0.015, 0.14, 0.215, 0.27, { c, rows: 4, segs: 5 });
  ladder(f, [x + s * 0.06, 0, z + 0.33], [x + s * 0.06, y + 0.02, z + 0.2], 4, 0.055); canoeHull(f, x, 0.03, z - 0.02, 0.44, 0.034, 0.05, 0x9a6a44, { ry: 0.12 }); for (const e of [-0.12, 0.12]) f.tube([x + e, 0.016, z - 0.09], [x + e, 0.016, z + 0.06], 0.014, P0.postD, false, 5);
  g.shell('b', 0.08, 0.005, 0.07, x - s * 0.13, 0, z + 0.155, P1.mat); gourd(g, x - s * 0.17, 0, z + 0.16, 0.9); net(f, s * 0.35, -0.1, 0.22, PI / 2 + s * 0.1, 0.2);
}
/** 3, l'abri en A : deux pans de palmes vertes jusqu'au sol, le faîte qui monte vers la rue */
function tent(h: Home) {
  const { f, s } = h, c = ROOF[3], x = s * 0.02, y = 0.36, [a, b] = pans(x, 0.012, -0.36, 0.13, 0.27, y, 0.12); thatch(f, a, 6, 5, c, 41, { light: 0xc8c070, lift: 0.016 }); thatch(f, b, 6, 5, c, 47, { light: 0xc8c070, lift: 0.016 });
  facet(f, [[x + 0.25, 0, -0.345], [x - 0.25, 0, -0.345], [x, y + 0.01, -0.345]], 0x9a8a50); for (let i = 0; i < 4; i++) facet(f, [[x + 0.2 - i * 0.045, 0.05 + i * 0.075, -0.347], [x - 0.2 + i * 0.045, 0.05 + i * 0.075, -0.347], [x - 0.19 + i * 0.045, 0.066 + i * 0.075, -0.347], [x + 0.19 - i * 0.045, 0.066 + i * 0.075, -0.347]], 0x6f7a3a);
  for (const z of [0.115, -0.34]) for (const e of [-1, 1]) { const t = z > 0 ? y + 0.12 : y, L = 1.17; rod(f, [x + e * 0.275, 0, z], [x + e * (0.275 - 0.275 * L), t * L + 0.012, z], 0.011, P0.post); } rod(f, [x, y + 0.02, -0.4], [x, y + 0.155, 0.19], 0.012, P0.postD); lash(f, [x, y + 0.02, -0.4], [x, y + 0.155, 0.19], 0.87, 0.013, [P0.sennit, P0.sennit]); rod(f, [x - 0.17, 0.17, 0.118], [x + 0.17, 0.17, 0.118], 0.008, P0.post);
  facet(f, [[x - 0.23, 0.002, -0.3], [x + 0.23, 0.002, -0.3], [x, 0.33, -0.3]], NIGHT); mat(f, x, 0.004, -0.05, 0.36, 0.3); hearth(f, x + s * 0.05, 0.003, 0.02); rolls(f, x - s * 0.12, -0.12, 0.2, 3); for (let i = 0; i < 3; i++) f.add(new THREE.OctahedronGeometry(0.019).scale(0.55, 1.4, 0.4), x - 0.07 + i * 0.07, 0.128, 0.118, [0xc88a6a, 0xb8a890, 0x9aa0a4][i]);
  cocoLamp(f, x, 0.3, 0.11, 0.06); vaa(f, -s * 0.23, 0, 0.32, 0.36, { ry: -s * 0.3, c: 0x8a5a3a });
}
/** 4, l'appentis du pêcheur : un seul pan, haut sur la rue, le lit de perches et les filets à l'ombre */
function lean(h: Home) {
  const { f, s } = h, c = ROOF[4], w = 0.33, x = -s * 0.02, z0 = -0.36, z1 = 0.13, y0 = 0.19, y1 = 0.37; thatch(f, [[x + w, y0 - 0.02, z0 - 0.04], [x - w, y0 - 0.02, z0 - 0.04], [x - w - 0.02, y1, z1 + 0.05], [x + w + 0.02, y1, z1 + 0.05]], 7, 7, c, 61, { lift: 0.016, light: 0xd8ccac });
  for (const e of [-0.29, 0, 0.29]) { rod(f, [x + e, 0, z1], [x + e, y1 - 0.02, z1], 0.013, P0.post); rod(f, [x + e, 0, z0], [x + e, y0, z0], 0.012, P0.post); rod(f, [x + e, y0 - 0.006, z0 - 0.02], [x + e, y1 - 0.014, z1 + 0.03], 0.008); } rod(f, [x - w, y1 - 0.024, z1], [x + w, y1 - 0.024, z1], 0.01, P0.post); for (let i = 0; i < 4; i++) rod(f, [x - w, y0 + 0.048 + i * 0.05, z0 + 0.09 + i * 0.137], [x + w, y0 + 0.048 + i * 0.05, z0 + 0.09 + i * 0.137], 0.0045);
  facet(f, [[x - 0.3, 0, z0 + 0.012], [x + 0.3, 0, z0 + 0.012], [x + 0.3, y0, z0 + 0.012], [x - 0.3, y0, z0 + 0.012]], 0xb89a62, true); { const X = x + s * 0.3, q: V3[] = [[X, 0, z0], [X, 0, z1 - 0.1], [X, 0.3, z1 - 0.1], [X, y0, z0]]; facet(f, q, 0xc2a468, true); for (let i = 0; i < 4; i++) rod(f, [X + s * 0.004, 0, z0 + 0.06 + i * 0.09], [X + s * 0.004, y0 + 0.005 + i * 0.032, z0 + 0.06 + i * 0.09], 0.004); }
  { const T: number[] = []; for (let i = 0; i < 17; i++) { const u = x - w + ((i + 0.5) * w) / 8.5, l = 0.035 + H(i, 9) * 0.03; T.push(u - 0.02, y1 + 0.012, z1 + 0.054, u + (H(i, 3) - 0.5) * 0.02, y1 - l, z1 + 0.062, u + 0.02, y1 + 0.012, z1 + 0.054); } soup(f, T, 0, 0, 0, dark(c, 0.9)); cocoLamp(f, x + s * 0.12, y1 - 0.08, z1 - 0.02, 0.05); }
  // le lit de perches, la table basse et ses poissons, le filet qui pend de la poutre
  for (let i = 0; i < 6; i++) rod(f, [x + s * 0.03, 0.075, z0 + 0.07 + i * 0.036], [x + s * 0.27, 0.075, z0 + 0.07 + i * 0.036], 0.009, P0.bamboo); for (const a of [0.05, 0.25]) f.shell('bt', 0.016, 0.07, 0.2, x + s * a, 0, z0 + 0.16, P0.postD); mat(f, x + s * 0.15, 0.086, z0 + 0.16, 0.2, 0.17); f.shell('b', 0.05, 0.022, 0.12, x + s * 0.235, 0.087, z0 + 0.16, 0xe0cfa4);
  const n = f.sub(x - s * 0.15, z1); sheetOf(n, [[-0.13, 0.1, 0.02], [0, 0.07, 0.03], [0.13, 0.1, 0.02], [0.135, y1 - 0.03, 0], [-0.135, y1 - 0.03, 0]], 0x9a9078); for (let i = 0; i < 5; i++) for (const e of [-1, 1]) facet(n, [[-0.1 + i * 0.05, 0.1, 0.027], [-0.094 + i * 0.05, 0.1, 0.027], [-0.097 + i * 0.05 + e * 0.035, y1 - 0.035, 0.004]], 0x5e5646, false); for (let i = 0; i < 4; i++) n.add(new THREE.OctahedronGeometry(0.014), -0.11 + i * 0.073, 0.092 - (i % 3 ? 0.014 : 0), 0.026, 0xb0603a);
  hearth(f, x + s * 0.1, 0.003, 0.06); vaa(f, s * 0.16, 0, 0.32, 0.44, { ry: -s * 0.08, c: 0x7f5f44 }); rod(f, [-s * 0.42, 0, 0.2], [-s * 0.3, 0.46, 0.13], 0.005, P0.bamboo);
}
/** 5, les jumeaux : le grand pour dormir, le petit pour la cuisine, la tonnelle entre les deux */
function twins(h: Home) {
  const { f, s } = h, c = ROOF[5]; palmRoof(f, -s * 0.17, 0.022, -0.12, 0.05, 0.215, 0.4, { c, rows: 5, segs: 5 }); mouth(f, -s * 0.17, 0.055, c, 0.062, 0.135, 0.1, 9); palmRoof(f, s * 0.25, 0.022, -0.23, 0, 0.165, 0.27, { c: ROOF[2], rows: 4, segs: 5 });
  const q = s * 0.24; facet(f, [[q - 0.045, 0.004, -0.077], [q + 0.045, 0.004, -0.077], [q + 0.03, 0.1, -0.133], [q - 0.03, 0.1, -0.133]], NIGHT); for (const [a, b] of [[0.06, 0.02], [0.4, 0.02], [0.06, 0.2], [0.4, 0.2]]) rod(f, [s * a, 0, b], [s * a, 0.19, b], 0.009, P0.post);
  for (const b of [0.02, 0.2]) rod(f, [s * 0.03, 0.19, b], [s * 0.43, 0.19, b], 0.007); for (let i = 0; i < 6; i++) { const u = s * (0.06 + i * 0.068); rod(f, [u, 0.2, -0.02], [u, 0.2, 0.24], 0.005, P0.bamboo); if (i % 3 !== 1) facet(f, [[u - 0.03, 0.208, 0.02], [u - 0.026, 0.204, 0.21], [u + 0.032, 0.208, 0.2], [u + 0.03, 0.212, 0.0]], i % 2 ? 0x7f9a48 : 0xa8a058, true); }
  hearth(f, s * 0.2, 0.003, 0.1); mat(f, s * 0.31, 0.004, 0.12, 0.13, 0.12, 0.2); f.cup(0.034, 0.022, 0.026, 8, s * 0.31, 0.005, 0.12, P1.carved); f.add(new THREE.CircleGeometry(0.03, 8).rotateX(-PI / 2), s * 0.31, 0.0318, 0.12, 0xe8d8a8); gourd(f, s * 0.37, 0.004, 0.06, 1.1); gourd(f, s * 0.33, 0.004, 0.04, 0.8, 0xc89a50); tapaFrame(f, -s * 0.25, 0.36, 0.22, s * 0.12, 0.17, h.k); cocoLamp(f, s * 0.05, 0.12, 0.2, 0.055);
}

/** Le jardin : le cocotier, un coin à chacun, les noix, la poule posée */
function garden(h: Home) {
  const { K, f, v, k, s } = h, seed = 1300 + v * 7 + k, leaf = 0x5f9440, back = v === 1 || v === 3 ? s : -s; soil(f, [[0, 0.16, 0.26], [s * 0.26, 0.3, 0.15], [-s * 0.28, 0.26, 0.14]], [P0.sand, 0xd8c8a4][k % 2], seed); palm(f, back * 0.41, -0.38, 0.62 + H(k, v) * 0.14, seed); if (k % 2) palm(f, -back * 0.43, -0.44, 0.52, seed + 3, { leaf: 0x6f9a3c, crown: 0.16 });
  const x = v === 0 || v === 1 || v === 3 ? s * 0.36 : -s * 0.36, z = v === 1 || v === 3 ? 0.26 : 0.27;
  hibiscus(f, back * 0.42, 0.06, 0.05, FLOWERS[(v + k) % 5]); hibiscus(f, -back * 0.43, -0.12, 0.042, FLOWERS[(v + k + 2) % 5]); if (v !== 5) for (let i = 0; i < 3; i++) log(f, [back * 0.29, 0.016 + (i === 2 ? 0.026 : 0), -0.28 + (i === 2 ? 0.016 : i * 0.032)], [back * 0.44, 0.016 + (i === 2 ? 0.026 : 0), -0.26 + (i === 2 ? 0.016 : i * 0.032)], 0.015);
  if ((k === 0 || (k === 1 && v === 5)) && v !== 3) smokeAt(K, f, x, 0.05, k ? 0.1 : z);
  if (k === 0) { umu(f, x, z, seed); nuts(f, back * 0.3, -0.42, 6, seed); } else if (k === 1) { if (v === 5) umu(f, x, 0.1, seed); else fishes(f, x, z - 0.06, 0.2, PI / 2 - s * 0.5, 4); nuts(f, back * 0.44, -0.18, 5, seed); } else if (k === 2) { if (v < 5) taros(f, x, z - 0.02, 0.15, 0.18, 6, seed); else fern(f, x, 0.12, 0.09, seed); banana(f, -back * 0.35, -0.35, 0.27, seed); } else { banana(f, -back * 0.35, -0.32, 0.25, seed); rolls(f, x, z - 0.04, 0.6, 3); }
  fern(f, -back * 0.3, -0.4, 0.085, seed + 1, leaf); fern(f, back * 0.42, -0.08, 0.065, seed + 2, dark(leaf, 0.9)); chips(f, s * 0.05, 0.3, 0.16, 7, 0xb09a70, seed); basket(f, -s * 0.06, 0, 0.23, 0.026, [0xe8a03a, 0xc88a6a, 0x8fae4a, 0xd8602a][k]); hen(f, -s * 0.07, 0.29, 0.6 + k, [0xa8603a, 0xe8dcc8, 0x4a3a30, 0xc88a48][k]);
}

/** Une paire de pieds qui dépasse du toit, plantes vers le dehors */
function feet(f: Lean, x: number, z: number, ry: number, k: number, y = 0) { const g = up(f.sub(x, z, ry, k), y); for (const e of [-1, 1]) { g.tube([e * 0.017, 0.018, -0.06], [e * 0.018, 0.016, 0.034], 0.0105, SKIN, false, 5); g.shell('', 0.021, 0.046, 0.016, e * 0.019, 0.004, 0.034, SKIN, false, -e * 0.16); g.shell('rlbdt', 0.015, 0.036, 0.001, e * 0.02, 0.008, 0.0512, 0xd8a888, false, -e * 0.16); } }
/** Les pieds : le fare est trop court, la famille est au complet */
function sceneFeet(h: Home) {
  const { K, f, v, s } = h, c = ROOF[v]; palmRoof(f, 0, 0.062, -0.08, 0.2, 0.25, 0.42, { c, rows: 5, segs: 6 }); for (let i = 0; i < 10; i++) { const a = i * 0.63 + 0.2; rod(f, [Math.cos(a) * 0.22 + Math.sign(Math.cos(a)) * 0.08, 0, -0.08 + Math.sin(a) * 0.22], [Math.cos(a) * 0.22 + Math.sign(Math.cos(a)) * 0.08, 0.08, -0.08 + Math.sin(a) * 0.22], 0.009, P0.post); } f.shell('rlbdf', 0.5, 0.001, 0.42, 0, 0.003, -0.08, dark(P1.mat, 0.5));
  const P: [number, number, number, number][] = [[-0.12, 0.165, 0, 1.25], [0.0, 0.17, 0.05, 0.8], [0.09, 0.168, -0.05, 1.05], [0.28, 0.08, 0.95, 0.75], [0.345, -0.04, 1.45, 1.15], [0.31, -0.2, 2.1, 0.9], [-0.3, 0.06, -0.95, 0.65], [-0.345, -0.08, -1.6, 1.1], [-0.28, -0.24, -2.4, 0.85], [0.1, -0.33, PI, 1.0], [-0.08, -0.33, PI, 1.2]]; for (const [x, z, r, k] of P) feet(f, x * s * 1.02 + Math.sin(r * s) * 0.03, z + Math.cos(r) * 0.03, r * s, k * 1.35);
  // la poule a pris la plus grande paire, le petit réveillé chatouille la suivante, sa grand-mère cherche où se coucher
  { const q = up(f, 0.078); hen(q, -s * 0.12, 0.235, s > 0 ? 0.4 : 2.7, 0xe8dcc8); }
  { const g = folk(K, f.sub(s * 0.1, 0.38, PI + s * 0.12, 0.72), 0, 0, 0, cloth(0, v), { sit: true, y: 0.02, R: [0.02, 0.09, 0.085], L: [-0.04, 0.1, 0.03] }); g.tube([0.02, 0.09, 0.085], [0.005, 0.055, 0.15], 0.0035, P0.tapa, false, 3); facet(g, [[0.005, 0.055, 0.15], [0.02, 0.05, 0.17], [-0.004, 0.034, 0.2], [-0.012, 0.05, 0.17]], 0xf4f0e8, true); }
  { const g = folk(K, f, -s * 0.31, 0.29, s * 1.9, 0x8a4a2a, { long: true, hair: 0xe8e4dc, L: [-0.03, 0.15, 0.05], R: [0.03, 0.15, 0.05] }); g.tube([-0.06, 0.15, 0.056], [0.06, 0.15, 0.056], 0.017, P1.mat, false, 6); }
  palm(f, -s * 0.42, -0.42, 0.68, 1310 + v); fern(f, s * 0.4, -0.38, 0.085, 71); nuts(f, s * 0.38, 0.3, 5, 3); gourd(f, s * 0.31, 0, 0.36, 1.1); torch(f, s * 0.4, 0, 0.22, 0.24); torch(f, -s * 0.42, 0, 0.16, 0.24); hibiscus(f, s * 0.43, -0.1, 0.045, FLOWERS[v % 5]); soil(f, [[0, 0.22, 0.27], [s * 0.3, 0.05, 0.16]], P0.sand, 1311);
}
/** Le cocotier a poussé : la maison en haut, l'échelle de corde, le foyer et la natte restés en bas */
function sceneGrown(h: Home) {
  const { K, f, v, s } = h, c = ROOF[v], y = 0.5, x = -s * 0.02, z = -0.08, L = 0.1, H1 = 1.12; soil(f, [[0, 0.02, 0.3], [s * 0.2, 0.26, 0.16]], P0.sand, 1330); cocotier(f, x, z, H1, 1331 + v, { lean: s * L, ry: 0, crown: 0.34 }); const X = x + s * L * 0.3;
  // le plancher, la maison percée par le tronc, ses amarres
  f.shell('', 0.4, 0.022, 0.34, X, y, z, P0.bamboo); for (let i = 0; i < 6; i++) f.shell('t', 0.012, 0.02, 0.38, X - 0.17 + i * 0.068, y - 0.018, z, P0.post); palmRoof(f, X, y + 0.045, z, 0.12, 0.2, 0.33, { c, rows: 4, segs: 6, ridge: false }); mouth(up(f, y + 0.022), X, z + 0.15, c, 0.055, 0.12, 0.07, 5); const T: V3 = [X + s * 0.005, y - 0.16, z]; for (const [a, b] of [[-0.18, -0.15], [0.18, -0.15], [-0.18, 0.15], [0.18, 0.15]]) rod(f, [T[0], T[1], T[2]], [X + a, y, z + b], 0.007, P0.postD); lash(f, [T[0], T[1] - 0.03, z], [T[0], T[1] + 0.05, z], 0.5, 0.024, [P0.sennit, dark(P0.sennit, 0.7), P0.sennit, dark(P0.sennit, 0.7)], 0.014);
  // le petit à la porte, celui qui monte, la vieille qui attend son tour avec le cochon sous le bras
  folk(K, f.sub(X + s * 0.1, z + 0.2, 0.2, 0.8), 0, 0, 0, cloth(0, v + 1), { sit: true, y: (y + 0.022) / 0.8, L: [-0.055, (y + 0.17) / 0.8, 0.03], R: [0.04, (y + 0.06) / 0.8, 0.05] }); const lx = X - s * 0.12, lz = z + 0.215; for (const e of [-1, 1]) f.tube([lx + e * 0.028, 0.02, lz + 0.03], [lx + e * 0.028, y + 0.02, lz - 0.03], 0.0035, P0.sennit, false, 3); for (let i = 0; i < 8; i++) { const t = (i + 0.6) / 8.4; f.tube([lx - 0.032, 0.02 + t * y, lz + 0.03 - t * 0.06], [lx + 0.032, 0.02 + t * y, lz + 0.03 - t * 0.06], 0.005, P0.bamboo, false, 4); }
  folk(K, f, lx, lz + 0.045, PI, cloth(0, v), { y: 0.2, step: 0.02, L: [-0.028, 0.36, 0.045], R: [0.028, 0.4, 0.05] }); folk(K, f, lx - s * 0.12, lz + 0.14, s * 2.2, 0x8a4a2a, { long: true, hair: 0xe8e4dc, L: [-0.03, 0.12, 0.05], R: [0.05, 0.22, 0.02] });
  // en bas, la place de l'ancienne maison : ses pierres, son foyer, le lit resté là ; le voisin qui n'en revient pas
  for (let i = 0; i < 11; i++) { const a = i * 0.58; stone(f, X + Math.cos(a) * 0.23, 0, z + Math.sin(a) * 0.2, 0.024, i % 2 ? P0.basalt : P0.basaltL, i + 3); } mat(f, X + s * 0.13, 0.004, z - 0.02, 0.1, 0.18); hearth(f, X - s * 0.1, 0.003, z - 0.04); folk(K, f, s * 0.31, 0.24, -s * 2.4, cloth(0, v + 2), { bald: true, L: [-0.05, 0.1, 0.03], R: [0.02, 0.2, 0.03] }); hen(up(f, y + 0.36), X - s * 0.03, z, 1.1, 0xe8dcc8);
  palm(f, s * 0.42, -0.4, 0.42, 1340, { crown: 0.15 }); nuts(f, -s * 0.36, -0.3, 6, 4); fern(f, -s * 0.36, -0.39, 0.085, 72); gourd(f, s * 0.36, 0, 0.36, 1); hibiscus(f, -s * 0.42, 0.0, 0.05, FLOWERS[v % 5]);
}

/** De loin : le toit, son entrée, le cocotier, la pirogue */
function far(h: Home, q: Lean) {
  const { v, k, s, scene } = h, c = ROOF[v], back = v === 1 || v === 3 ? s : -s; if (scene) { if (v % 2) { palmRoof(q, 0, 0.062, -0.08, 0.2, 0.265, 0.44, { c, far: true }); for (const [x, z, r] of [[-0.12, 0.18, 0], [0.09, 0.18, 0], [0.33, 0.03, 1.2], [-0.33, 0, -1.3], [0.3, -0.2, 2.1], [0, -0.34, PI]]) q.sub(x * s, z, r * s).shell('bd', 0.07, 0.05, 0.05, 0, 0, 0.015, SKIN); palm(q, -s * 0.42, -0.42, 0.68, 1310 + v, { far: true }); dot(q, s * 0.1, 0, 0.33, 0.13, cloth(0, v)); dot(q, -s * 0.31, 0, 0.29, 0.18, 0x8a4a2a); return; }
    const X = -s * 0.02 + s * 0.03, z = -0.08; cocotier(q, -s * 0.02, z, 1.12, 1331 + v, { lean: s * 0.1, ry: 0, crown: 0.34, far: true }); q.shell('d', 0.4, 0.03, 0.34, X, 0.49, z, P0.bamboo); palmRoof(q, X, 0.53, z, 0.12, 0.21, 0.34, { c, far: true }); q.shell('bd', 0.11, 0.12, 0.08, X, 0.52, z + 0.17, dark(c, 0.8)); q.shell('rlbdt', 0.06, 0.08, 0.002, X, 0.525, z + 0.212, EMBER, true); q.shell('tbd', 0.06, 0.5, 0.008, X - s * 0.12, 0, z + 0.22, P0.sennit); dot(q, X - s * 0.12, 0.2, z + 0.26, 0.17, cloth(0, v)); dot(q, s * 0.31, 0, 0.24, 0.17, cloth(0, v + 2)); dot(q, X - s * 0.24, 0, 0.275, 0.17, 0x8a4a2a); return; }
  palm(q, back * 0.41, -0.38, 0.62 + H(k, v) * 0.14, 1300 + v * 7 + k, { far: true }); const boat = (x: number, z: number, L: number, ry: number) => vaa(q, x, 0, z, L, { ry, far: true });
  const door = (x: number, z: number, w: number, y: number) => { q.shell('bd', w, y, 0.1, x, 0, z - 0.05, dark(c, 0.86)); q.shell('rlbdt', w * 0.6, y * 0.6, 0.002, x, 0.004, z + 0.001, EMBER, true); };
  if (v === 0) { palmRoof(q, -s * 0.03, 0.022, -0.1, 0.19, 0.28, 0.49, { c, far: true }); door(-s * 0.03, 0.23, 0.15, 0.17); boat(s * 0.25, 0.36, 0.36, s * 0.12); }
  else if (v === 1) { q.wall(0.28, 0.3, 0.03, 8, 0, 0, -0.07, P0.basaltL); q.wall(0.2, 0.2, 0.17, 6, 0, 0.03, -0.07, dark(P1.mat, 0.55)); q.shell('rlbdt', 0.12, 0.08, 0.002, 0, 0.04, 0.135, EMBER, true); palmRoof(q, 0, 0.198, -0.07, 0, 0.335, 0.37, { c, far: true }); boat(-s * 0.22, 0.34, 0.38, s * 0.15); }
  else if (v === 2) { const x = -s * 0.04; for (const a of [-0.17, 0.17]) for (const b of [-0.23, 0.03]) q.shell('tb', 0.026, 0.24, 0.026, x + a, 0, b, P0.post); q.shell('', 0.42, 0.02, 0.35, x, 0.24, -0.085, P0.bamboo); q.shell('tb', 0.33, 0.13, 0.25, x, 0.26, -0.12, 0xb89a62); q.shell('rlbdt', 0.07, 0.09, 0.002, x + s * 0.06, 0.262, 0.007, EMBER, true); palmRoof(q, x, 0.383, -0.115, 0.14, 0.23, 0.28, { c, far: true }); facet(q, [[x + s * 0.06 - 0.03, 0, 0.23], [x + s * 0.06 + 0.03, 0, 0.23], [x + s * 0.06 + 0.03, 0.25, 0.1], [x + s * 0.06 - 0.03, 0.25, 0.1]], P0.post, true); }
  else if (v === 3) { const x = s * 0.02; for (const w of pans(x, 0.012, -0.36, 0.14, 0.285, 0.38, 0.12)) plain(q, w, w[0][0] > x ? c : dark(c, 0.9)); facet(q, [[x - 0.24, 0, -0.3], [x + 0.24, 0, -0.3], [x, 0.36, -0.3]], NIGHT, true); q.shell('b', 0.1, 0.06, 0.05, x + s * 0.05, 0, 0.0, EMBER, true); boat(-s * 0.23, 0.32, 0.36, -s * 0.3); }
  else if (v === 4) { const x = -s * 0.02; plain(q, [[x + 0.33, 0.18, -0.4], [x - 0.33, 0.18, -0.4], [x - 0.35, 0.39, 0.18], [x + 0.35, 0.39, 0.18]], c); for (const e of [-0.29, 0.29]) q.shell('tb', 0.026, 0.38, 0.026, x + e, 0, 0.13, P0.post); q.shell('tb', 0.6, 0.18, 0.02, x, 0, -0.36, 0xb89a62); facet(q, [[x + s * 0.3, 0, -0.36], [x + s * 0.3, 0, 0.03], [x + s * 0.3, 0.32, 0.03], [x + s * 0.3, 0.19, -0.36]], 0xc2a468, true); facet(q, [[x - s * 0.15 - 0.13, 0.09, 0.14], [x - s * 0.15 + 0.13, 0.09, 0.14], [x - s * 0.15 + 0.13, 0.36, 0.13], [x - s * 0.15 - 0.13, 0.36, 0.13]], 0x9a9078, true); q.shell('b', 0.06, 0.05, 0.05, x + s * 0.1, 0, 0.06, EMBER, true); boat(s * 0.16, 0.32, 0.44, -s * 0.08); }
  else { palmRoof(q, -s * 0.17, 0.022, -0.12, 0.05, 0.23, 0.42, { c, far: true }); door(-s * 0.17, 0.155, 0.13, 0.15); palmRoof(q, s * 0.25, 0.022, -0.23, 0, 0.18, 0.28, { c: ROOF[2], far: true }); q.shell('d', 0.4, 0.012, 0.22, s * 0.23, 0.2, 0.11, 0x8f9a50); for (const a of [0.06, 0.4]) q.shell('tb', 0.02, 0.2, 0.02, s * a, 0, 0.2, P0.post); q.shell('b', 0.05, 0.04, 0.05, s * 0.2, 0, 0.1, EMBER, true); q.shell('b', 0.22, 0.13, 0.008, -s * 0.25, 0.04, 0.36, P0.tapa, false, 0, s * 0.12); }
}

export function shores(h: Home) { const { v, scene, K } = h; if (scene) (v % 2 ? sceneFeet : sceneGrown)(h); else { [oval, round, stilts, tent, lean, twins][v](h); garden(h); } if (K.far) far(h, new Lean(K.far())); }
