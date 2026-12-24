import * as THREE from 'three';
import type { V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk } from '../../../barber';
import { P0, P1, cloth, dark } from '../kit';
import { basket, carvedPost, chips, cocoLamp, facet, fern, gourd, hen, nuts, paepae, palmRoof, pig, posts, smokeAt, soil, stone, tapaBand, tapaRing, torch, up, vaa } from '../pieces';
import { type Home, FLOWERS, banana, dot, hibiscus, hips, ladder, palm, pans, plain, plane, reeds, rod, rolls, sheetOf, tapaFrame, taros, thatch, umu } from './kit';

/**
 * Le Temps des Marae, le fare sur son paepae de basalte. Six formes : 0, le long, ses poteaux sculptés et sa frise ; 1, le rond
 * au très haut toit pointu ; 2, le carré à quatre pans de palmes fraîches ; 3, celui qui tourne son bout arrondi vers la rue ;
 * 4, le fare et son grenier perché ; 5, les deux plateformes, la terrasse à l'ombre devant.
 *
 * Une sur dix, « la bonne tenue de la maison » :
 * - 0, 2 et 4, les petits pieds noirs : un enfant a marché dans l'encre, ses pas traversent le grand tapa tout neuf, montent le
 *   paepae, puis le toit. Il est assis en haut.
 * - 1, 3 et 5, la visite du chef : devant, tout est parfait. Derrière la belle étoffe, trois enfants retiennent le tas de tout ce
 *   qu'on a caché.
 */
const PI = Math.PI, INK = 0x201c1a, GLOW = 0xffa85a;
const ROOF = [0xc8a65e, 0xa39a82, 0xa3a55a, 0x8a6a42, 0xc09450, 0xdcc48a];

const mat = (f: Lean, x: number, y: number, z: number, w: number, d: number, ry = 0, c: number = P1.mat) => { const g = f.sub(x, z, ry); g.shell('rlbdf', w, 0.001, d, 0, y, 0, dark(c, 0.7)); g.shell('rlbdf', w - 0.02, 0.0015, d - 0.02, 0, y, 0, c); };
/** Bol de bois sur ses pieds, plein à ras bord */
const bowl = (f: Lean, x: number, y: number, z: number, r: number, fill: number) => { f.cup(r, r * 0.6, r * 0.7, 8, x, y + 0.008, z, P1.carved); f.add(new THREE.CircleGeometry(r * 0.88, 8).rotateX(-PI / 2), x, y + 0.0095 + r * 0.7, z, fill); };

/** 0, le long : la véranda de poteaux sculptés, la frise de tapa sous l'égout */
function long(h: Home) {
  const { f, s } = h, y = 0.1, z = -0.11, c = ROOF[0]; paepae(f, 0, -0.09, 0.88, 0.6, y, 21, { step: false }); const g = up(f, y + 0.012); g.shell('bt', 0.52, 0.17, 0.26, 0, 0, z - 0.04, dark(P1.mat, 0.8)); reeds(g, 0, 0, z + 0.092, 0.52, 0.17, 0, 10, { door: s * 0.1, gaps: 5 }); for (const e of [-1, 1]) reeds(g, e * 0.262, 0, z - 0.04, 0.26, 0.17, (e * PI) / 2, 5, { gaps: 2 });
  for (let i = 0; i < 5; i++) carvedPost(g, -0.34 + i * 0.17, 0, z + 0.215 - (i % 4 ? 0 : 0.06), 0.17, 0.014, { top: false }); tapaBand(g, 0, 0.135, z + 0.224, 0.36, 0.034); palmRoof(g, 0, 0.17, z, 0.34, 0.25, 0.34, { c, rows: 5, segs: 6 });
  mat(g, -s * 0.13, 0.001, z + 0.16, 0.16, 0.09); bowl(g, -s * 0.13, 0, z + 0.16, 0.026, 0xe8d8a8); gourd(g, s * 0.24, 0, z + 0.15, 1.2); gourd(g, s * 0.28, 0, z + 0.17, 0.9, 0xc89a50); for (const e of [-1, 1]) cocoLamp(g, e * 0.255, 0.1, z + 0.2, 0.06);
  for (let i = 0; i < 2; i++) f.shell('bd', 0.2 - i * 0.02, 0.05 - i * 0.012, 0.05, s * 0.1, 0, 0.27 - i * 0.02 - (i ? 0.02 : 0), P0.basaltL); f.shell('bd', 0.18, 0.075, 0.04, s * 0.1, 0, 0.228, dark(P0.basaltL, 1.1));
}
/** 1, le rond : deux anneaux de pierre, le mur frisé, le toit en flèche */
function spire(h: Home) {
  const { f, s } = h, z = -0.08, c = ROOF[1]; f.cup(0.385, 0.4, 0.05, 12, 0, 0, z, P0.basaltL); f.cup(0.31, 0.32, 0.1, 12, 0, 0, z, P0.basalt); f.add(new THREE.CircleGeometry(0.3, 12).rotateX(-PI / 2), 0, 0.102, z, P1.coral); for (let i = 0; i < 10; i++) { const a = i * 0.628; stone(f, Math.cos(a) * 0.372, 0.03, z + Math.sin(a) * 0.372, 0.028, i % 2 ? P0.basalt : 0x5a5650, i + 30, 0.7); }
  const g = up(f, 0.1); g.wall(0.205, 0.205, 0.17, 12, 0, 0, z, P1.mat); tapaRing(g, 0, 0.1, z, 0, 0.206, 0.045, { segs: 12 }); posts(g, 0, 0, z, 0, 0.262, 0.17, { n: 5, t: 0.012, c: P1.carved, skip: (_, b) => b > 0.24 }); g.shell('bd', 0.12, 0.155, 0.03, 0, 0, z + 0.2, P1.carved); g.shell('rlbdt', 0.09, 0.14, 0.001, 0, 0, z + 0.2155, 0x2a201a); g.shell('rlbdt', 0.066, 0.1, 0.001, 0, 0.002, z + 0.217, GLOW, true);
  for (const e of [-1, 1]) { g.shell('rlbdt', 0.03, 0.05, 0.001, e * 0.13, 0.035, z + 0.163, GLOW, true, 0, e * 0.67); carvedPost(g, e * 0.1, 0, z + 0.265, 0.15, 0.014, { top: false }); } palmRoof(g, 0, 0.17, z, 0, 0.31, 0.52, { c, rows: 7, segs: 6 }); carvedPost(g, 0, 0.7, z, 0.06, 0.012, { c: P1.carvedD });
  f.shell('bd', 0.16, 0.026, 0.05, 0, 0, z + 0.415, P0.basaltL); g.shell('bd', 0.13, 0.03, 0.05, 0, -0.052, z + 0.335, P0.basaltL); mat(g, s * 0.2, 0.004, z + 0.2, 0.09, 0.07, s * 0.7); for (const e of [-1, 1]) torch(f, e * 0.21, 0, 0.35, 0.26);
}
/** 2, le carré : quatre pans de palmes encore vertes, les arêtiers liés */
function square(h: Home) {
  const { f, s } = h, y = 0.08, z = -0.11, c = ROOF[2]; paepae(f, 0, z, 0.76, 0.64, y, 41, { top: P1.coralD, step: 0.2 }); const g = up(f, y + 0.012); g.shell('bt', 0.42, 0.18, 0.36, 0, 0, z, dark(P1.mat, 0.8)); reeds(g, 0, 0, z + 0.182, 0.42, 0.18, 0, 8, { door: 0, dw: 0.11, gaps: 4 }); for (const e of [-1, 1]) reeds(g, e * 0.212, 0, z, 0.36, 0.18, (e * PI) / 2, 6, { gaps: 3 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) carvedPost(g, a * 0.3, 0, z + b * 0.255, 0.16, 0.015, { top: false }); for (const a of [-0.11, 0.11]) carvedPost(g, a, 0, z + 0.265, 0.16, 0.013, { top: false }); const Q = hips(0, 0.155, z, 0.365, 0.325, 0.4, 0.07, 0.02); Q.forEach((q, i) => thatch(g, q, 5, i % 2 ? 5 : 6, c, 70 + i * 3, { light: 0xd8cc88, lift: 0.015 }));
  for (const a of [-1, 1]) for (const b of [-1, 1]) rod(g, [a * 0.375, 0.152, z + b * 0.335], [a * 0.068, 0.572, z + b * 0.02], 0.009, P0.bamboo); g.tube([-0.11, 0.568, z], [0.11, 0.568, z], 0.02, dark(c, 0.7), false, 6); for (const e of [-1, 1]) rod(g, [e * 0.1, 0.57, z], [e * 0.155, 0.64, z], 0.008); tapaBand(g, 0, 0.12, z + 0.275, 0.24, 0.03, { kind: 'losanges' });
  cocoLamp(g, -s * 0.2, 0.08, z + 0.25, 0.07); rolls(g, s * 0.2, z + 0.24, 0.1, 3); basket(g, -s * 0.25, 0, z + 0.21, 0.028, 0xe8a03a);
}
/** 3, le bout arrondi vers la rue : la capuche de palmes sur ses hauts poteaux, la pirogue rangée le long du mur */
function hood(h: Home) {
  const { f, s } = h, y = 0.12, x = -s * 0.09, z = -0.14, c = ROOF[3]; paepae(f, x, -0.09, 0.62, 0.7, y, 51, { step: 0.18 }); const g = up(f, y + 0.012); g.shell('bt', 0.32, 0.17, 0.34, x, 0, z - 0.06, dark(P1.mat, 0.8)); reeds(g, x, 0, z + 0.112, 0.32, 0.19, 0, 6, { door: 0, dw: 0.1, gaps: 3 }); for (const e of [-1, 1]) reeds(g, x + e * 0.162, 0, z - 0.06, 0.34, 0.17, (e * PI) / 2, 6, { gaps: 3 });
  for (const a of [-1.15, -0.55, 0.55, 1.15]) carvedPost(g, x + Math.sin(a) * 0.215, 0, z + 0.13 + Math.cos(a) * 0.215, 0.17, 0.016, { top: false }); palmRoof(g, x, 0.17, z + 0.025, 0.21, 0.25, 0.42, { c, ry: PI / 2, rows: 6, segs: 6 }); for (let i = 0; i < 4; i++) tapaBand(g, x + Math.sin(-0.85 + i * 0.57) * 0.222, 0.138, z + 0.13 + Math.cos(-0.85 + i * 0.57) * 0.222, 0.11, 0.03, { ry: -0.85 + i * 0.57 });
  cocoLamp(g, x, 0.08, z + 0.25, 0.09); mat(g, x - s * 0.1, 0.001, z + 0.22, 0.1, 0.1, 0.4); bowl(g, x - s * 0.1, 0, z + 0.22, 0.024, 0xd8a868); vaa(f, s * 0.33, 0.04, -0.2, 0.5, { ry: PI / 2 + (s > 0 ? PI : 0), c: 0x8a6048 }); for (const b of [-0.34, -0.06]) f.tube([s * 0.24, 0.02, b], [s * 0.42, 0.02, b], 0.02, P0.postD, false, 5);
}
/** 4, le fare et son grenier : les ignames au sec, là-haut, hors de portée des rats */
function larder(h: Home) {
  const { f, s } = h, y = 0.09, x = -s * 0.16, z = -0.1, c = ROOF[4]; paepae(f, x, -0.08, 0.6, 0.6, y, 61, { step: 0.16 }); const g = up(f, y + 0.012); g.shell('bt', 0.34, 0.17, 0.26, x, 0, z - 0.02, dark(P1.mat, 0.8)); reeds(g, x, 0, z + 0.112, 0.34, 0.17, 0, 7, { door: 0.02, gaps: 3 }); reeds(g, x + s * 0.172, 0, z - 0.02, 0.26, 0.17, (s * PI) / 2, 5, { gaps: 2 });
  for (const a of [-0.2, -0.07, 0.07, 0.2]) carvedPost(g, x + a, 0, z + 0.2, 0.17, 0.013, { top: false }); palmRoof(g, x, 0.17, z, 0.12, 0.245, 0.4, { c, rows: 5, segs: 6 }); cocoLamp(g, x - s * 0.13, 0.09, z + 0.19, 0.07); rolls(g, x + s * 0.2, z + 0.23, 0.2, 2);
  const X = s * 0.32, Z = -0.1, Y = 0.27; for (const a of [-1, 1]) for (const b of [-1, 1]) { f.wall(0.013, 0.017, Y, 6, X + a * 0.08, 0, Z + b * 0.09, P1.carved); f.cyl(0.034, 0.028, 0.014, 7, X + a * 0.08, Y - 0.03, Z + b * 0.09, P0.basaltL); } f.shell('', 0.25, 0.018, 0.27, X, Y, Z, P0.post); const q = up(f, Y + 0.018); q.shell('bt', 0.19, 0.13, 0.21, X, 0, Z, 0xc09a5e); reeds(q, X, 0, Z + 0.107, 0.19, 0.13, 0, 5, { door: 0, dw: 0.07 });
  const [a, b] = pans(X, 0.1, Z - 0.17, Z + 0.17, 0.15, 0.24, 0.03); thatch(q, a, 5, 4, dark(c, 0.86), 91); thatch(q, b, 5, 4, dark(c, 0.86), 94); facet(q, [[X + 0.1, 0.13, Z - 0.105], [X - 0.1, 0.13, Z - 0.105], [X, 0.32, Z - 0.105]], P1.carvedD); facet(q, [[X - 0.1, 0.13, Z + 0.106], [X + 0.1, 0.13, Z + 0.106], [X, 0.32, Z + 0.106]], P1.carvedD); for (const e of [-1, 1]) rod(q, [X + e * 0.165, 0.09, Z + 0.175], [X - e * 0.03, 0.4, Z + 0.178], 0.009, P1.carved);
  ladder(f, [X, 0, Z + 0.24], [X, Y + 0.02, Z + 0.135], 5, 0.05); for (let i = 0; i < 3; i++) f.add(new THREE.OctahedronGeometry(0.024).scale(0.8, 1.6, 0.8), X - 0.05 + i * 0.05, Y - 0.05, Z + 0.1, [0xa86a44, 0x9a5a3a, 0xb87a50][i]);
}
/** 5, les deux plateformes : la maison basse au fond, la terrasse et son ombrière devant */
function terraces(h: Home) {
  const { f, s } = h, c = ROOF[5], z = -0.24; paepae(f, 0, z, 0.88, 0.44, 0.17, 71, { step: false }); paepae(f, 0, 0.13, 0.88, 0.3, 0.06, 72, { top: P1.coralD, step: 0.16 }); for (let i = 0; i < 2; i++) f.shell('bd', 0.16, 0.045 + (1 - i) * 0.045, 0.04, -s * 0.24, 0.07, i * 0.035 - 0.0, P0.basaltL);
  const g = up(f, 0.182); g.shell('bt', 0.5, 0.15, 0.2, 0, 0, z, dark(P1.mat, 0.8)); reeds(g, 0, 0, z + 0.102, 0.5, 0.15, 0, 9, { door: -s * 0.17, gaps: 5 }); for (const e of [-1, 1]) reeds(g, e * 0.252, 0, z, 0.2, 0.15, (e * PI) / 2, 4, { gaps: 2 }); for (let i = 0; i < 4; i++) carvedPost(g, -0.3 + i * 0.2, 0, z + 0.17, 0.15, 0.013, { top: false }); palmRoof(g, 0, 0.15, z, 0.4, 0.2, 0.25, { c, rows: 4, segs: 5 });
  const X = s * 0.17, t = up(f, 0.072); for (const a of [-0.2, 0.2]) for (const b of [0.03, 0.24]) t.wall(0.01, 0.012, 0.2, 5, X + a, 0, b, P0.post); for (const b of [0.03, 0.24]) rod(t, [X - 0.24, 0.2, b], [X + 0.24, 0.2, b], 0.008); thatch(t, [[X - 0.25, 0.19, 0.285], [X + 0.25, 0.19, 0.285], [X + 0.25, 0.235, -0.0], [X - 0.25, 0.235, -0.0]], 3, 6, 0xa8a860, 81, { light: 0xd8cc88 });
  mat(t, X, 0.001, 0.14, 0.34, 0.17); bowl(t, X, 0.002, 0.14, 0.036, 0xb8946a); for (const e of [-1, 1]) t.shell('b', 0.05, 0.014, 0.05, X + e * 0.12, 0.002, 0.14, e > 0 ? P1.ochre : P0.tapaBrown); cocoLamp(t, X, 0.12, 0.23, 0.075); carvedPost(t, -s * 0.38, 0, 0.23, 0.2, 0.018, { face: true }); gourd(t, -s * 0.3, 0, 0.05, 1.3);
}

/** Le jardin : les taros dans leur eau, le cochon ou la poule, le four, le tapa qui sèche */
function garden(h: Home) {
  const { K, f, v, k, s } = h, seed = 1400 + v * 7 + k, back = v === 4 ? -s : v === 3 ? -s : s, c = [P0.sand, 0xd8c8a4][k % 2]; palm(f, back * 0.43, -0.44, 0.7 + H(k, v) * 0.14, seed, { crown: 0.19 }); if (k > 1) banana(f, -back * 0.35, -0.35, 0.28, seed); else fern(f, -back * 0.4, -0.4, 0.07, seed + 1);
  soil(f, [[0, 0.36, 0.14], [s * 0.3, 0.37, 0.11]], c, seed); const L = -s * 0.32, R = s * 0.32, z = 0.4; hibiscus(f, back * 0.45, -0.2, 0.042, FLOWERS[(v + k + 1) % 5]);
  if (v !== 1) torch(f, v === 5 ? -s * 0.12 : -s * 0.1 - (v === 3 ? 0.12 * s : 0), 0, 0.36, 0.24);
  if (k === 0) { taros(f, L, z, 0.26, 0.15, 8, seed, true); hibiscus(f, R + s * 0.1, 0.42, 0.045, FLOWERS[v % 5]); hen(f, R - s * 0.06, 0.4, 0.8, 0xe8dcc8); }
  else if (k === 1) { tapaFrame(f, L, z + 0.02, 0.24, s * 0.1, 0.19, v); pig(f, R, 0, 0.42, s > 0 ? 0.3 : 2.8); nuts(f, R + s * 0.11, 0.36, 5, seed); }
  else if (k === 2) { umu(f, R, z, seed); smokeAt(K, f, R, 0.05, z); taros(f, L, z + 0.01, 0.22, 0.14, 6, seed); basket(f, R - s * 0.11, 0, 0.42, 0.026, 0xe8a03a); }
  else { taros(f, R, z, 0.24, 0.15, 8, seed, true); rolls(f, L, 0.41, 0.15, 3); hen(f, L + s * 0.13, 0.42, 2, 0x4a3a30); hibiscus(f, L - s * 0.11, 0.38, 0.045, FLOWERS[(v + 2) % 5]); }
}

/** Empreinte d'un petit pied sur un plan : la plante et trois orteils. 9 triangles */
function print(f: Lean, at: (x: number, z: number) => V3, x: number, z: number, a: number, side: number) {
  const ca = Math.cos(a), sa = Math.sin(a), q = (u0: number, w0: number) => { const u = u0 * 1.4, w = w0 * 1.4; return at(x + u * ca + w * sa + side * 0.013 * ca, z - u * sa + w * ca - side * 0.013 * sa); }; facet(f, [q(-0.007, -0.016), q(0.007, -0.016), q(0.01, 0.006), q(0, 0.012), q(-0.01, 0.006)].reverse(), INK, true); for (let i = 0; i < 3; i++) facet(f, [q(-0.01 + i * 0.008, 0.015), q(-0.004 + i * 0.008, 0.015), q(-0.007 + i * 0.008, 0.022)].reverse(), INK, true);
}
/** Les petits pieds noirs : l'encre renversée, le tapa neuf, le paepae, le toit */
function scenePrints(h: Home) {
  const { K, f, v, s } = h, y = 0.09, z = -0.19, c = ROOF[v]; paepae(f, 0, -0.17, 0.86, 0.5, y, 81, { step: false }); const g = up(f, y + 0.012); g.shell('bt', 0.5, 0.17, 0.24, 0, 0, z - 0.03, dark(P1.mat, 0.8)); reeds(g, 0, 0, z + 0.092, 0.5, 0.17, 0, 9, { door: -s * 0.12, gaps: 5 }); for (const e of [-1, 1]) reeds(g, e * 0.252, 0, z - 0.03, 0.24, 0.17, (e * PI) / 2, 4, { gaps: 2 });
  for (let i = 0; i < 4; i++) carvedPost(g, -0.33 + i * 0.22, 0, z + 0.215, 0.16, 0.013, { top: false }); const Q = hips(0, 0.155, z, 0.42, 0.27, 0.36, 0.2, 0.012); Q.forEach((q, i) => thatch(g, q, 5, i % 2 ? 4 : 8, c, 100 + i * 3)); for (const a of [-1, 1]) for (const b of [-1, 1]) rod(g, [a * 0.43, 0.155, z + b * 0.28], [a * 0.2, 0.525, z + b * 0.014], 0.009, P0.bamboo); g.tube([-0.22, 0.52, z], [0.22, 0.52, z], 0.02, dark(c, 0.7), false, 6);
  // le grand tapa étalé, sa bordure, et la traversée
  const T = up(f, 0.006), w = 0.86, d = 0.3, tz = 0.29; T.shell('b', w, 0.004, d, 0, 0, tz, P0.tapa); for (const e of [-1, 1]) { for (let i = 0; i < 12; i++) { const u = -w / 2 + ((i + 0.5) * w) / 12; facet(T, [[u - 0.028, 0.0055, tz + e * (d / 2 - 0.006)], [u, 0.0055, tz + e * (d / 2 - 0.036)], [u + 0.028, 0.0055, tz + e * (d / 2 - 0.006)]], i % 2 ? P0.tapaBrown : P1.ochre, true); } T.shell('rlbdf', w - 0.02, 0.0005, 0.005, 0, 0.0045, tz + e * (d / 2 - 0.042), P0.tapaBlack); }
  const flatAt = (x: number, q: number): V3 => [x, 0.0062, q], path: [number, number, number][] = [[-0.33, 0.37, 1.2], [-0.27, 0.355, 1.4], [-0.21, 0.35, 1.9], [-0.15, 0.32, 1.6], [-0.09, 0.32, 1.1], [-0.035, 0.345, 1.4], [0.025, 0.345, 1.8], [0.08, 0.32, 2.2], [0.12, 0.275, 2.7], [0.135, 0.22, 3.0], [0.14, 0.165, 3.1]]; path.forEach(([x, q, a], i) => print(T, flatAt, x * s, q, a * s, i % 2 ? 1 : -1));
  print(g, (x, q) => [x, 0.0022, q], 0.14 * s, 0.04, PI, -1); print(g, (x, q) => [x, 0.0022, q], 0.14 * s, 0.0, PI, 1); { const at = plane(Q[0]), L = Math.hypot(0.27, 0.36), roof = (x: number, q: number): V3 => at((x + 0.42 * (1 - q) + 0.2 * q) / (0.84 * (1 - q) + 0.4 * q), q, 0.021); for (let i = 0; i < 6; i++) { const x = s * (0.14 - i * 0.012), w0 = 0.08 + i * 0.145; print(g, (u, q) => roof(u, w0 + (q - 0) / L), x, 0, 0, i % 2 ? 1 : -1); } }
  // le coupable, ses pieds noirs qui pendent ; le bol renversé ; la mère, la grand-mère à la loupe, le père qui regarde ailleurs
  { const k = 0.8, q = folk(K, f.sub(s * 0.06, z + 0.02, s * 0.15, k), 0, 0, 0, cloth(1, 1), { sit: true, y: (y + 0.545) / k, L: [-0.05, (y + 0.552) / k, -0.01], R: [0.05, (y + 0.552) / k, -0.01] }), Y = (y + 0.545) / k; for (const e of [-1, 1]) q.shell('', 0.022, 0.05, 0.032, e * 0.014, Y - 0.066, 0.052, INK); }
  bowl(f.sub(-s * 0.42, 0.42), 0, 0, 0, 0.026, INK); f.add(new THREE.CircleGeometry(0.05, 7).scale(1.3, 1, 1).rotateX(-PI / 2), -s * 0.4, 0.013, 0.385, INK);
  { const q = folk(K, f, -s * 0.43, 0.24, s * 1.9, cloth(1, 0), { long: true, L: [-0.05, 0.225, 0.03], R: [0.05, 0.235, 0.02] }); q.tube([0.05, 0.235, 0.02], [0.02, 0.29, 0.02], 0.007, P0.post, false, 4); } { const q = folk(K, f, s * 0.24, 0.31, -s * 1.7, 0x8a4a2a, { sit: true, y: 0.03, long: true, hair: 0xe8e4dc, L: [-0.02, 0.07, 0.09], R: [0.03, 0.12, 0.07] }); q.add(new THREE.TorusGeometry(0.018, 0.004, 3, 7), 0.03, 0.128, 0.078, P1.nacre); }
  folk(K, f, s * 0.44, 0.1, s * 1.2, cloth(1, 3), { L: [-0.03, 0.09, -0.03], R: [0.03, 0.09, -0.03] }); palm(f, -s * 0.44, -0.44, 0.74, 1470 + v, { crown: 0.19 }); fern(f, s * 0.4, -0.4, 0.07, 9); torch(f, s * 0.46, 0, 0.44, 0.22);
}
/** La visite du chef : la famille au garde-à-vous, le sable ratissé, et le tas derrière l'étoffe */
function sceneVisit(h: Home) {
  const { K, f, v, s } = h, y = 0.09, x = s * 0.17, z = -0.17, c = ROOF[v]; paepae(f, s * 0.14, -0.15, 0.62, 0.52, y, 86, { step: 0.16 }); const g = up(f, y + 0.012); g.shell('bt', 0.34, 0.17, 0.26, x, 0, z - 0.02, dark(P1.mat, 0.8)); reeds(g, x, 0, z + 0.112, 0.34, 0.17, 0, 7, { door: 0, gaps: 3 }); reeds(g, x + s * 0.172, 0, z - 0.02, 0.26, 0.17, (s * PI) / 2, 5, { gaps: 2 }); for (const a of [-0.2, -0.07, 0.07, 0.2]) carvedPost(g, x + a, 0, z + 0.2, 0.17, 0.013, { top: false }); tapaBand(g, x, 0.14, z + 0.212, 0.36, 0.03); palmRoof(g, x, 0.17, z, 0.12, 0.245, 0.38, { c, rows: 5, segs: 6 });
  // l'étoffe tendue, impeccable, et derrière elle tout le fourbi
  const X = -s * 0.31, Z = 0.1, W = 0.3, T = 0.3; for (const e of [-1, 1]) rod(f, [X + (e * W) / 2, 0, Z], [X + (e * W) / 2, T + 0.03, Z], 0.009, P1.carved); sheetOf(f, [[X - W / 2, 0.012, Z + 0.004], [X + W / 2, 0.012, Z + 0.004], [X + W / 2, T, Z + 0.004], [X - W / 2, T, Z + 0.004]], P0.tapa, 0.85); for (let i = 0; i < 3; i++) tapaBand(f, X, 0.045 + i * 0.09, Z + 0.008, W - 0.03, 0.055, { kind: i === 1 ? 'losanges' : 'dents' });
  const M: [number, number, number, number, number][] = [[0, 0, -0.14, 0.13, 0], [-0.07, 0.1, -0.12, 0.1, 1], [0.08, 0.11, -0.13, 0.1, 2], [0.0, 0.21, -0.12, 0.1, 3], [-0.06, 0.29, -0.13, 0.07, 1], [0.055, 0.3, -0.11, 0.065, 0]]; for (const [a, b, d, r, q] of M) f.add(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.8, 0.9), X + a, b + r * 0.6, Z + d, [P1.mat, 0x9a5a3a, 0xb0a488, P1.ochre][q]);
  for (let i = 0; i < 4; i++) { const a = -0.1 + i * 0.065; f.tube([X + a, 0.24, Z - 0.13], [X + a * 1.5, 0.44 + (i % 2) * 0.05, Z - 0.1 - (i % 3) * 0.04], 0.0125, i % 2 ? P1.mat : P0.thatchL, false, 6); } gourd(f, X - 0.085, 0.34, Z - 0.1, 1.5); basket(f, X + 0.085, 0.34, Z - 0.1, 0.035, 0xe8a03a, dark(P1.mat, 0.8)); { const k = 0.72, q = folk(K, f.sub(X + 0.01, Z - 0.13, s * 0.2, k), 0, 0, 0, cloth(1, 2), { sit: true, y: 0.41 / k, L: [-0.08, 0.415 / k, 0.02], R: [0.08, 0.415 / k, 0.02] }); hen(up(q, 0.41 / k + 0.125), 0, 0, 0.6, 0xe8dcc8); } gourd(f, X + s * 0.16, 0, Z + 0.1, 1.1, 0xc89a50); basket(f, X + s * 0.2, 0, Z + 0.03, 0.026, 0xe8a03a); up(f, 0.27).shell('', 0.03, 0.02, 0.2, X - s * 0.13, 0, Z - 0.14, 0x7a5a40, false, 0.5); gourd(f, X - s * 0.13, 0, Z - 0.02, 1.2, 0xc89a50); f.cone(0.04, 0.05, 6, X + s * 0.17, 0, Z - 0.12, P0.thatchL);
  // les trois petits qui poussent, dos au tas
  for (const [a, d, r, k] of [[-0.155, -0.15, 1.7, 0.72], [0.175, -0.08, -1.8, 0.68]]) folk(K, f.sub(X + a, Z + d, r, k), 0, 0, 0, cloth(1, Math.round(d * 40)), { step: 0.035, L: [-0.03, 0.15, 0.07], R: [0.03, 0.17, 0.07] });
  // le sable ratissé, la famille alignée, le cochon peigné, le chef et sa cape de plumes
  soil(f, [[s * 0.05, 0.36, 0.17], [s * 0.3, 0.35, 0.14], [-s * 0.24, 0.36, 0.13]], P0.sand, 1481); for (let i = 0; i < 5; i++) f.shell('rlbdf', 0.62, 0.0006, 0.004, s * 0.05, 0.001, 0.29 + i * 0.035, dark(P0.sand, 0.8)); [[0.13, 1], [0.215, 0.95], [0.29, 0.72]].forEach(([a, k], i) => folk(K, f.sub(s * a, 0.29, 0, k), 0, 0, 0, cloth(1, i), { long: i === 1, L: [-0.031, 0.078, 0.004], R: [0.031, 0.078, 0.004] })); pig(f, s * 0.38, 0, 0.3, -PI / 2); f.add(new THREE.TorusGeometry(0.024, 0.007, 3, 7).rotateX(0.4), s * 0.38, 0.05, 0.335, 0xf4f0e8);
  { const q = folk(K, f, -s * 0.08, 0.43, s * 1.6, P1.ochre, { L: [-0.05, 0.13, 0.05], R: [0.055, 0.15, 0.04] }); q.tube([0.055, 0, 0.04], [0.055, 0.27, 0.04], 0.006, P1.carved, false, 4); q.shell('b', 0.075, 0.13, 0.02, 0, 0.02, -0.028, 0xc8442e); q.shell('b', 0.077, 0.026, 0.022, 0, 0.02, -0.028, 0xf0b83a); for (let i = 0; i < 5; i++) q.add(new THREE.ConeGeometry(0.009, 0.05, 4).translate(0, 0.02, 0).rotateZ((i - 2) * 0.4), 0, 0.18, -0.004, i % 2 ? 0xf0b83a : 0xc8442e); }
  palm(f, s * 0.44, -0.44, 0.72, 1490 + v, { crown: 0.19 }); torch(f, s * 0.46, 0, 0.2, 0.26); torch(f, -s * 0.12, 0, 0.24, 0.26);
}

/** De loin */
function far(h: Home, q: Lean) {
  const { v, k, s, scene } = h, c = ROOF[v], back = v === 4 || v === 3 ? -s : s, fare = (x: number, y: number, z: number, w: number, d: number, t = 0.17, door = 0) => { q.shell('tb', w, t, d, x, y, z, 0xb89a68); q.shell('rlbdt', w * 0.7, t * 0.45, 0.002, x + door, y + 0.01, z + d / 2 + 0.002, GLOW, true); };
  if (scene) {
    if (v % 2) { const X = -s * 0.31; paepae(q, s * 0.14, -0.15, 0.62, 0.52, 0.1, 86, { far: true }); fare(s * 0.17, 0.1, -0.19, 0.36, 0.28); palmRoof(q, s * 0.17, 0.27, -0.17, 0.12, 0.26, 0.39, { c, far: true }); q.shell('b', 0.3, 0.29, 0.01, X, 0.012, 0.1, P0.tapa); q.shell('b', 0.27, 0.4, 0.2, X, 0, -0.02, 0xa87a4e); q.shell('b', 0.14, 0.09, 0.12, X, 0.4, -0.02, P1.mat); [[0.13, 1], [0.215, 0.95], [0.29, 0.72]].forEach(([a, t], i) => dot(q, s * a, 0, 0.29, 0.18 * t, cloth(1, i))); dot(q, -s * 0.08, 0, 0.43, 0.2, 0xc8442e); palm(q, s * 0.44, -0.44, 0.72, 1490 + v, { crown: 0.19, far: true }); return; }
    paepae(q, 0, -0.17, 0.86, 0.5, 0.1, 81, { far: true }); fare(0, 0.1, -0.22, 0.5, 0.25); hips(0, 0.257, -0.19, 0.435, 0.285, 0.37, 0.2, 0.012).forEach((a, i) => plain(q, a, i % 2 ? dark(c, 0.9) : c)); q.shell('b', 0.86, 0.01, 0.3, 0, 0, 0.29, P0.tapa); for (let i = 0; i < 6; i++) q.shell('rlbdf', 0.03, 0.001, 0.03, s * (-0.33 + i * 0.09), 0.011, 0.35 - (i > 4 ? 0.06 : 0) - (i % 2) * 0.02, INK); { const at = plane(hips(0, 0.257, -0.19, 0.42, 0.27, 0.36, 0.2, 0.012)[0]); for (let i = 0; i < 3; i++) facet(q, [at(0.6, 0.2 + i * 0.25, 0.03), at(0.64, 0.2 + i * 0.25, 0.03), at(0.64, 0.27 + i * 0.25, 0.03), at(0.6, 0.27 + i * 0.25, 0.03)], INK); }
    dot(q, s * 0.06, 0.62, -0.17, 0.12, cloth(1, 1)); dot(q, -s * 0.43, 0, 0.24, 0.18, cloth(1, 0)); dot(q, s * 0.44, 0, 0.1, 0.18, cloth(1, 3)); palm(q, -s * 0.44, -0.44, 0.74, 1470 + v, { crown: 0.19, far: true }); return;
  }
  palm(q, back * 0.43, -0.44, 0.7 + H(k, v) * 0.14, 1400 + v * 7 + k, { crown: 0.19, far: true }); const bed = (k === 0 || k === 2 ? -s : s) * 0.32; if (k !== 1) q.shell('b', 0.24, 0.05, 0.14, bed, 0, 0.4, 0x4f8a3e); else q.shell('b', 0.24, 0.15, 0.008, -s * 0.32, 0.04, 0.42, P0.tapa);
  if (v === 0) { paepae(q, 0, -0.09, 0.88, 0.6, 0.11, 21, { far: true }); fare(0, 0.11, -0.15, 0.52, 0.28); palmRoof(q, 0, 0.282, -0.11, 0.34, 0.265, 0.35, { c, far: true }); }
  else if (v === 1) { q.cup(0.385, 0.4, 0.06, 8, 0, 0, -0.08, P0.basaltL); q.wall(0.31, 0.32, 0.05, 8, 0, 0.055, -0.08, P0.basalt); q.wall(0.21, 0.21, 0.17, 6, 0, 0.1, -0.08, P1.mat); q.shell('rlbdt', 0.09, 0.12, 0.002, 0, 0.1, 0.135, GLOW, true); palmRoof(q, 0, 0.27, -0.08, 0, 0.33, 0.56, { c, far: true }); }
  else if (v === 2) { paepae(q, 0, -0.11, 0.76, 0.64, 0.09, 41, { far: true, top: P1.coralD }); fare(0, 0.09, -0.11, 0.42, 0.37); hips(0, 0.245, -0.11, 0.38, 0.34, 0.42, 0.08, 0.02).forEach((a, i) => plain(q, a, i % 2 ? dark(c, 0.9) : c)); }
  else if (v === 3) { const x = -s * 0.09; paepae(q, x, -0.09, 0.62, 0.7, 0.13, 51, { far: true }); fare(x, 0.13, -0.2, 0.32, 0.36); for (const a of [-1.15, -0.55, 0.55, 1.15]) q.shell('tbd', 0.03, 0.17, 0.02, x + Math.sin(a) * 0.215, 0.13, -0.01 + Math.cos(a) * 0.215, P1.carved); palmRoof(q, x, 0.302, -0.115, 0.21, 0.265, 0.44, { c, ry: PI / 2, far: true }); vaa(q, s * 0.33, 0.04, -0.2, 0.5, { ry: PI / 2 + (s > 0 ? PI : 0), c: 0x8a6048, far: true }); }
  else if (v === 4) { const x = -s * 0.16, X = s * 0.32; paepae(q, x, -0.08, 0.6, 0.6, 0.1, 61, { far: true }); fare(x, 0.1, -0.12, 0.34, 0.28); palmRoof(q, x, 0.272, -0.1, 0.12, 0.26, 0.41, { c, far: true }); for (const a of [-1, 1]) for (const b of [-1, 1]) q.shell('tb', 0.028, 0.27, 0.028, X + a * 0.08, 0, -0.1 + b * 0.09, P1.carved); q.shell('t', 0.2, 0.15, 0.22, X, 0.27, -0.1, 0xb8925a); for (const w of pans(X, 0.385, -0.27, 0.07, 0.165, 0.26, 0.03)) plain(q, w, dark(c, w[0][0] > X ? 0.86 : 0.78)); facet(q, [[X - 0.12, 0.42, 0.01], [X + 0.12, 0.42, 0.01], [X, 0.62, 0.01]], P1.carvedD, true); }
  else { paepae(q, 0, -0.24, 0.88, 0.44, 0.18, 71, { far: true }); paepae(q, 0, 0.13, 0.88, 0.3, 0.07, 72, { far: true, top: P1.coralD }); fare(0, 0.18, -0.24, 0.5, 0.21, 0.15); palmRoof(q, 0, 0.332, -0.24, 0.4, 0.215, 0.26, { c, far: true }); const X = s * 0.17; q.shell('d', 0.5, 0.03, 0.29, X, 0.265, 0.14, 0xa8a860); for (const a of [-0.2, 0.2]) q.shell('tb', 0.022, 0.2, 0.022, X + a, 0.07, 0.24, P0.post); }
}

export function marae(h: Home) { const { v, scene, K, f, s } = h; if (scene) (v % 2 ? sceneVisit : scenePrints)(h); else { [long, spire, square, hood, larder, terraces][v](h); garden(h); chips(f, s * 0.04, 0.37, 0.14, 5, 0xb09a70, 1400 + v); } if (K.far) far(h, new Lean(K.far())); }
