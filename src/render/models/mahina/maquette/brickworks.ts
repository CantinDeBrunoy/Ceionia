import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { P0, P1, P2, P3, cloth, dark } from '../kit';
import { basket, chips, cocotier, facet, fern, gourd, hen, pig, pod, posts, smokeAt, soil, stone, tapaRing, tinRoof, up } from '../pieces';

/**
 * La briqueterie des Mahina (2 × 2) façon maquette (lot 12a, 24 déc. 2026), âge 3 : le four en couronne et la ronde. Un grand
 * four de chaux aux bouts arrondis, sous son toit de tôle, douze gueules tout autour : le feu en fait le tour, trois gueules
 * flambent, les suivantes tiédissent, on défourne de l'autre côté. Devant, l'argile rouge se foule en dansant : une ronde de
 * six qui tourne dans la fosse, le tambour au milieu. Une poule traverse les briques fraîches et y laisse ses pas, et un
 * enfant commande une pirogue bâtie en briques. La nuit, la couronne de feu.
 */
const PI = Math.PI, CLAY = 0xa04a2c, BRICK = 0xc0623c, BRASS = 0xc8a040, WOOD = 0x8a7458, SAND = 0xcbb898;
const child = (K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO) => folk(K, f.sub(x, z, ry, 0.74), 0, 0, 0, c, o);
/** Une brique posée, longueur le long de x tourné de `ry` */
const brick = (f: Lean, x: number, y: number, z: number, ry: number, c: number, s = 1) => f.shell('b', 0.056 * s, 0.026 * s, 0.03 * s, x, y, z, c, false, 0, ry);
/** Pile de briques liée en lits croisés, ses joints en creux */
function stack(f: Lean, x: number, z: number, ry: number, w: number, d: number, n: number, seed: number) {
  const g = f.sub(x, z, ry);
  for (let i = 0; i < n; i++) g.shell('b', w - (i % 2) * 0.012, 0.025, d - ((i + 1) % 2) * 0.012, 0, i * 0.027, 0, [BRICK, dark(BRICK, 0.86), dark(BRICK, 1.12)][Math.floor(H(i, seed) * 3)]);
  for (let i = 0; i < 3; i++) brick(g, -w * 0.25 + i * 0.05, n * 0.027, (i % 2) * 0.03 - 0.015, 0.3 * i, dark(BRICK, 1.1));
}
/** Une gueule du four, tournée vers +z tourné de `ry` : le cintre de corail, et dedans le feu, la braise ou les briques */
function mouth(f: Lean, x: number, z: number, ry: number, state: 'feu' | 'braise' | 'briques' | 'vide') {
  const g = f.sub(x, z, ry), w = 0.046, h = 0.075, arc: V3[] = []; for (let i = 1; i < 5; i++) { const a = (i / 5) * PI; arc.push([Math.cos(a) * w, h + Math.sin(a) * w, 0.004]); }
  const lit = state === 'feu' || state === 'braise';
  facet(g, [[-w, 0, 0.012], [w, 0, 0.012], [w, h, 0.004], ...arc, [-w, h, 0.004]], state === 'feu' ? 0xff8a34 : state === 'braise' ? 0xc8461c : 0x2a1a14, false, lit);
  g.add(new THREE.TorusGeometry(w + 0.008, 0.012, 3, 6, PI), 0, h, 0.004, P1.coralD); for (const s of [-1, 1]) g.shell('tb', 0.02, h, 0.02, s * (w + 0.008), 0, 0.008, P1.coralD);
  if (state === 'feu') for (const [u, k] of [[-0.02, 0.07], [0.014, 0.095], [0.032, 0.05]]) g.cone(0.014, k, 4, u, 0.004, 0.018, 0xffd884, true);
  if (state === 'briques') for (let i = 0; i < 6; i++) g.plate(0.038, 0.02, 0.012, (i % 2) * 0.042 - 0.021, Math.floor(i / 2) * 0.026 + 0.004, 0.012, i % 3 ? BRICK : dark(BRICK, 1.15));
}

function ringKiln(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), roof = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], black = P2.lashBlack;
  soil(f, [[-0.1, 0.2, 0.5], [0.45, 0.45, 0.4], [-0.55, 0.55, 0.34], [0.6, -0.4, 0.34], [-0.4, -0.5, 0.42]], SAND, 301); soil(f, [[0.5, 0.42, 0.36], [0.84, -0.02, 0.13]], 0xb0694a, 303);
  // le four : soubassement de basalte, murs de chaux, frise de tapa, douze gueules où tourne le feu
  const kx = -0.22, kz = -0.4, m = 0.34, r0 = 0.45, r1 = 0.42, top = 0.31, G = f.sub(kx, kz);
  pod(G, 0, 0, 0, m, [[r0 + 0.035, 0], [r0 + 0.03, 0.03]], P0.basalt, { segs: 7, cap: true }); pod(G, 0, 0.03, 0, m, [[r0, 0], [r1, top - 0.03]], P3.lime, { segs: 8 }); pod(G, 0, top - 0.02, 0, m, [[r1 + 0.018, 0], [r1 + 0.018, 0.03]], P1.coralD, { segs: 8, cap: true }); tapaRing(G, 0, 0.225, 0, m, r1 + 0.012, 0.04, { segs: 7 });
  const q: [number, number, number][] = []; for (const a of [-60, -20, 20, 60]) { const t = (a * PI) / 180; q.push([m / 2 + Math.cos(t) * r0, Math.sin(t) * r0, Math.atan2(Math.cos(t), Math.sin(t))]); }
  q.push([0.09, r0, 0], [-0.09, r0, 0]); for (const a of [60, 20, -20, -60]) { const t = (a * PI) / 180; q.push([-m / 2 - Math.cos(t) * r0, Math.sin(t) * r0, Math.atan2(-Math.cos(t), Math.sin(t))]); } q.push([-0.09, -r0, PI], [0.09, -r0, PI]);
  const st = ['vide', 'briques', 'braise', 'feu', 'feu', 'feu', 'braise', 'braise', 'briques', 'briques', 'briques', 'vide'] as const, F = up(G, 0.03); q.forEach(([x, z, a], i) => mouth(F, x, z, a, st[i]));
  // le dessus : les trous de chauffe et leurs couvercles, le chauffeur et son panier de bourres de coco, le toit de tôle sur ses poteaux
  const T = up(G, top + 0.01); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + 0.2, c = Math.cos(a), x = Math.sign(c) * m / 2 + c * 0.33, z = Math.sin(a) * 0.33; T.cyl(0.02, 0.022, 0.012, 6, x, 0, z, P3.iron); if (Math.sin(a) > 0.2) T.add(new THREE.CircleGeometry(0.014, 6).rotateX(-PI / 2), x, 0.0135, z, 0xff9a40, true); }
  posts(T, 0, 0, 0, m, 0.26, 0.26, { n: 3, t: 0.013, c: P1.carved }); tinRoof(T, 0, 0.25, 0, m, 0.36, 0.2, roof, { segs: 7 });
  folk(K, T, 0.13, 0.36, PI + 0.6, cloth(3, 3), { hat: 'brim', L: [-0.03, 0.09, 0.05], R: [0.03, 0.12, 0.05], work: { s: 1, amp: 0.35, freq: 0.9, tool: (h, a) => h.tube([a[0], a[1] + 0.02, a[2] - 0.02], [a[0] - 0.02, a[1] - 0.09, a[2] + 0.05], 0.004, black, false, 3) } }); basket(T, -0.02, 0, 0.37, 0.034, 0x7a5230); basket(T, -0.1, 0, 0.36, 0.03, 0x9a6a3a);
  for (const s of [-1, 1]) f.tube([kx - 0.33 + s * 0.03, 0, kz + 0.68], [kx - 0.3 + s * 0.027, top + 0.08, kz + 0.4], 0.008, P0.bamboo, false, 4); for (let i = 1; i < 8; i++) { const t = i / 8, x = kx - 0.33 + 0.03 * t, z = kz + 0.68 - 0.28 * t; f.tube([x - 0.03, t * (top + 0.08), z], [x + 0.03, t * (top + 0.08), z], 0.006, P0.post, false, 3); }
  // la grande cheminée de brique, ses bagues de chaux, sa frise
  let y = top + 0.3; for (const [a, b, h, c] of [[0.068, 0.08, 0.3, BRICK], [0.058, 0.066, 0.3, dark(BRICK, 0.9)], [0.05, 0.056, 0.2, BRICK]]) { G.wall(a, b, h, 8, 0, y, 0, c); y += h; G.wall(a + 0.01, a + 0.01, 0.022, 8, 0, y - 0.016, 0, P3.lime); } tapaRing(G, 0, y - 0.31, 0, 0, 0.062, 0.05, { segs: 4 });
  G.add(new THREE.CircleGeometry(0.05, 8).rotateX(-PI / 2), 0, y - 0.006, 0, 0x2a2420); smokeAt(K, G, 0, y + 0.03, 0, 2);
  // la fosse d'argile : sa margelle, la ronde qui tourne, le tambour au milieu, le cochon qui s'y vautre
  const dx = 0.52, dz = 0.42, R = 0.34; for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; stone(f, dx + Math.cos(a) * R, 0.004, dz + Math.sin(a) * R, 0.04, i % 3 ? P0.basaltL : P1.coral, i + 7, 0.75); }
  f.add(new THREE.CircleGeometry(R - 0.01, 14).rotateX(-PI / 2), dx, 0.03, dz, CLAY); for (let i = 0; i < 14; i++) { const a = i * 0.45, d = 0.17 + (i % 3) * 0.05; f.add(new THREE.CircleGeometry(0.022, 5).rotateX(-PI / 2).scale(1.4, 1, 0.8), dx + Math.cos(a) * d, 0.032, dz + Math.sin(a) * d, i % 2 ? dark(CLAY, 0.8) : dark(CLAY, 1.18), false, 0, 0, a); }
  const pv = f.w(dx, 0, dz), D = f.on(K.turn(pv, [0, 1, 0], 0.05), pv), n = 6, rr = 0.2;
  for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, up1 = i % 2 ? 0.02 : 0; folk(K, D, dx + Math.cos(a) * rr, dz + Math.sin(a) * rr, Math.atan2(-Math.cos(a), -Math.sin(a)) + 0.25, cloth(3, i + v), { y: 0.012 + up1, step: 0.035, legs: dark(CLAY, 1.1), long: i % 2 === 0, L: [-0.092, 0.17, 0.03], R: [0.092, 0.17, 0.03] }); }
  f.wall(0.045, 0.052, 0.05, 7, dx, 0.02, dz, P1.carved); folk(K, f, dx, dz, 0.6, cloth(3, 5), { sit: true, y: 0.07, hat: 'brim', L: [-0.02, 0.12, 0.06], R: [0.026, 0.14, 0.05], work: { s: 1, amp: 0.6, freq: 2.4 } }); { const g = f.sub(dx, dz, 0.6); g.wall(0.026, 0.022, 0.085, 7, 0, 0.03, 0.074, dark(P1.carved, 1.3)); g.add(new THREE.CircleGeometry(0.027, 7).rotateX(-PI / 2), 0, 0.116, 0.074, P0.tapa); }
  pig(f, dx + 0.18, 0.004, dz + 0.24, 2.7, 0x8a4a34, 1.05);
  // le talus de terre rouge et celui qui y pioche, les jarres d'eau
  f.cone(0.15, 0.13, 7, 0.86, 0, -0.03, dark(CLAY, 1.1)); f.cone(0.1, 0.08, 6, 0.9, 0, 0.09, CLAY); folk(K, f, 0.68, -0.02, PI / 2, cloth(3, 1), { step: 0.045, hat: 'brim', L: [-0.02, 0.13, 0.06], R: [0.025, 0.17, 0.05], work: { s: 1, amp: 0.6, freq: 1.1, tool: (h, a) => { h.tube([a[0], a[1] - 0.03, a[2] - 0.02], [a[0], a[1] + 0.05, a[2] + 0.05], 0.0045, P0.post, false, 3); h.box(0.012, 0.012, 0.07, a[0], a[1] + 0.046, a[2] + 0.05, P3.iron, false, 0.5); } } });
  gourd(f, 0.14, 0, 0.62, 1.5, 0xb0783a); gourd(f, 0.12, 0, 0.55, 1.2, 0x9a6a30);
  // la table du mouleur : le moule, la motte, l'enfant qui emporte la planche
  const tx = -0.1, tz = 0.4; f.box(0.22, 0.014, 0.12, tx, 0.082, tz, WOOD); for (const a of [-1, 1]) for (const b of [-1, 1]) f.box(0.014, 0.082, 0.014, tx + a * 0.09, 0, tz + b * 0.045, dark(WOOD, 0.75)); f.add(new THREE.IcosahedronGeometry(0.036, 0).scale(1.2, 0.7, 1), tx + 0.06, 0.115, tz, CLAY); for (let i = 0; i < 3; i++) brick(f, tx - 0.075 + i * 0.04, 0.096, tz + 0.01, PI / 2, dark(CLAY, 1.1), 0.9);
  folk(K, f, tx - 0.01, tz - 0.12, 0, cloth(3, 0), { apron: WOOD, L: [-0.03, 0.115, 0.075], R: [0.03, 0.15, 0.06], work: { s: 1, amp: 0.5, freq: 1.5, tool: (h, a) => h.box(0.03, 0.022, 0.03, a[0], a[1] - 0.02, a[2] + 0.012, CLAY) } });
  const kid = child(K, f, -0.26, 0.5, -PI / 2 - 0.2, cloth(3, 2), { step: 0.045, L: [-0.04, 0.115, 0.06], R: [0.04, 0.115, 0.06] }); kid.box(0.16, 0.008, 0.06, 0, 0.118, 0.075, WOOD); for (const u of [-0.045, 0.03]) brick(kid, u, 0.126, 0.075, 0.1, dark(CLAY, 1.1), 1.1);
  // les briques qui sèchent, du rouge sombre à l'orangé ; la poule qui les traverse, ses pas, et celui qui lui court après
  for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) { if (j === 5 && i > 5) continue; const c = new THREE.Color(dark(CLAY, 0.85)).lerp(new THREE.Color(0xd0784c), j / 5).getHex(); brick(f, -0.93 + i * 0.07, 0.004, 0.42 + j * 0.078, i === 5 && j === 2 ? 0.5 : 0, c); }
  for (let i = 0; i < 6; i++) { const x = -0.92 + i * 0.072, z = 0.77 - i * 0.034; for (const a of [-0.5, 0, 0.5]) f.add(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.014, 0, -0.002), new THREE.Vector3(0.014, 0, 0.002)].reverse()), x, 0.0315, z, 0x5a2616, false, 0, 0, 0.5 + a); }
  hen(new Lean(p, -0.5, 0.58, 0.5, 1.7, 0.042), 0, 0, 0, 0xf0e8d8); folk(K, f, -0.76, 0.73, PI / 2 + 0.35, cloth(3, 4), { step: 0.07, hat: 'brim', L: [-0.05, 0.21, 0.04], R: [0.05, 0.2, 0.05] });
  for (const [a, b] of [[-0.97, 0.29], [-0.38, 0.29], [-0.97, 0.45], [-0.38, 0.45]]) f.tube([a, 0, b], [a, 0.19, b], 0.0075, P0.post, false, 4); for (const [z0, z1, c] of [[0.265, 0.37, P1.mat], [0.475, 0.37, dark(P1.mat, 0.88)]]) for (let i = 0; i < 4; i++) { const a = -0.99 + i * 0.162, b = a + 0.158, d = (i % 2) * 0.012, P: V3[] = [[a, 0.17 - d, z0], [b, 0.17 - d, z0], [b, 0.235, z1], [a, 0.235, z1]]; facet(f, z0 > z1 ? P : P.reverse(), i % 2 ? c : dark(c, 0.92), true); } f.tube([-1.0, 0.237, 0.37], [-0.33, 0.237, 0.37], 0.009, P0.postD, false, 4);
  // le défournement : la brouette, la chaîne qui passe les briques, les piles
  const W = f.sub(0.42, -0.36, -0.3); W.box(0.15, 0.05, 0.09, 0, 0.055, 0, P3.paintBlue); for (const s of [-1, 1]) W.tube([0.05, 0.06, s * 0.035], [-0.16, 0.085, s * 0.045], 0.006, WOOD, false, 4); W.add(new THREE.CylinderGeometry(0.035, 0.035, 0.014, 9).rotateX(PI / 2), 0.09, 0.035, 0, black); for (let i = 0; i < 8; i++) brick(W, -0.04 + (i % 4) * 0.028, 0.1 + Math.floor(i / 4) * 0.026, (i % 2) * 0.034 - 0.017, PI / 2, i % 3 ? BRICK : dark(BRICK, 1.15), 0.95);
  for (const [x, z, a, c] of [[0.44, -0.55, PI / 2 + 0.1, 2], [0.62, -0.42, -PI / 2 + 0.5, 0]]) { const h = folk(K, f, x, z, a, cloth(3, c), { hat: c ? undefined : 'brim', L: [-0.03, 0.12, 0.065], R: [0.03, 0.12, 0.065] }); brick(h, 0, 0.122, 0.075, 0, BRICK, 1.15); }
  stack(f, 0.8, -0.8, 0.05, 0.24, 0.15, 10, 1); stack(f, 0.52, -0.84, -0.06, 0.24, 0.14, 7, 2); stack(f, 0.86, -0.54, PI / 2, 0.2, 0.14, 6, 3); stack(f, 0.87, -0.28, PI / 2 + 0.1, 0.16, 0.13, 3, 4);
  // la pirogue de briques et son capitaine
  const bx = 0.02, bz = 0.84, B = f.sub(bx, bz, -0.12); for (let l = 0; l < 2; l++) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const u = -0.13 + i * 0.065 + l * 0.012, k = Math.sqrt(Math.max(0, 1 - (u / 0.2) ** 2)); brick(B, u, l * 0.027, s * 0.062 * k, s * u * 1.5, (i + l) % 3 ? BRICK : dark(BRICK, 1.18)); }
  brick(B, 0.18, 0.015, 0, 0, BRICK); brick(B, 0.2, 0.041, 0, 0, dark(BRICK, 0.9), 0.9); brick(B, -0.18, 0.015, 0, 0, BRICK); brick(B, -0.2, 0.041, 0, 0, dark(BRICK, 0.9), 0.9); B.tube([0.06, 0, 0], [0.06, 0.3, 0], 0.006, P0.bamboo, false, 4); facet(B, [[0.065, 0.1, 0], [0.19, 0.27, 0.02], [0.065, 0.29, 0]], P0.tapa, true); facet(B, [[0.055, 0.1, 0], [0.055, 0.29, 0], [-0.03, 0.25, 0.02]], [P1.ochre, P3.paintBlue, P3.paintGreen][v], true);
  child(K, B, -0.07, 0, PI / 2, cloth(3, 5), { L: [-0.03, 0.18, 0.05], R: [0.045, 0.2, 0.03] });
  // les cocotiers, les fougères, les lampadaires, les seaux de laiton
  cocotier(f, 0.86, -0.68, 0.86, 31, { lean: 0.03, ry: PI, crown: 0.25 }); cocotier(f, -0.83, 0.12, 0.9, 33, { lean: 0.06, ry: -0.6, crown: 0.25 }); fern(f, -0.93, -0.2, 0.09, 3); fern(f, 0.3, -0.93, 0.09, 5); fern(f, 0.93, 0.82, 0.08, 7); fern(f, -0.9, -0.85, 0.1, 9);
  for (const [x, z] of [[-0.3, 0.94], [0.94, 0.34]]) { f.wall(0.009, 0.014, 0.33, 4, x, 0, z, black); f.box(0.042, 0.05, 0.042, x, 0.33, z, 0xffd08a, true); f.cone(0.038, 0.032, 4, x, 0.38, z, black); }
  f.cyl(0.024, 0.019, 0.04, 7, 0.08, 0, 0.48, BRASS); f.add(new THREE.CircleGeometry(0.02, 7).rotateX(-PI / 2), 0.08, 0.041, 0.48, 0x5f7f98);
  // la seconde passe : les mains rouges des enfants sur la chaux, les fruits à pain qui grillent sur un trou de chauffe, celui
  // qui bat des mains au bord, le linge du chauffeur, les lits de briques dans la cheminée, les outils
  for (const [u, y0, k] of [[-0.02, 0.1, 1], [0.025, 0.13, 0.8], [0.0, 0.17, 0.9]]) { const g = F.sub(0, r0 - 0.012); for (let i = 0; i < 5; i++) { const a = 0.35 + i * 0.6; facet(g, [[u, y0, 0.002], [u + Math.cos(a - 0.16) * 0.02 * k, y0 + Math.sin(a - 0.16) * 0.02 * k, 0], [u + Math.cos(a + 0.16) * 0.02 * k, y0 + Math.sin(a + 0.16) * 0.02 * k, 0]], CLAY); } }
  for (const [x, z, c] of [[0.235, 0.33, 0x8a9a3e], [0.265, 0.3, 0x5a4a2a], [0.21, 0.295, 0x7a8a3a]]) T.add(new THREE.IcosahedronGeometry(0.019, 0), x, 0.03, z, c);
  child(K, f, 0.13, 0.42, PI / 2, cloth(3, 1), { L: [-0.012, 0.16, 0.055], R: [0.012, 0.16, 0.055], work: { s: 1, amp: 0.35, freq: 2.4, axis: [0, 1, 0] } });
  T.tube([-0.3, 0.2, 0.2], [0.02, 0.2, 0.27], 0.0025, P0.sennit, false, 3); for (const [t, c] of [[0.25, P0.tapa], [0.6, P3.paintBlue]]) { const x = -0.3 + 0.32 * t, z = 0.2 + 0.07 * t; facet(T, [[x, 0.2, z], [x, 0.12, z + 0.002], [x + 0.05, 0.122, z + 0.013], [x + 0.05, 0.2, z + 0.011]], c, true); }
  for (let i = 0; i < 5; i++) G.wall(0.0755 - i * 0.0052, 0.0765 - i * 0.0052, 0.006, 8, 0, top + 0.36 + i * 0.12 - (i > 2 ? 0.03 : 0), 0, dark(BRICK, 0.62));
  for (let i = 0; i < 3; i++) { f.tube([0.32 + i * 0.03, 0, 0.05 - i * 0.012], [0.29 + i * 0.03, 0.24, -0.03 - i * 0.01], 0.005, P0.post, false, 3); f.box(0.034, 0.045, 0.006, 0.29 + i * 0.03, 0.22, -0.034 - i * 0.01, P3.iron); }
  chips(f, 0.68, -0.4, 0.2, 14, dark(BRICK, 1.1), 311, 0.015); chips(f, 0.3, 0.06, 0.12, 8, BRICK, 313);
  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0, 0.2, 0.5], [0.5, 0.42, 0.34]], SAND, 301);
  pod(Q, kx, 0, kz, m, [[r0 + 0.01, 0], [r1, top]], P3.lime, { segs: 4, cap: true }); tinRoof(Q, kx, top + 0.26, kz, m, 0.36, 0.2, roof, { far: true }); pod(Q, kx, top, kz, m, [[0.24, 0], [0.24, 0.27]], dark(P1.carved, 0.6), { segs: 2 }); Q.wall(0.05, 0.08, 0.82, 5, kx, top + 0.3, kz, BRICK);
  q.forEach(([x, z, a], i) => { if (i < 10) Q.sub(kx + x, kz + z, a).plate(0.09, 0.11, 0.012, 0, 0.03, 0, st[i] === 'feu' ? 0xff8a34 : st[i] === 'braise' ? 0xc8461c : 0x3a2218, st[i] === 'feu' || st[i] === 'braise'); });
  Q.add(new THREE.CircleGeometry(R, 9).rotateX(-PI / 2), dx, 0.03, dz, CLAY); for (let j = 0; j < 6; j += 2) Q.box(0.56, 0.03, 0.08, -0.68, 0, 0.44 + j * 0.078, new THREE.Color(dark(CLAY, 0.85)).lerp(new THREE.Color(0xd0784c), j / 5).getHex()); Q.box(0.66, 0.03, 0.2, -0.66, 0.18, 0.37, P1.mat);
  Q.cone(0.15, 0.14, 5, 0.85, 0, 0, dark(CLAY, 1.1)); Q.box(0.24, 0.27, 0.15, 0.8, 0, -0.8, BRICK); Q.box(0.24, 0.19, 0.14, 0.52, 0, -0.84, dark(BRICK, 0.9)); Q.box(0.14, 0.16, 0.2, 0.86, 0, -0.54, BRICK); Q.box(0.34, 0.05, 0.11, bx, 0, bz, BRICK);
  for (const [x, z] of [[tx, tz - 0.12], [0.68, -0.02], [0.44, -0.55], [0.62, -0.42]]) Q.box(0.05, 0.17, 0.04, x, 0, z, 0x9a6a44); cocotier(Q, 0.86, -0.68, 0.86, 31, { lean: 0.03, ry: PI, crown: 0.13, far: true }); cocotier(Q, -0.83, 0.12, 0.9, 33, { lean: 0.06, ry: -0.6, crown: 0.14, far: true });
}

export const MODELS: MahinaMaquettes = { brickworks: { size: 2, ages: { 3: ringKiln } } };
