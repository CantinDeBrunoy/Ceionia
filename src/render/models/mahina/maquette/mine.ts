import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { tilted } from '../../../stable';
import { fallWater } from '../../../buildingWater';
import { P0, P1, P2, P3, cloth, dark } from '../kit';
import { adze, basket, canoeHull, carvedPost, chips, cocoLamp, cocotier, facet, fern, gourd, hen, lash, log, pig, pod, smokeAt, soil, soup, stone, tapaBand, tapaRing, tinRoof, torch, up } from '../pieces';
import { pool } from './well';
import { kid, rope, still } from './frontForge';
import { post } from './workshop';

/**
 * La mine des Mahina (2 × 2) façon maquette, âges 2 et 3 (les suivants sont le modèle commun).
 *
 * Âge 2, la grotte aux herminettes (lot 13j, 25 déc. 2026) : la sieste des roussettes. À force de vivre dans la grotte, les
 * mineurs dorment comme elles, pendus par les pieds au bord de la voûte, les bras croisés. Le chef fait le poirier pour leur
 * parler. Une roussette, elle, dort sur la natte, bien bordée.
 *
 * Âge 3, la mine de charbon (lot 12a, 24 déc. 2026) : les pirogues volantes. La galerie
 * s'ouvre à mi-hauteur de la colline de basalte ; le charbon en descend dans de vraies pirogues pendues à un câble, l'une
 * derrière l'autre. Un mineur descend avec, et pagaie dans le vide. L'autre brin remonte le déjeuner. Une machine à vapeur
 * dans sa maison de chaux fait tourner la grande roue de tête. En bas la trémie, le tas, la balance où un enfant fait
 * contrepoids, et le bain des mineurs sous sa gouttière de bambou. La nuit, une lampe à la proue de chaque pirogue.
 */
const PI = Math.PI, COAL = 0x24221f, COALL = 0x4c4a52, SAND = 0xc4b294, WOOD = 0x8a7458, BRASS = 0xc8a040;
const child = (K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO) => folk(K, f.sub(x, z, ry, 0.74), 0, 0, 0, c, o);
/** Morceaux de charbon en tas : `n` éclats noirs, un sur quatre qui luit */
function coals(f: Lean, x: number, y: number, z: number, r: number, h: number, n: number, seed: number, s = 0.022) {
  for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, d = Math.sqrt((i + 0.5) / n); f.add(new THREE.TetrahedronGeometry(s * (0.95 + H(i, seed) * 0.6)), x + Math.cos(a) * d * r, y + (1 - d) * h, z + Math.sin(a) * d * r, i % 4 ? COAL : COALL, false, a, 0, i); }
}
/** Lampe de mineur en laiton, pendue ou posée */
const lamp = (f: Lean, x: number, y: number, z: number) => { f.shell('tb', 0.018, 0.024, 0.018, x, y, z, 0xffd08a, true); f.cone(0.015, 0.013, 4, x, y + 0.024, z, BRASS); };
/** Pelle : le manche dans la main, le fer devant */
const shovel = (h: Lean, q: V3) => { h.tube([q[0], q[1] + 0.03, q[2] - 0.03], [q[0] - 0.012, q[1] - 0.05, q[2] + 0.07], 0.0045, P0.post, false, 3); h.box(0.036, 0.006, 0.042, q[0] - 0.012, q[1] - 0.06, q[2] + 0.08, P3.iron); };

/** Hauteur de la colline : le plateau, puis des pentes vers la droite, le fond et la gauche */
const hill = (x: number, z: number) => { const e = Math.min((1.0 - x) / 0.2, (z + 1.0) / 0.26, (x + 0.02) / 0.24, 1); return Math.max(0, e) * (0.84 + 0.07 * Math.sin(x * 9 + 2) + 0.05 * Math.cos(z * 11)); };
const ZF = -0.24, DECK = 0.42;

function steamMine(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), roof = [P3.paintRust, P3.paintGreen, P3.paintBlue][v], black = P2.lashBlack, fleet = [P3.paintRust, P3.paintBlue, 0xc8923a, P3.paintGreen, P3.lime];
  soil(f, [[-0.1, 0.42, 0.44], [-0.5, 0.5, 0.36], [0.5, 0.5, 0.36], [-0.45, -0.35, 0.4], [0.1, 0.0, 0.3]], SAND, 201); soil(f, [[-0.72, 0.64, 0.24], [-0.84, -0.14, 0.12]], 0x6a6058, 203);
  // la colline de basalte : herbe sur le plat, roche dans la pente, la face entaillée où passent deux veines noires
  const nx = 9, nz = 6, tone: number[][] = [[], [], [], []], face: number[][] = [[], [], []];
  const P = (i: number, j: number): V3 => { const x = (i / nx) * 0.98 + (i && i < nx ? (H(i, j) - 0.5) * 0.05 : 0), z = -0.98 + (j / nz) * (ZF + 0.98) + (j && j < nz ? (H(j, i + 9) - 0.5) * 0.05 : 0); return [x, hill(x, z) * (0.94 + H(i + 3, j + 5) * 0.12), z]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const t of [[P(i, j), P(i, j + 1), P(i + 1, j)], [P(i + 1, j), P(i, j + 1), P(i + 1, j + 1)]]) {
    const ys = t.map((q) => q[1]), lo = Math.min(...ys), hi = Math.max(...ys); if (hi < 0.01) continue;
    tone[hi - lo < 0.1 ? 0 : hi - lo < 0.16 ? 1 : 2 + ((i + j) % 2)].push(...t[0], ...t[1], ...t[2]);
  }
  soup(f, tone[0], 0, 0, 0, 0x7f9a4e); soup(f, tone[1], 0, 0, 0, 0x6d8246); soup(f, tone[2], 0, 0, 0, P0.basaltL); soup(f, tone[3], 0, 0, 0, dark(P0.basaltL, 0.84));
  const bed = [0, 0.16, 0.22, 0.56, 0.62, 2];
  for (let i = 0; i < nx; i++) { const a = P(i, nz), b = P(i + 1, nz); for (let k = 0; k < 5; k++) { const q = (t: number, u: V3): V3 => [u[0], Math.min(u[1], t), ZF], A = q(bed[k], a), B = q(bed[k], b), C = q(bed[k + 1], b), D = q(bed[k + 1], a); if (A[1] >= D[1] && B[1] >= C[1]) continue; face[k % 2 ? 2 : (i + k / 2) % 2].push(...A, ...B, ...C, ...A, ...C, ...D); } }
  soup(f, face[0], 0, 0, 0, P0.basaltL); soup(f, face[1], 0, 0, 0, dark(P0.basaltL, 0.8)); soup(f, face[2], 0, 0, 0, COAL);
  for (const [x, y] of [[0.88, 0.19], [0.36, 0.18], [0.24, 0.19], [0.27, 0.59], [0.83, 0.59]]) f.add(new THREE.OctahedronGeometry(0.03), x, y, ZF + 0.006, COALL, false, x * 9, 0, x * 5);
  for (const [x, y, r] of [[0.14, 0.34, 0.05], [0.88, 0.4, 0.06], [0.4, 0.74, 0.05], [0.1, 0.05, 0.07], [0.94, 0.04, 0.06]]) stone(f, x, y, ZF + 0.005, r, dark(P0.basaltL, 0.9), x * 50, 0.8);
  // la galerie : poteaux sculptés, linteau à frise de tapa, le fond noir et ses lampes, l'oiseau dans sa cage
  const mx = 0.62, D = new Lean(p, 0, 0, 0, 1, 0.012 + DECK);
  D.plate(0.2, 0.25, 0.02, mx, 0, ZF + 0.006, 0x14110f); for (const s of [-1, 1]) carvedPost(D, mx + s * 0.115, 0, ZF + 0.05, 0.27, 0.017, { face: true, top: false }); D.box(0.3, 0.05, 0.05, mx, 0.25, ZF + 0.05, P1.carved); tapaBand(D, mx, 0.259, ZF + 0.0765, 0.28, 0.034);
  for (const [u, y] of [[0, 0.2], [-0.05, 0.12], [0.055, 0.09]]) lamp(D, mx + u, y, ZF + 0.04);
  { const cx = mx - 0.2, cy = 0.17, cz = ZF + 0.06; for (let i = 0; i < 5; i++) { const a = i * PI * 0.4; D.tube([cx + Math.cos(a) * 0.022, cy, cz + Math.sin(a) * 0.022], [cx, cy + 0.06, cz], 0.002, P0.bamboo, false, 3); } D.cup(0.024, 0.024, 0.005, 5, cx, cy - 0.003, cz, P0.bamboo); D.add(new THREE.OctahedronGeometry(0.01).scale(1.3, 1, 0.8), cx, cy + 0.016, cz, 0xe0b04a); D.tube([cx, cy + 0.06, cz], [cx, 0.27, cz - 0.03], 0.0025, P0.sennit, false, 3); }
  // le quai de planches sur pilotis, son garde-corps, l'escalier
  const x0 = 0.12, x1 = 0.94, z0 = ZF + 0.005, z1 = 0.16;
  for (let i = 0; i < 12; i++) f.box((x1 - x0) / 12 - 0.004, 0.014, z1 - z0, x0 + ((i + 0.5) * (x1 - x0)) / 12, DECK - 0.014, (z0 + z1) / 2, i % 2 ? WOOD : dark(WOOD, 0.86));
  for (const z of [z0 + 0.1, z1 - 0.02]) f.tube([x0, DECK - 0.026, z], [x1, DECK - 0.026, z], 0.013, P0.postD, false, 4);
  for (const x of [0.92, 0.52, 0.14]) { f.tube([x, 0, z1 - 0.02], [x, DECK - 0.02, z1 - 0.02], 0.016, WOOD, false, 5); lash(f, [x, 0, z1 - 0.02], [x, DECK, z1 - 0.02], 0.9, 0.016); f.tube([x, 0, z0 + 0.1], [x, DECK - 0.02, z0 + 0.1], 0.014, dark(WOOD, 0.8), false, 4); }
  for (const s of [-1, 1]) f.tube([0.53 + s * 0.18 - 0.2, 0.04, z1 - 0.02], [0.53 - s * 0.18 - 0.2, DECK - 0.05, z1 - 0.02], 0.007, P0.postD, false, 3);
  for (const x of [0.92, 0.88, 0.68, 0.56]) f.tube([x, DECK, z1 - 0.01], [x, DECK + 0.1, z1 - 0.01], 0.008, P1.carved, false, 4); f.tube([0.56, DECK + 0.1, z1 - 0.01], [0.68, DECK + 0.1, z1 - 0.01], 0.007, P1.carved, false, 4); f.tube([0.92, DECK + 0.1, z1 - 0.01], [0.92, DECK + 0.1, z0 + 0.04], 0.007, P1.carved, false, 4);
  for (let i = 0; i < 9; i++) f.box(0.15, 0.012, 0.042, 0.78, DECK - 0.03 - i * 0.045, z1 + 0.026 + i * 0.04, i % 2 ? WOOD : dark(WOOD, 0.84)); for (const s of [-1, 1]) f.tube([0.78 + s * 0.076, DECK - 0.02, z1], [0.78 + s * 0.076, 0, z1 + 0.375], 0.011, P0.postD, false, 4);
  // le câble : la tour de tête sur le quai, la tour de pied à la trémie, et les deux brins entre les deux grandes roues à plat
  const A: V3 = [0.3, 0.92, 0.0], B: V3 = [-0.7, 0.76, 0.46], dx = B[0] - A[0], dz = B[2] - A[2], len = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx), L = f.sub(A[0], A[2], ry), R = 0.125, cab = (t: number) => A[1] + (B[1] - A[1]) * t - 0.12 * t * (1 - t);
  for (const [t, y0, e] of [[0, DECK, A], [len, 0, B]] as [number, number, V3][]) {
    const Y = e[1] + 0.05;
    for (const a of [-1, 1]) { for (const b of [-1, 1]) L.tube([t + a * 0.055, y0, b * 0.21], [t + a * 0.018, Y, b * 0.175], 0.013, WOOD, false, 5); L.tube([t + a * 0.018, Y, -0.21], [t + a * 0.018, Y, 0.21], 0.012, P1.carved, false, 5); }
    for (const b of [-1, 1]) { L.tube([t, Y - 0.028, b * 0.176], [t, Y + 0.016, b * 0.176], 0.034, b > 0 ? P2.lashRed : black, false, 6); L.tube([t - 0.045, y0 + (Y - y0) * 0.25, b * 0.2], [t + 0.03, Y - 0.12, b * 0.183], 0.006, P0.postD, false, 3); }
    L.cyl(0.016, 0.016, 0.06, 6, t, e[1] - 0.01, 0, P3.iron);
  }
  const wheel = (w: Lean, x: number, y: number) => { w.add(new THREE.TorusGeometry(R, 0.013, 4, 15).rotateX(PI / 2), x, y, 0, P3.paintRust); for (let i = 0; i < 3; i++) w.box(R * 2, 0.008, 0.013, x, y - 0.004, 0, P3.iron, false, 0, (i * PI) / 3); w.box(0.02, 0.014, 0.02, x + 0.08, y + 0.004, 0, BRASS); };
  const pv0 = L.w(0, A[1], 0); wheel(L.on(K.turn(pv0, [0, 1, 0], 0.14), pv0), 0, A[1]); wheel(L, len, B[1]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L.tube([(len * i) / 4, cab(i / 4), s * R], [(len * (i + 1)) / 4, cab((i + 1) / 4), s * R], 0.0048, 0x2e2c2e, false, 3);
  // les pirogues pendues : le brin de devant descend le charbon et le rameur, celui de derrière remonte le déjeuner et la poule
  const slope = (B[1] - A[1]) / len, down = [0.2, 0.53, 0.86], up2 = [0.35, 0.71];
  for (const s of [-1, 1]) {
    for (const [i, t] of (s < 0 ? down : up2).entries()) {
      const X = len * t, y = cab(t), z = s * R, Y = y - 0.2, c = fleet[(i * 2 + (s < 0 ? 0 : 1) + v) % 5];
      // (deux seulement se balancent, celle du rameur et celle de la poule : les autres ont leur version de loin)
      const pv = L.w(X, y, z), q = (s < 0 ? i === 1 : i === 0) ? L.on(K.sway(pv, [Math.cos(ry), slope, -Math.sin(ry)], s < 0 ? 0.16 : 0.1, s < 0 ? 0.55 : 0.4), pv) : L;
      canoeHull(q, X, Y, z, 0.33, 0.045, 0.06, c, { inside: s < 0 ? COAL : P1.mat, sheer: 0.045 });
      for (const e of [-1, 1]) for (const b of [-1, 1]) q.tube([X + e * 0.1, Y + 0.062, z + b * 0.033], [X + e * 0.02, y - 0.012, z], 0.0028, P0.sennit, false, 3);
      q.box(0.056, 0.02, 0.016, X, y - 0.014, z, BRASS); q.tube([X + 0.155, Y + 0.1, z], [X + 0.182, Y + 0.088, z], 0.003, P0.postD, false, 3); lamp(q, X + 0.183, Y + 0.052, z);
      if (s < 0 && i !== 1) coals(q, X, Y + 0.05, z, 0.05, 0.03, 9, i + 3, 0.024);
      else if (s < 0) { coals(q, X - 0.07, Y + 0.05, z, 0.034, 0.014, 5, 8, 0.02); const m = folk(K, q, X + 0.02, z, PI / 2, cloth(3, 2), { sit: true, y: Y + 0.04, hat: 'brim', L: [0.012, Y + 0.145, 0.06], R: [0.052, Y + 0.105, 0.04] }); m.tube([-0.01, Y + 0.18, 0.076], [0.09, Y + 0.005, 0.028], 0.0048, P0.bamboo, false, 4); m.add(new THREE.CylinderGeometry(0.023, 0.013, 0.065, 4).scale(1, 1, 0.3).rotateZ(0.42), 0.1, Y - 0.022, 0.026, P0.bamboo); }
      else if (i) { basket(q, X - 0.045, Y + 0.034, z, 0.028, 0xe0c040); for (let k = 0; k < 4; k++) q.tube([X - 0.06 + k * 0.01, Y + 0.062, z - 0.012], [X - 0.055 + k * 0.01, Y + 0.078, z + 0.014], 0.006, 0xe8c83a, false, 4); gourd(q, X + 0.035, Y + 0.034, z, 1); }
      else hen(new Lean(q.p, q.x0, q.z0, q.ry, q.k, q.base + Y + 0.034), X, z, 0.3, 0xe8dcc8);
    }
  }
  // sur le quai : le wagonnet qu'on bascule, le rouleur, celui qui crie de partir, les étais
  const W = D.sub(0.43, 0.03, ry); for (const s of [-1, 1]) D.box(0.36, 0.008, 0.008, mx - 0.1, 0, -0.02 + s * 0.035, P3.iron);
  W.box(0.12, 0.06, 0.075, 0, 0.035, 0, P3.ironRust, false, -0.35); for (const e of [-1, 1]) for (const b of [-1, 1]) W.add(new THREE.CircleGeometry(0.018, 8).rotateY(b < 0 ? PI : 0), e * 0.035, 0.018, b * 0.04, black); coals(W, 0.02, 0.095, 0, 0.04, 0.014, 9, 5, 0.024);
  folk(K, D, 0.57, -0.02, -PI / 2 + 0.35, cloth(3, 1), { step: 0.05, hat: 'brim', L: [-0.02, 0.12, 0.065], R: [0.02, 0.11, 0.065] }); folk(K, D, 0.2, 0.11, -0.3, cloth(3, 4), { hat: 'brim', L: [-0.045, 0.2, 0.02], R: [0.03, 0.17, 0.045], work: { s: -1, amp: 0.5, freq: 1.2 } });
  for (let i = 0; i < 5; i++) D.tube([0.89 - (i % 3) * 0.028, 0.014 + Math.floor(i / 3) * 0.024, -0.18], [0.89 - (i % 3) * 0.028, 0.014 + Math.floor(i / 3) * 0.024, 0.06], 0.013, i % 2 ? WOOD : dark(WOOD, 0.85), false, 5);
  // sous le quai : les pics, le cochon à l'ombre, le charbon tombé, les étais
  pig(f, 0.4, 0, 0.05, PI - 0.6, 0x3a302c, 1.1); for (let i = 0; i < 3; i++) { f.tube([0.3 - i * 0.045, 0, 0.04], [0.29 - i * 0.04, 0.22, -0.08], 0.005, P0.post, false, 3); f.box(0.06, 0.012, 0.01, 0.29 - i * 0.04, 0.215, -0.08, P3.iron, false, 0.2); }
  for (let i = 0; i < 3; i++) { const y = 0.03 + (i > 1 ? 0.05 : 0), z = -0.06 + (i % 2) * 0.062 + (i > 1 ? 0.03 : 0); log(f, [0.62, y, z], [0.92, y, z], 0.028, i % 2 ? dark(WOOD, 0.88) : WOOD); }
  // la maison de la machine : murs de chaux arrondis, frise, tôle peinte ; le grand volant dehors, sa corde vers la roue de tête
  const hx = -0.5, hz = -0.58, G = f.sub(hx, hz), wall = 0.31;
  f.box(0.94, 0.03, 0.62, hx, 0, hz + 0.02, P0.basalt); pod(G, 0, 0.03, 0, 0.4, [[0.21, 0], [0.205, wall]], P3.lime, { segs: 6 }); tapaRing(G, 0, 0.27, 0, 0.4, 0.21, 0.036, { segs: 6 }); tinRoof(G, 0, wall + 0.03, 0, 0.4, 0.29, 0.22, roof, { segs: 6 });
  for (const u of [-0.15, 0.15]) { G.plate(0.09, 0.11, 0.008, u, 0.11, 0.208, P3.win, true); for (const s of [-1, 1]) G.plate(0.035, 0.12, 0.01, u + s * 0.066, 0.105, 0.21, dark(roof, 0.9)); G.plate(0.09, 0.11, 0.008, -u, 0.11, -0.208, P3.win, true, 0, PI); }
  G.plate(0.09, 0.19, 0.008, 0, 0.03, 0.209, dark(P1.carved, 0.7)); for (const s of [-1, 1]) lamp(G, s * 0.066, 0.24, 0.225);
  for (const x of [-0.26, 0.26]) G.tube([x, 0.03, 0.29], [x, wall + 0.03, 0.29], 0.012, P3.lime, false, 5); facet(G, [[-0.28, wall + 0.03, 0.31], [0.28, wall + 0.03, 0.31], [0.28, wall + 0.045, 0.2], [-0.28, wall + 0.045, 0.2]], dark(roof, 0.8), true);
  const fx = -0.04, fy = 0.22, fz = -0.3, FR = 0.18, pf = f.w(fx, fy, fz), T = f.on(K.turn(pf, [0, 0, 1], -0.35), pf);
  f.box(0.3, 0.05, 0.16, -0.12, 0, fz - 0.1, P0.basaltL); f.tube([-0.28, 0.12, fz - 0.06], [-0.13, 0.12, fz - 0.06], 0.042, P3.paintGreen, false, 8); f.tube([-0.142, 0.12, fz - 0.06], [-0.13, 0.12, fz - 0.06], 0.046, BRASS, false, 8); f.tube([-0.13, 0.12, fz - 0.06], [fx - 0.01, 0.18, fz - 0.03], 0.008, P3.iron, false, 4);
  for (const s of [-1, 1]) f.tube([fx + s * 0.09, 0, fz - 0.03], [fx, fy, fz - 0.03], 0.012, black, false, 4);
  T.add(new THREE.TorusGeometry(FR, 0.014, 4, 16), fx, fy, fz, P3.paintRust); for (let i = 0; i < 3; i++) T.add(new THREE.BoxGeometry(FR * 2, 0.014, 0.01).rotateZ((i * PI) / 3), fx, fy, fz, P3.iron); T.box(0.02, 0.02, 0.05, fx + 0.06, fy - 0.01, fz + 0.012, BRASS);
  for (const s of [-1, 1]) f.tube([fx + 0.02 + s * 0.02, fy + s * (FR + 0.004), fz], [A[0] - 0.02, A[1] + 0.03 + s * 0.012, A[2] - 0.03], 0.0045, 0x3a2e26, false, 3);
  // la chaudière, sa gueule, la haute cheminée de corail
  const kx = -0.84, kz = -0.2; f.box(0.17, 0.035, 0.34, kx, 0, kz, P0.basalt); f.add(new THREE.CylinderGeometry(0.075, 0.075, 0.3, 9).rotateX(PI / 2), kx, 0.11, kz, dark(P3.paintGreen, 0.8)); for (const u of [-0.09, 0.09]) f.add(new THREE.CylinderGeometry(0.078, 0.078, 0.012, 9, 1, true).rotateX(PI / 2), kx, 0.11, kz + u, BRASS);
  f.plate(0.08, 0.064, 0.01, kx, 0.06, kz + 0.153, black); f.plate(0.058, 0.04, 0.008, kx, 0.068, kz + 0.159, 0xff8a3a, true); f.cyl(0.018, 0.022, 0.05, 6, kx, 0.18, kz, BRASS); f.tube([kx, 0.22, kz], [hx - 0.3, 0.22, kz - 0.26], 0.009, BRASS, false, 5);
  let y = 0; for (const [a, b, h, c] of [[0.066, 0.078, 0.36, P1.coral], [0.056, 0.064, 0.36, P3.lime], [0.047, 0.054, 0.3, P1.coral]]) { f.wall(a, b, h, 8, kx - 0.03, y, -0.87, c); y += h; f.wall(a + 0.009, a + 0.009, 0.02, 8, kx - 0.03, y - 0.015, -0.87, P1.coralD); }
  f.add(new THREE.CircleGeometry(0.046, 8).rotateX(-PI / 2), kx - 0.03, y - 0.008, -0.87, 0x2a2420); smokeAt(K, f, kx - 0.03, y + 0.03, -0.87, 2);
  folk(K, f, kx + 0.03, 0.1, PI - 0.1, cloth(3, 3), { step: 0.035, L: [-0.02, 0.1, 0.06], R: [0.03, 0.11, 0.05], work: { s: 1, amp: 0.4, freq: 1.1, tool: shovel } }); coals(f, -0.94, 0.012, 0.06, 0.05, 0.035, 12, 21, 0.024);
  // la trémie sous la roue de pied, son couloir, le grand tas et les deux qui le chargent en sacs
  const Q = f.sub(B[0], B[2], ry), tx = -0.74, tz = 0.68;
  Q.add(new THREE.CylinderGeometry(0.17, 0.055, 0.13, 4, 1, true).rotateY(PI / 4), 0, 0.36, 0, P3.ironRust); Q.add(new THREE.CylinderGeometry(0.055, 0.166, 0.128, 4, 1, true).rotateY(PI / 4).rotateX(PI), 0, 0.362, 0, dark(P3.ironRust, 0.5)); coals(Q, 0, 0.36, 0, 0.09, 0.03, 16, 31, 0.03);
  for (const a of [-1, 1]) Q.tube([a * 0.1, 0.41, -0.205], [a * 0.1, 0.41, 0.205], 0.009, P0.postD, false, 4); f.tube([B[0], 0.3, B[2]], [tx + 0.01, 0.19, tz - 0.08], 0.034, P3.ironRust, false, 6);
  f.cone(0.18, 0.13, 8, tx, 0, tz, COAL); coals(f, tx, 0.012, tz, 0.165, 0.12, 44, 41, 0.03);
  for (const [x, z, r, c, w] of [[tx + 0.22, tz + 0.02, -PI / 2 + 0.1, 0, 1], [tx + 0.05, tz + 0.2, PI - 0.1, 5, 1.25]]) folk(K, f, x, z, r, cloth(3, c), { step: 0.045, hat: c ? undefined : 'brim', L: [-0.025, 0.09, 0.05], R: [0.03, 0.12, 0.045], work: { s: 1, amp: 0.55, freq: w, tool: shovel } });
  for (let i = 0; i < 6; i++) { const a = i % 4, yy = i > 3 ? 0.066 : 0, s = f.sub(-0.44 + a * 0.064 + (i > 3 ? 0.03 : 0), 0.88, 0.1 + i); s.wall(0.02, 0.032, 0.07, 6, 0, yy, 0, i % 2 ? P1.mat : dark(P1.mat, 0.86)); s.add(new THREE.OctahedronGeometry(0.019), 0, yy + 0.066, 0, COAL); }
  // la balance à fléau : le panier de charbon d'un côté, l'enfant en contrepoids de l'autre, la femme qui compte
  const bal = f.sub(-0.1, 0.62, -0.1); carvedPost(bal, 0, 0, 0, 0.34, 0.015); const e0: V3 = [0.18, 0.335, 0.02], e1: V3 = [-0.18, 0.295, 0.02]; bal.tube(e0, e1, 0.009, P1.carved, false, 5); bal.cyl(0.02, 0.02, 0.03, 6, 0, 0.3, 0.02, BRASS);
  for (const [e, yy] of [[e0, 0.12], [e1, 0.06]] as [V3, number][]) { bal.cyl(0.058, 0.05, 0.01, 8, e[0], yy, e[2], P1.mat); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; bal.tube([e[0] + Math.cos(a) * 0.055, yy + 0.008, e[2] + Math.sin(a) * 0.055], [e[0], e[1], e[2]], 0.0026, P0.sennit, false, 3); } }
  basket(bal, e1[0], 0.07, e1[2], 0.036, COAL); coals(bal, e1[0], 0.108, e1[2], 0.024, 0.012, 6, 51, 0.02); folk(K, bal.sub(e0[0], e0[2], 0.2, 0.7), 0, 0, 0, cloth(3, 5), { sit: true, y: 0.186, L: [-0.05, 0.33, 0.01], R: [0.05, 0.33, 0.01] });
  folk(K, f, 0.02, 0.83, PI + 0.25, cloth(3, 4), { skirt: cloth(3, 1), long: true, L: [-0.016, 0.115, 0.05], R: [0.026, 0.125, 0.045] }); f.sub(0.02, 0.83, PI + 0.25).box(0.04, 0.05, 0.006, -0.012, 0.12, 0.062, P0.tapa);
  // le bain des mineurs : la gouttière de bambou, la vasque de corail, la mousse, les pagnes propres qui attendent
  const wx = 0.46, wz = 0.62; for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; stone(f, wx + Math.cos(a) * 0.165, 0.004, wz + Math.sin(a) * 0.165, 0.042, i % 2 ? P1.coral : P3.lime, i + 5, 0.85); } pool(f, wx, 0.036, wz, 0.155, 10, 0x4f7f98);
  const gy = 0.3; f.tube([0.44, DECK - 0.03, z1 + 0.0], [wx, gy, wz - 0.06], 0.014, P0.bamboo, false, 6); f.tube([wx - 0.05, 0, wz - 0.19], [wx - 0.01, gy + 0.02, wz - 0.17], 0.008, P0.post, false, 4); f.p.water(fallWater(new THREE.CylinderGeometry(0.009, 0.02, gy - 0.036, 6, 1, true), (gy - 0.036) / 2, -(gy - 0.036) / 2), f.X(wx, wz - 0.045), f.base + 0.036 + (gy - 0.036) / 2, f.Z(wx, wz - 0.045), 0x9fc4d4, f.ry);
  folk(K, f, wx, wz - 0.03, 0.4, 0xa8744e, { y: -0.03, legs: P1.nightBlue, L: [-0.02, 0.19, 0.02], R: [0.024, 0.185, 0.01], work: { s: 1, amp: 0.35, freq: 1.6, axis: [0, 1, 0] } }); for (let i = 0; i < 8; i++) f.add(new THREE.OctahedronGeometry(0.015 + (i % 3) * 0.004), wx + Math.cos(i * 2.2) * 0.07 * (i % 3 ? 1.3 : 0.7), 0.044, wz + 0.03 + Math.sin(i * 2.2) * 0.07, 0xf4f4f0);
  const l0: V3 = [0.64, 0.2, 0.9], l1: V3 = [0.93, 0.2, 0.78]; for (const q of [l0, l1]) f.tube([q[0], 0, q[2]], [q[0], 0.21, q[2]], 0.008, P0.post, false, 4); f.tube(l0, l1, 0.003, P0.sennit, false, 3);
  for (let i = 0; i < 3; i++) { const U = (t: number, y1: number): V3 => [l0[0] + (l1[0] - l0[0]) * t, y1, l0[2] + (l1[2] - l0[2]) * t], t = 0.1 + i * 0.3; facet(f, [U(t, 0.199), U(t + 0.01, 0.09), U(t + 0.21, 0.094), U(t + 0.22, 0.199)], [P3.paintBlue, P0.tapa, P1.ochre][i], true); }
  // celui qui regarde passer le rameur, les cocotiers, les fougères, les lampadaires
  child(K, f, 0.1, 0.44, -2.4, cloth(3, 2), { L: [-0.05, 0.2, 0.03], R: [0.05, 0.2, 0.0], step: 0.03 });
  cocotier(f, -0.9, 0.3, 0.98, 21, { lean: 0.09, ry: 0, crown: 0.27 }); { const hp = hill(0.62, -0.62) * 0.95; cocotier(new Lean(p, 0, 0, 0, 1, 0.012 + hp), 0.62, -0.62, 0.42, 23, { lean: 0.1, ry: 0.5, crown: 0.22 }); }
  for (const [x, z, s] of [[0.78, -0.5, 0.1], [0.32, -0.75, 0.09], [0.46, -0.42, 0.08]]) fern(new Lean(p, 0, 0, 0, 1, 0.012 + hill(x, z) * 0.98), x, z, s, x * 30); fern(f, -0.06, -0.9, 0.1, 6); fern(f, 0.96, 0.4, 0.07, 9);
  // le flanc de la colline : blocs qui dépassent, touffes, une veine qui affleure
  for (const [x, z, r] of [[0.92, -0.42, 0.07], [0.94, -0.7, 0.06], [0.7, -0.93, 0.07], [0.3, -0.9, 0.06], [0.1, -0.6, 0.06]]) stone(new Lean(p, 0, 0, 0, 1, 0.012 + hill(x, z) * 0.9), x, 0, z, r, dark(P0.basaltL, r > 0.065 ? 1.15 : 0.75), x * 70, 0.9);
  for (const [x, z] of [[0.95, -0.55], [0.5, -0.95], [0.9, -0.88]]) fern(new Lean(p, 0, 0, 0, 1, 0.012 + hill(x, z)), x, z, 0.07, x * 40);
  for (const [x, z] of [[-0.28, 0.24], [0.24, 0.93]]) { f.wall(0.009, 0.014, 0.33, 4, x, 0, z, black); f.box(0.042, 0.05, 0.042, x, 0.33, z, 0xffd08a, true); f.cone(0.038, 0.032, 4, x, 0.38, z, black); }
  if (!K.far) return;
  const q = new Lean(K.far()); soil(q, [[-0.1, 0.4, 0.45]], SAND, 201);
  const FX = [0, 0.22, 0.5, 0.78, 0.98], FZ = [-0.98, -0.74, ZF], top: number[] = [], side: number[] = [], cl: number[] = [];
  for (let i = 0; i < 4; i++) { const V = (a: number, b: number): V3 => [FX[a], hill(FX[a], FZ[b]), FZ[b]]; for (let j = 0; j < 2; j++) (j && i && i < 3 ? top : side).push(...V(i, j), ...V(i, j + 1), ...V(i + 1, j), ...V(i + 1, j), ...V(i, j + 1), ...V(i + 1, j + 1)); const a = V(i, 2), b = V(i + 1, 2); cl.push(a[0], 0, ZF, b[0], 0, ZF, ...b, a[0], 0, ZF, ...b, ...a); }
  soup(q, top, 0, 0, 0, 0x7f9a4e); soup(q, side, 0, 0, 0, dark(P0.basaltL, 0.92)); soup(q, cl, 0, 0, 0, P0.basaltL); q.plate(0.2, 0.26, 0.01, mx, DECK, ZF + 0.01, 0x14110f); q.plate(0.7, 0.05, 0.02, 0.5, 0.57, ZF + 0.002, COAL); q.box(x1 - x0, 0.02, z1 - z0, (x0 + x1) / 2, DECK - 0.02, (z0 + z1) / 2, WOOD); for (const x of [0.9, 0.52, 0.16]) q.box(0.03, DECK, 0.03, x, 0, z1 - 0.02, P0.postD);
  q.tube([0.78, DECK - 0.02, z1], [0.78, 0.01, z1 + 0.37], 0.05, WOOD, false, 3);
  const M = q.sub(A[0], A[2], ry); for (const [t, y0, e] of [[0, DECK, A], [len, 0, B]] as [number, number, V3][]) { for (const b of [-1, 1]) M.tube([t, y0, b * 0.21], [t, e[1] + 0.05, b * 0.175], 0.02, WOOD, false, 3); M.cyl(R, R, 0.02, 8, t, e[1] - 0.01, 0, P3.paintRust); }
  for (const s of [-1, 1]) { M.tube([0, A[1], s * R], [len, B[1], s * R], 0.006, 0x2e2c2e, false, 3); for (const [i, t] of (s < 0 ? down : up2).entries()) if (s < 0 ? i !== 1 : i) canoeHull(M, len * t, cab(t) - 0.2, s * R, 0.33, 0.05, 0.07, fleet[(i * 2 + (s < 0 ? 0 : 1) + v) % 5], { inside: s < 0 ? COAL : P1.mat, far: true }); }
  pod(q, hx, 0, hz, 0.4, [[0.21, 0], [0.205, wall + 0.03]], P3.lime, { segs: 3 }); tinRoof(q, hx, wall + 0.03, hz, 0.4, 0.29, 0.22, roof, { far: true }); for (const u of [-0.15, 0.15]) q.plate(0.09, 0.11, 0.01, hx + u, 0.11, hz + 0.208, P3.win, true);
  q.wall(0.047, 0.078, 1.02, 5, kx - 0.03, 0, -0.87, P1.coral); q.box(0.15, 0.18, 0.32, kx, 0, kz, dark(P3.paintGreen, 0.8)); q.plate(0.07, 0.05, 0.01, kx, 0.06, kz + 0.165, 0xff8a3a, true);
  q.cone(0.19, 0.15, 6, tx, 0, tz, COAL); q.wall(0.16, 0.06, 0.13, 4, B[0], 0.36, B[2], P3.ironRust); q.cyl(0.18, 0.19, 0.04, 7, wx, 0, wz, 0x4f7f98); cocotier(q, -0.9, 0.3, 0.98, 21, { lean: 0.09, ry: 0, crown: 0.16, far: true }); cocotier(new Lean(q.p, 0, 0, 0, 1, 0.012 + hill(0.62, -0.62) * 0.95), 0.62, -0.62, 0.42, 23, { lean: 0.1, ry: 0.5, crown: 0.22, far: true });
  for (const [x, z, h] of [[0.57, 0.05, DECK], [tx + 0.22, tz + 0.02, 0], [0.02, 0.83, 0], [kx + 0.03, 0.1, 0]]) q.box(0.05, 0.17, 0.04, x, h, z, 0x9a6a44);
}

// ---------- Les Grands Voyages : la sieste des roussettes ----------

const V = { x: 0.0, z: -0.14, ry: 0.36, n: 14 };
/** Bord intérieur de la voûte, à l'abscisse `x` (repère de la grotte) */
const brim = (x: number) => 0.67 * Math.sqrt(Math.max(0, 1 - (x / 0.7) ** 2));
/** Point de la voûte : le cran `i` de droite à gauche, la profondeur `k` ; `inn` : le dedans */
function vault(i: number, k: number, inn: boolean): V3 {
  const t = (i / V.n) * PI, n = H(i, k * 3 + (inn ? 7 : 1)) - 0.5, s = (inn ? [1, 1.06, 0.92, 0.5, 0] : [1, 1.03, 0.96, 0.72, 0.3])[k], z = (inn ? [0.1, -0.12, -0.4, -0.6, -0.66] : [0.1, -0.14, -0.42, -0.66, -0.78])[k], a = (inn ? 0.7 : 0.89) * s * (1 + n * (inn ? 0.03 : 0.07)), b = (inn ? 0.67 : 0.86) * s * (1 + n * (inn ? 0.03 : 0.12));
  return [Math.cos(t) * a, Math.sin(t) * b, z];
}
/** Roussette pendue par les pieds, ses ailes en manteau : (x, y, z) est sa prise. 44 triangles. `up2` : la tête en haut, les ailes de côté */
function bat(f: Lean, x: number, y: number, z: number, ry: number, s = 1, wing = 0x3a2a26) {
  const g = up(f.sub(x, z, ry, s), y / s); for (const u of [-1, 1]) { g.tube([u * 0.012, 0, 0], [u * 0.014, -0.03, 0], 0.004, 0x2a1e1a, false, 3); facet(g, [[0, -0.03, 0.03], [u * 0.038, -0.045, 0.004], [u * 0.03, -0.125, 0.012], [0.0, -0.135, 0.032]].map((q) => q as V3), u > 0 ? wing : dark(wing, 0.78), true); facet(g, [[u * 0.038, -0.045, 0.004], [0, -0.04, -0.03], [0, -0.13, -0.022], [u * 0.03, -0.125, 0.012]].map((q) => q as V3), dark(wing, 0.7), true); }
  g.ball(0.024, 0, -0.148, 0.004, 0xc8803a, false, 1, 0.95, 1); g.box(0.014, 0.016, 0.02, 0, -0.168, 0.02, 0x6a4030); for (const u of [-1, 1]) g.box(0.009, 0.016, 0.006, u * 0.015, -0.178, -0.004, 0x3a2a26);
}

function siesta(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), g = f.sub(V.x, V.z, V.ry), GRASS = [0x7f9a4e, 0x8a9a48, 0x6f9450][v], ROCK = [P0.basaltL, 0x6e645c, 0x5e6266][v], RED = P2.lashRed, leaf = [0x5f9440, 0x6f9a3c, 0x548a4a][v], DARKR = 0x463a36;
  soil(f, [[0.12, 0.3, 0.6], [-0.4, 0.6, 0.42], [0.6, 0.4, 0.42], [0.0, -0.1, 0.5]], 0xa8967a, 1371); { const q = up(g, 0.004); q.add(new THREE.CircleGeometry(0.6, 10).rotateX(-PI / 2).scale(1.1, 1, 0.8), 0, 0.004, -0.2, 0x5a5048); }

  // la voûte de basalte : l'herbe dessus, la roche sur les flancs, la lèvre taillée, le dedans éclairé par les lampes
  { const T: Record<number, number[]> = {}, add = (c: number, ...P: V3[]) => { const L = (T[c] ??= []); for (const q of P) L.push(...q); }; const { n } = V, lit: number[][] = [[], []];
    for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) { const a = vault(i, k, false), b = vault(i + 1, k, false), c = vault(i, k + 1, false), d = vault(i + 1, k + 1, false), top = i > 2 && i < n - 3, col = top && k ? (k === 3 && H(i, 77) > 0.6 ? dark(ROCK, 0.9) : (i + k) % 3 ? GRASS : dark(GRASS, 0.88)) : (i + k) % 2 ? ROCK : dark(ROCK, 0.84); add(col, a, c, b); add(top ? dark(GRASS, k > 1 ? 0.8 : 0.93) : (i + k) % 3 ? dark(ROCK, 0.78) : col, b, c, d);
        const A = vault(i, k, true), B = vault(i + 1, k, true), C = vault(i, k + 1, true), D = vault(i + 1, k + 1, true), ci = dark(DARKR, 1.2 - (i % 2) * 0.1); if (k) lit[(i + k) % 2].push(...A, ...B, ...C, ...B, ...D, ...C); else { add(ci, A, B, C); add(ci, B, D, C); } }
      const I = vault(i, 0, true), J = vault(i + 1, 0, true), O = vault(i, 0, false), Q = vault(i + 1, 0, false); add([dark(ROCK, 1.12), ROCK, dark(ROCK, 0.86)][i % 3], I, O, J); add([ROCK, dark(ROCK, 0.9), dark(ROCK, 1.08)][i % 3], J, O, Q); }
    { const P: V3[] = []; for (let i = 0; i <= n; i++) P.push(vault(i, 4, false)); for (let i = 1; i < n; i++) add(i % 2 ? ROCK : dark(ROCK, 0.84), P[0], P[i + 1], P[i]); }
    for (const c of Object.keys(T)) soup(g, T[+c], 0, 0, 0, +c); lit.forEach((q, i) => soup(g, q, 0, 0, 0, i ? 0x7a4e2c : 0x6c4426, 'neon')); }
  for (const [x, z, r, s] of [[0.86, 0.16, 0.1, 1], [0.72, 0.2, 0.07, 2], [-0.84, 0.17, 0.11, 3], [-0.7, 0.22, 0.06, 4], [0.92, -0.3, 0.09, 5], [-0.9, -0.3, 0.1, 6]]) stone(g, x, 0, z, r, ROCK, s, 0.9);
  // les lampes du fond, le feu couvert, le trou de fumée
  for (const [x, z, c] of [[-0.3, -0.2, 0.1], [0.28, -0.24, 0.12], [0.0, -0.34, 0.14]]) cocoLamp(g, x, brim(x) * 0.92 - c, z, c); { const q = g.sub(0.06, -0.3); for (let i = 0; i < 6; i++) stone(q, Math.cos(i * 1.05) * 0.08, 0, Math.sin(i * 1.05) * 0.08, 0.03, ROCK, i); q.cone(0.055, 0.05, 6, 0, 0, 0, 0xff8a3a, true); smokeAt(K, g, 0.05, 0.88, -0.3, 0); }

  // les dormeurs : un mineur, une roussette, un mineur… et la poule, qui a voulu essayer
  const hang = (q: Lean, KK: ModelKit, x: number, i: number) => { const y = brim(x) + 0.004, z = 0.075; if (i === 3) { tilted(q, x, y, z, 0, PI, (h) => hen(h, 0, 0, 0.3, 0xe8ddcc)); return; } if (i % 2) { bat(q, x, y, z, (H(i, 2) - 0.5) * 0.5, 1.05 + H(i, 5) * 0.15, i % 4 === 1 ? 0x4a3430 : 0x3a2a26); return; }
    tilted(q, x, y, z, (H(i, 8) - 0.5) * 0.3, PI, (h) => { folk(KK, h, 0, 0, 0, cloth(2, i + v), { L: [0.026, 0.12, 0.042], R: [-0.026, 0.132, 0.042], long: i % 4 === 0, ...(i === 8 ? { beard: [0x3a2a24, 0.04] as [number, number] } : {}) }); }); };
  const SX = [-0.52, -0.42, -0.31, -0.21, -0.1, 0.0, 0.1, 0.2, 0.3, 0.41, 0.52]; SX.forEach((x, i) => { if (i !== 6 && i !== 7) hang(g, still(K), x, i); }); { const pv = g.w(0.15, brim(0.15), 0.075), s = g.on((K.swing ?? K.sway)(pv, [Math.sin(V.ry), 0, Math.cos(V.ry)], 0.09, 0.3), pv); hang(s, still(K), SX[6], 6); hang(s, still(K), SX[7], 7); }
  for (const [x, i] of [[-0.36, 1], [-0.05, 2], [0.26, 3], [0.44, 4]]) bat(g, x, brim(x) * 1.03, -0.13, H(i, 6) - 0.5, 0.95, 0x32241f);
  // au dos, le jour par où elles sortent le soir, ses pieux rouges, l'échelle et le jardin de taros du guetteur
  { const q = g.sub(-0.06, -0.795, PI); facet(q, [[-0.1, 0.02, 0], [0.1, 0.02, 0], [0.085, 0.17, 0], [0.0, 0.21, 0], [-0.085, 0.17, 0]], 0xffc070, false, true); for (const u of [-1, 1]) q.tube([u * 0.12, 0, 0.015], [u * 0.09, 0.2, 0.015], 0.013, RED, false, 5); q.tube([-0.12, 0.195, 0.018], [0.12, 0.195, 0.018], 0.013, RED, false, 5); } for (const [x, z, r] of [[-0.5, -0.78, 0.09], [0.36, -0.8, 0.08], [0.5, -0.72, 0.06]]) stone(g, x, 0, z, r, ROCK, Math.round(x * 30), 0.9); for (let i = 0; i < 5; i++) fern(f, -0.62 + i * 0.12, -0.9 + (i % 2) * 0.05, 0.05, 60 + i, leaf);
  // le déjeuner arrive : elle les compte, la tête penchée
  { const q = folk(K, f, 0.62, 0.24, PI + 0.5, cloth(2, 3), { long: true, L: [-0.045, 0.2, 0.0], R: [0.05, 0.15, 0.06], step: 0.03, look: { amp: 0.4, freq: 0.3 } }); basket(q, 0, 0.19, 0, 0.045, 0xe0a040); }
  for (const [x, c] of [[-0.31, 0x7a5a3a], [0.3, 0x6a4a2a]]) { g.wall(0.012, 0.04, 0.022, 7, x, 0, 0.12, c); g.cyl(0.055, 0.06, 0.006, 8, x, 0, 0.12, dark(c, 1.15)); } for (const [x, z] of [[-0.13, 0.13], [0.09, 0.15], [0.5, 0.12]]) for (const s of [-1, 1]) g.box(0.018, 0.008, 0.045, x + s * 0.014, 0, z, 0x8a6a48);

  // le chef fait le poirier pour leur parler, un petit l'imite, sa sœur le tient par les pieds
  { const flip = (x: number, z: number, ry: number, c: number, k: number, o: FolkO = {}) => { tilted(f, x, 0.262 * k, z, ry, PI, (h) => { const q = h.sub(0, 0, 0, k); folk(K, q, 0, 0, 0, c, { L: [-0.05, 0.255, 0.0], R: [0.05, 0.255, 0.0], ...o }); }); }; flip(0.3, 0.4, PI + 0.5, 0xb04a3a, 1, { apron: 0xe9dcc0, step: 0.03, beard: [0x2a2420, 0.05] }); flip(0.02, 0.62, PI + 0.2, cloth(2, 5), 0.74); kid(K, f, 0.04, 0.68, PI + 0.2, cloth(2, 4), { long: true, L: [-0.02, 0.22, 0.05], R: [0.02, 0.22, 0.05] }); { const x = 0.45, z = 0.5; f.wall(0.02, 0.022, 0.022, 7, x, 0, z, P1.mat); f.cyl(0.036, 0.036, 0.005, 8, x, 0, z, P1.mat); f.tube([x - 0.01, 0.01, z], [x - 0.03, 0.07, z + 0.02], 0.004, RED, false, 3); } }
  // la roussette, elle, dort sur la natte, bien bordée
  { const q = f.sub(0.66, 0.68, 0.45); q.box(0.2, 0.012, 0.4, 0, 0, 0, P1.mat); for (let i = 0; i < 4; i++) q.box(0.2, 0.002, 0.012, 0, 0.012, -0.16 + i * 0.11, dark(P1.mat, 0.75)); q.box(0.14, 0.03, 0.08, 0, 0.012, -0.14, P0.tapa); q.box(0.17, 0.045, 0.23, 0, 0.012, 0.05, [0xe9dcc0, 0xd8a860, 0xc8d0a0][v]); tapaBand(q, 0, 0.018, 0.166, 0.17, 0.034, { a: RED, b: P2.lashBlack }); for (let i = 0; i < 4; i++) facet(q, [[-0.075 + i * 0.04, 0.0585, -0.02], [-0.045 + i * 0.04, 0.0585, -0.02], [-0.06 + i * 0.04, 0.0585, -0.055]], i % 2 ? RED : P2.lashBlack);
    q.ball(0.042, 0, 0.062, -0.13, 0xc8803a, false, 1, 0.85, 1); q.box(0.022, 0.018, 0.026, 0, 0.082, -0.112, 0x6a4030); for (const s of [-1, 1]) { q.box(0.016, 0.012, 0.03, s * 0.028, 0.066, -0.17, 0x3a2a26); q.box(0.014, 0.003, 0.006, s * 0.018, 0.093, -0.13, 0x1f1815); facet(q, [[s * 0.03, 0.062, -0.07], [s * 0.115, 0.03, -0.02], [s * 0.1, 0.02, 0.09], [s * 0.05, 0.062, 0.03]], 0x4a3430, true); }
    folk(K, q, -0.21, -0.02, PI / 2, cloth(2, 1), { sit: true, hair: 0xe8e4dc, long: true, L: [-0.03, 0.08, 0.06], R: [0.03, 0.14, 0.09], work: { s: 1, amp: 0.4, freq: 0.8, axis: [0, 0, 1], tool: (h, a) => facet(h, [[a[0], a[1], a[2]], [a[0] - 0.05, a[1] + 0.03, a[2] + 0.07], [a[0], a[1] + 0.05, a[2] + 0.1], [a[0] + 0.05, a[1] + 0.03, a[2] + 0.07]], 0x8aa84e, true) } }); }

  // le travail attend : la pierre bleue sur son traîneau, l'établi à polir, les lames rangées
  { const q = f.sub(-0.42, 0.42, 0.25); for (const s of [-1, 1]) log(q, [-0.2, 0.025, s * 0.07], [0.22, 0.03, s * 0.07], 0.022, P0.postD); for (let i = 0; i < 4; i++) q.box(0.03, 0.014, 0.2, -0.13 + i * 0.09, 0.045, 0, P0.post); for (const [x, z, y, r] of [[-0.1, 0.03, 0.055, 0.07], [0.04, -0.03, 0.055, 0.075], [0.13, 0.04, 0.055, 0.055], [-0.02, 0.02, 0.12, 0.06]]) stone(q, x, y, z, r, i2(x), Math.round(x * 90), 0.85); rope(q, [0.21, 0.03, 0.07], [0.32, 0.005, 0.02], 0, 0.004); rope(q, [0.21, 0.03, -0.07], [0.32, 0.005, 0.02], 0, 0.004); }
  { const q = f.sub(-0.66, 0.76, 0.63); q.box(0.5, 0.006, 0.17, 0, 0, 0, P1.mat); for (let i = 0; i < 6; i++) adze(q, -0.2 + i * 0.08, 0.006, 0.0, PI / 2 + 0.05, i % 2 ? 0x5a6470 : P0.basalt, 0.9 + i * 0.11); }
  { const q = f.sub(-0.9, 0.36, 0.4); q.box(0.1, 0.06, 0.2, 0, 0, 0, dark(ROCK, 1.15)); q.box(0.05, 0.004, 0.15, 0, 0.06, 0, 0x9aa0a4); q.box(0.03, 0.014, 0.05, 0.005, 0.064, 0.02, 0x5a6470); } basket(f, -0.16, 0, 0.44, 0.05, ROCK); chips(f, -0.42, 0.62, 0.14, 9, ROCK, 7);
  // devant l'entrée : deux poteaux gravés, une étoffe pour qu'on se taise
  for (const s of [-1, 1]) carvedPost(g, s * 0.8, 0, 0.28, 0.4, 0.02, { c: RED, face: true }); torch(f, 0.94, 0, 0.32, 0.32); torch(f, -0.2, 0, 0.93, 0.28); torch(f, -0.93, 0, 0.62, 0.3); gourd(f, 0.42, 0, 0.88, 1.2); pig(f, 0.3, 0, 0.9, 2.4, 0x4a3c36, 0.8);
  cocotier(f, 0.9, -0.84, 0.86, 1372, { leaf, lean: 0.06, ry: 0.6 }); for (const [x, y, z, s] of [[-0.3, 0.8, -0.3, 0.09], [0.24, 0.82, -0.2, 0.08], [-0.05, 0.87, -0.05, 0.07], [0.45, 0.68, -0.42, 0.08]]) fern(up(g, y), x, z, s, Math.round(x * 50 + 40), leaf); for (const [x, z, s] of [[-0.93, 0.9, 0.06], [0.93, 0.92, 0.06], [-0.9, -0.86, 0.09], [0.4, -0.94, 0.07]]) fern(f, x, z, s, Math.round(x * 50 + z * 90), leaf);

  if (!K.far) return;
  const q = new Lean(K.far()), G = q.sub(V.x, V.z, V.ry); q.add(new THREE.CircleGeometry(0.75, 9).rotateX(-PI / 2).scale(1.1, 1, 0.75), 0.05, 0.003, 0.36, 0xa8967a);
  { const out: number[] = [], grass: number[] = [], inn: number[] = [], rim: number[] = []; for (let i = 0; i < V.n; i += 2) { const S2 = [0, 2, 4]; for (let m = 0; m < 2; m++) { const a = vault(i, S2[m], false), b = vault(i + 2, S2[m], false), c = vault(i, S2[m + 1], false), d = vault(i + 2, S2[m + 1], false); (i > 2 && i < 11 ? grass : out).push(...a, ...c, ...b, ...b, ...c, ...d); } const A = vault(i, 0, true), B = vault(i + 2, 0, true), O = vault(i, 0, false), Q = vault(i + 2, 0, false); inn.push(...A, ...B, 0, 0, -0.62); rim.push(...A, ...O, ...B, ...B, ...O, ...Q); } soup(G, out, 0, 0, 0, ROCK); soup(G, grass, 0, 0, 0, GRASS); soup(G, inn, 0, 0, 0, 0x6c4426, 'neon'); up(G, 0.005).add(new THREE.CircleGeometry(0.6, 8).rotateX(-PI / 2).scale(1.1, 1, 0.7), 0, 0.002, -0.2, 0x5a5048); soup(G, rim, 0, 0, 0, dark(ROCK, 0.95)); }
  SX.forEach((x, i) => { if (i === 6 || i === 7) return; const y = brim(x); G.box(0.05, i % 2 ? 0.15 : 0.19, 0.045, x, y - (i % 2 ? 0.15 : 0.19), 0.075, i % 2 ? 0x4a3430 : cloth(2, i + v)); }); for (const x of [-0.25, 0.25]) G.box(0.06, 0.05, 0.06, x, 0.42, -0.2, 0xffd08a, true);
  q.box(0.05, 0.2, 0.045, 0.3, 0.06, 0.4, 0xb04a3a); post(q, 0.62, 0.24, cloth(2, 3), 0, 0.22); G.plate(0.17, 0.17, 0.01, -0.06, 0.02, -0.8, 0xffc070, true, 0, PI); post(q, 0.03, 0.66, cloth(2, 4), 0, 0.14); { const m = q.sub(0.66, 0.68, 0.45); m.box(0.18, 0.055, 0.38, 0, 0, 0, P0.tapa); m.ball(0.045, 0, 0.06, -0.13, 0xc8803a); post(m, -0.21, -0.02, cloth(2, 1), 0, 0.13); } { const m = q.sub(-0.42, 0.42, 0.25); m.box(0.4, 0.05, 0.18, 0, 0, 0, P0.postD); m.box(0.28, 0.1, 0.14, 0, 0.05, 0, 0x5a6470); } q.box(0.5, 0.02, 0.12, -0.66, 0, 0.76, P1.mat, false, 0, 0.63);
  for (const [x, z, h] of [[0.94, 0.32, 0.32], [-0.2, 0.93, 0.28], [-0.93, 0.62, 0.3]]) { q.wall(0.012, 0.014, h, 3, x, 0, z, P0.postD); q.cone(0.026, 0.07, 4, x, h, z, 0xffa040, true); } for (const s of [-1, 1]) G.wall(0.02, 0.022, 0.44, 4, s * 0.8, 0, 0.28, RED); cocotier(q, 0.84, -0.82, 0.86, 1372, { leaf, lean: 0.03, ry: 0.6, far: true, crown: 0.15 });
}
/** La pierre à herminettes : bleue ou noire */
const i2 = (x: number) => (Math.round(x * 100) % 2 ? 0x5a6470 : 0x4a525c);

export const MODELS: MahinaMaquettes = { mine: { size: 2, ages: { 2: siesta, 3: steamMine } } };
