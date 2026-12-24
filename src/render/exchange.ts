import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import type { People } from '../world/archipelago';
import { quad, type ModelKit, type V3, PI } from './frame';
import { Lean, C, IRON, ROPE, H, dk } from './maquette';
import { TEAM_A } from './teamPaint';
import { Face, bay, mosaic, dome, finial } from './models/oriental';
import { pal, isSepti, allyWing, hipRoof, lantern, twoFlags, lamp, tree, shrub, tiles, pick, type ConcessionKit } from './models/concession';
import { islander, small, still, rivalOf, sideColor, type Side } from './merchantport';

/**
 * La halle des échanges (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 9b, 24 déc. 2026), âges 3 à 5, de -1 à
 * 1, façade vers +z, au style de l'allié (Sablais, Jadéens, Septi). Les marchands des trois peuples y fixent les prix : nous,
 * l'allié et l'ancien ennemi (`rivalOf`), qui est de toutes les scènes. Une seule histoire par âge :
 * - Âge industriel, la grande balance : plus haute que la halle, nos marchands dans un plateau, les leurs dans l'autre, et ça ne
 *   tombe jamais juste. Le troisième tient l'aiguille.
 * - Époque moderne, les montagnes russes : la courbe des cours est sortie du tableau, on la descend à trois dans un wagonnet.
 * - Âge futuriste, les prix qui flottent : chaque marchandise flotte à la hauteur de son prix, sur sa barre de lumière.
 */
const BRASS = 0xd8a84a, WHITE = 0xf6f2e8, INK = 0x2a2a30, UP = 0x4ae07a, DOWN = 0xff5a4a;

/** Dessine dans des pièces à part, puis pose le tout par la matrice `m` (un wagonnet sur sa pente) */
export function posed(p: Parts, m: THREE.Matrix4, draw: (f: Lean) => void) {
  const q = new Parts(); draw(new Lean(q, 0, 0, 0, 1, 0));
  for (const g of q.body) { g.applyMatrix4(m); p.body.push(g); } for (const g of q.glow) { g.applyMatrix4(m); p.glow.push(g); }
}
function fruit(f: Lean, x: number, y: number, z: number, r: number, c: number) { f.ball(r, x, y, z, c); }

// ---------- Âge industriel : la grande balance ----------

const HALL = { w: 1.7, d: 0.54, z: -0.68, h: 0.44 };
/** La halle ouverte sur la place : mur du fond et son tableau de craie, colonnes, arcades ou poutre peinte, toit de l'allié */
function openHall(p: Parts, f: Lean, people: People) {
  const c = pal(people, 3), { w: W, d: D, z: Z, h: HH } = HALL, zf = Z + D / 2, zb = Z - D / 2, or = people === 'orient';
  f.shell('b', W, HH, 0.05, 0, 0, zb + 0.025, c.wall); for (const s of [-1, 1]) f.shell('bfd', 0.05, HH, D - 0.06, s * (W / 2 - 0.025), 0, Z, dk(c.wall, 0.94));
  const B = new Face(p, 0, 0, zb + 0.052), R = new Face(p, PI, 0, zb); B.plane(0.8, 0.24, 0, 0.25, 0.004, 0x2a3a30); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) B.plane(k ? 0.12 : 0.24, 0.016, -0.22 + k * 0.22, 0.17 + r * 0.05, 0.008, 0xf4f0e0);
  for (const s of [-1, 0, 1]) { if (or) bay(R, s * 0.5, 0.12, 0.13, 0.2, 'pointed', c.glass, { frame: c.trim, glow: true, seg: 4 }); else { R.plane(0.2, 0.16, s * 0.5, 0.22, 0.004, dk(c.accent, 0.7)); R.plane(0.17, 0.13, s * 0.5, 0.22, 0.007, isSepti() ? 0xf0d89a : 0xf6e4b6, true); for (const u of [-1, 1]) R.plane(0.007, 0.13, s * 0.5 + u * 0.03, 0.22, 0.01, dk(c.accent, 0.7)); } }
  const n = 5; for (let i = 0; i <= n; i++) { const x = -W / 2 + 0.04 + (i * (W - 0.08)) / n; if (or) { f.wall(0.026, 0.03, HH, 6, x, 0, zf - 0.03, c.trim); f.shell('b', 0.065, 0.035, 0.065, x, HH - 0.11, zf - 0.03, c.trim); } else { f.wall(0.022, 0.024, HH, 6, x, 0.02, zf - 0.03, c.accent); f.shell('b', 0.06, 0.025, 0.06, x, 0, zf - 0.03, c.trim); } }
  if (or) {
    const F = new Face(p, 0, 0, zf); for (let i = 0; i < n; i++) { const bw = (W - 0.08) / n, u = -W / 2 + 0.04 + (i + 0.5) * bw; F.plane(bw, 0.19, u, HH - 0.06, 0, c.wall); bay(F, u, HH - 0.16, bw - 0.07, 0.15, 'pointed', 0x5a4a3a, { frame: c.accent, seg: 4 }); }
    f.shell('b', W + 0.04, 0.05, D + 0.04, 0, HH + 0.02, Z, c.trim); mosaic(F, 0, W - 0.04, HH + 0.012, 0.045, [0x2f9e9a, 0xf3eee3, 0x274f8c]);
    for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.55; f.wall(0.17, 0.18, 0.05, 8, x, HH + 0.07, Z, c.wall); dome(p, 0.165, 0.15, x, HH + 0.13, Z, i === 1 ? 0x2f9e9a : 0xf3eee3, 'persian', 8); finial(p, x, HH + 0.28, Z, 0.45); }
  } else { f.shell('b', W + 0.04, 0.05, D + 0.04, 0, HH - 0.03, Z, isSepti() ? 0x8a5a34 : 0x3e7a72); f.shell('b', W + 0.05, 0.01, D + 0.05, 0, HH - 0.012, Z, 0xd8b04a); hipRoof(p, W + 0.2, D + 0.22, 0.26, 0, HH + 0.03, Z, c.roof, 0, { lod: true, rows: 1, step: 0.14 }); }
  for (const s of [-1, 1]) { const x = s * 0.5; if (or) { f.cyl(0.02, 0.014, 0.045, 6, x, HH - 0.2, zf + 0.03, 0xffe2a0, true); f.cone(0.024, 0.03, 6, x, HH - 0.155, zf + 0.03, BRASS); f.box(0.004, 0.06, 0.004, x, HH - 0.13, zf + 0.03, IRON); } else lantern(p, x, HH - 0.11, zf + 0.05, 0.032); }
}
/** Un étal bas devant la halle : épices, étoffes, fruits ou fromages selon `k`, et son marchand */
function counter(f: Lean, K: ModelKit, side: Side, k: number, x: number, z: number) {
  const g = f.sub(x, z); g.shell('b', 0.3, 0.075, 0.12, 0, 0, 0, C.wood); g.shell('b', 0.32, 0.012, 0.14, 0, 0.075, 0, dk(C.wood, 0.78)); g.plate(0.3, 0.05, 0.004, 0, 0.02, 0.062, sideColor(side));
  if (k === 0) for (let i = 0; i < 4; i++) g.cone(0.032, 0.05, 6, -0.105 + i * 0.07, 0.087, 0.0, pick([0xd8902a, 0xb8402a, 0xe0c040, 0x6a8a3a], i));
  else if (k === 1) for (let i = 0; i < 4; i++) g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 6).rotateX(PI / 2), -0.105 + i * 0.07, 0.107, 0, pick([0xc0392e, 0x2f7a5a, 0xe8c04a, 0x6a4a9a], i));
  else { for (let i = 0; i < 6; i++) fruit(g, -0.11 + (i % 3) * 0.05, 0.105, -0.025 + Math.floor(i / 3) * 0.05, 0.024, pick([0xf08a2a, 0xe8c04a], i)); g.cup(0.045, 0.045, 0.035, 9, 0.09, 0.087, 0, 0xf2cc5a); g.cup(0.035, 0.035, 0.03, 9, 0.09, 0.122, 0, 0xf6dc8a); }
  islander(K, f, 3, side, k + 1, x, z - 0.12, 0, k === 1 ? { work: { s: 1, amp: 0.4, freq: 0.8 }, R: [0.05, 0.22, 0.03] } : { L: [-0.04, 0.12, 0.05], R: [0.04, 0.12, 0.05] });
}
function goose(f: Lean, x: number, y: number, z: number, ry: number) { const g = f.sub(x, z, ry); g.ball(0.034, 0, y + 0.036, 0, 0xfafaf6, false, 0.8, 0.75, 1.25); g.tube([0, y + 0.045, 0.03], [0, y + 0.105, 0.045], 0.009, 0xfafaf6, false, 4); g.box(0.018, 0.018, 0.026, 0, y + 0.1, 0.05, 0xfafaf6); g.cone(0.007, 0.022, 4, 0, y + 0.1, 0.07, 0xf08a2a); }
/** La grande balance : pied à marches, colonne, cadran fixe ; le fléau et ses deux plateaux chargés de monde se balancent (`fan`) */
function scales(p: Parts, f: Lean, K: ModelKit, people: People, v: number) {
  const z = 0.14, top = 1.3, L = 0.6, N = still(K), metal = pick([BRASS, 0xc8743a, 0xc8ccd2], v), dm = dk(metal, 0.72);
  f.cup(0.2, 0.22, 0.05, 12, 0, 0, z, dk(WHITE, 0.85)); f.cup(0.15, 0.16, 0.05, 12, 0, 0.05, z, WHITE); f.cup(0.05, 0.1, 0.1, 10, 0, 0.1, z, metal); f.wall(0.026, 0.038, top - 0.2, 8, 0, 0.2, z, metal); for (const y of [0.42, 1.0]) f.cup(0.05, 0.05, 0.03, 8, 0, y, z, dm); f.ball(0.05, 0, top + 0.07, z, metal, false, 1, 1, 1, 1); f.cone(0.02, 0.1, 6, 0, top + 0.11, z, dm);
  // le cadran : trois couleurs, une par peuple, et l'aiguille du milieu qui n'y reste jamais
  { const y = 0.66, zz = z + 0.05; f.add(new THREE.CircleGeometry(0.2, 18, 0, PI), 0, y, zz, dm); f.add(new THREE.CircleGeometry(0.2, 18, 0, PI).rotateY(PI), 0, y, z - 0.04, dm); f.add(new THREE.CircleGeometry(0.175, 16, 0, PI), 0, y, zz + 0.003, 0xfff6dc, true); for (let i = 0; i < 9; i++) { const a = PI * (0.1 + i * 0.1); f.add(new THREE.PlaneGeometry(0.03, i % 4 ? 0.006 : 0.012), Math.cos(a) * 0.148, y + Math.sin(a) * 0.148, zz + 0.005, i < 4 ? sideColor(people) : i > 4 ? TEAM_A : INK, false, a); } }
  const draw = (q: Parts) => {
    const g = f.on(q, [0, 0, 0]), tilt = 0.12;
    g.tube([0, top - 0.42, z + 0.062], [Math.sin(-0.5) * -0.13, top - 0.52, z + 0.062], 0.004, INK, false, 3);
    for (const s of [-1, 1]) { const e: V3 = [s * L, top - s * tilt * 0.6, z], m: V3 = [s * L * 0.5, top + 0.05 - s * tilt * 0.3, z]; g.tube([0, top, z], m, 0.02, metal, false, 6); g.tube(m, e, 0.016, metal, false, 6); g.ball(0.03, ...e, dm);
      const y = e[1] - 0.86, R = 0.275; for (let k = 0; k < 3; k++) { const a = (k * PI * 2) / 3 + PI / 2 + PI / 3; g.tube(e, [e[0] + Math.cos(a) * R * 0.94, y + 0.05, z + Math.sin(a) * R * 0.94], 0.005, dm, false, 3); }
      g.cyl(R, R * 0.75, 0.05, 14, e[0], y, z, metal); g.wall(R + 0.008, R + 0.008, 0.016, 14, e[0], y + 0.042, z, dm); const x = e[0], t = y + 0.05;
      if (s < 0) { islander(N, g, 3, 'us', 0, x - 0.1, z + 0.08, 0.5, { y: t, R: [0.06, t + 0.24, 0.02] }); islander(N, g, 3, 'us', 1, x + 0.08, z - 0.06, 0.2, { y: t, L: [-0.05, t + 0.12, 0.05], R: [0.05, t + 0.12, 0.05] }); g.cyl(0.05, 0.045, 0.1, 8, x - 0.1, t, z - 0.12, 0x8a5a3a); g.wall(0.052, 0.05, 0.012, 8, x - 0.1, t + 0.07, z - 0.12, IRON); for (let i = 0; i < 2; i++) g.ball(0.045, x + 0.01 + i * 0.1, t + 0.03, z + 0.15 - i * 0.05, pick([0xd8c8a0, 0xc8b080], i), false, 1.1, 0.8, 0.9); g.cyl(0.055, 0.055, 0.04, 10, x - 0.18, t, z - 0.02, 0xf2cc5a); goose(g, x - 0.17, t + 0.04, z - 0.02, -0.3); }
      else { islander(N, g, 3, people, 0, x - 0.08, z + 0.07, -0.3, { y: t, L: [-0.06, t + 0.24, 0.02] }); islander(N, g, 3, people, 1, x + 0.1, z + 0.02, -0.4, { y: t }); for (let i = 0; i < 3; i++) g.shell('', 0.1, 0.075, 0.1, x + 0.02 + (i % 2) * 0.1 - (i === 2 ? 0.05 : 0), t + Math.floor(i / 2) * 0.076, z - 0.13, pick([0xb0522a, 0x3a6a5a, 0xd8b04a], i)); for (let i = 0; i < 3; i++) g.add(new THREE.CylinderGeometry(0.024, 0.024, 0.2, 7).rotateZ(PI / 2), x - 0.06, t + 0.024 + (i === 2 ? 0.04 : 0), z + 0.16 + (i % 2) * 0.05 - (i === 2 ? 0.02 : 0.02), pick([0xc0392e, 0x274f8c, 0xd9a43c], i)); 
        // un petit pendu sous le plateau, qui pèse de tout son poids
        const h = g.sub(x + 0.2, z + 0.12, 0.7, 0.72); islander(N, h, 3, people, 2, 0, 0, 0, { y: y / 0.72 - 0.235, L: [-0.035, y / 0.72 - 0.004, 0.0], R: [0.035, y / 0.72 - 0.004, 0.0], hat: 'none', skirt: undefined, step: 0.02 }); }
      // le nôtre se pend à une corde : chacun son petit tricheur
      if (s < 0) { const px = x + 0.16, pz = z + 0.17, h = g.sub(px, pz, 0.7, 0.72), hy = y - 0.17; g.tube([px, y + 0.01, pz], [px, hy - 0.05, pz], 0.006, ROPE, false, 3); islander(N, h, 3, 'us', 2, 0, 0, 0, { y: hy / 0.72 - 0.235, L: [-0.006, hy / 0.72 - 0.03, 0.0], R: [0.006, hy / 0.72 + 0.01, 0.0], hat: 'none', step: 0.03 }); }
    }
    // les pigeons du fléau, qui ne comptent pas
    for (const [u, k] of [[-0.34, 1], [-0.27, -1], [0.3, 1]]) { const y = top + 0.068 - u * 0.075; g.ball(0.02, u, y + 0.012, z, 0x9aa0b0, false, 1.4, 0.9, 0.9, 0); g.ball(0.011, u + k * 0.022, y + 0.032, z, 0x6a7088, false, 1, 1, 1, 0); g.box(0.022, 0.006, 0.012, u - k * 0.032, y + 0.01, z, 0x7a8098); }
  };
  if (K.fan) K.fan(draw, f.w(0, top, z), [0, 0, 1], 0.05, 0.32, 0); else draw(p);
}
function age3(p: Parts, f: Lean, K: ConcessionKit, people: People, v: number) {
  const c = pal(people, 3), rival = rivalOf(people), zf = HALL.z + HALL.d / 2;
  tiles(p, -0.86, zf + 0.02, 0.86, 0.9, 0.29, c.ground, c.ground2); openHall(p, f, people); scales(p, f, K, people, v);
  counter(f, K, people, 0, -0.56, zf + 0.09); counter(f, K, rival, 1, 0, zf + 0.09); counter(f, K, 'us', 2, 0.56, zf + 0.09);
  // l'arbitre du troisième peuple, sur les marches, le nez sur l'aiguille
  f.shell('b', 0.14, 0.3, 0.12, 0.16, 0, 0.36, 0xa8764a); for (let i = 0; i < 3; i++) f.shell('b', 0.14, 0.1 * (i + 1) - 0.02, 0.05, 0.16, 0, 0.545 - i * 0.05, dk(0xa8764a, 0.92)); { const g = islander(K, f, 3, rival, 0, 0.16, 0.35, -2.4, { y: 0.3, R: [0.03, 0.47, 0.07], L: [-0.045, 0.4, 0.03] }); g.add(new THREE.TorusGeometry(0.03, 0.006, 3, 9), 0.03, 0.5, 0.085, BRASS); }
  // nous : la grand-mère dans son fauteuil, dernier argument ; eux : une brouette de pastèques
  { const g = f.sub(-0.62, 0.68, 0.3); islander(K, g, 3, 'us', 0, -0.16, 0, PI / 2, { step: 0.035, L: [-0.035, 0.11, 0.06], R: [0.035, 0.11, 0.06] }); islander(K, g, 3, 'us', 2, 0.16, 0, PI / 2, { step: 0.035, L: [-0.035, 0.11, -0.06], R: [0.035, 0.11, -0.06] }); for (const s of [-1, 1]) g.box(0.28, 0.01, 0.01, 0, 0.1, s * 0.05, C.darkwood); g.shell('b', 0.12, 0.05, 0.11, 0, 0.11, 0, 0x7a2a3a); g.shell('b', 0.13, 0.15, 0.03, 0, 0.11, -0.055, 0x8e3444); for (const s of [-1, 1]) g.shell('b', 0.025, 0.08, 0.11, s * 0.06, 0.11, 0, 0x8e3444); const m = islander(still(K), g, 3, 'us', 1, 0, 0.005, 0, { sit: true, y: 0.16, hat: 'none', hair: 0xeeeae2, skirt: 0x5a4a6a, L: [-0.015, 0.2, 0.06], R: [0.015, 0.2, 0.06] }); m.ball(0.016, 0, 0.29, -0.012, 0xeeeae2); m.shell('b', 0.05, 0.03, 0.02, 0, 0.19, 0.06, 0xd8577a); }
  { const g = f.sub(0.72, 0.52, -2.5); islander(K, g, 3, people, 1, 0, -0.16, 0, { step: 0.04, L: [-0.045, 0.1, 0.06], R: [0.045, 0.1, 0.06] }); g.shell('b', 0.14, 0.05, 0.18, 0, 0.06, 0.05, 0x8a6a4a); for (const s of [-1, 1]) g.tube([s * 0.045, 0.1, -0.1], [s * 0.05, 0.07, 0.02], 0.006, C.darkwood, false, 3); g.add(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 8).rotateZ(PI / 2), 0, 0.04, 0.15, INK); for (const [x, y, z] of [[-0.03, 0.13, 0.0], [0.035, 0.13, 0.07], [0, 0.18, 0.04]]) { g.ball(0.045, x, y, z, 0x3f7a3a, false, 1, 0.9, 1.15, 0); } }
  // la file de ce qui attend d'être pesé : les poids de cuivre, le cochon, l'enclume, le tuba
  for (const [x, z, r] of [[-0.26, 0.52, 0.055], [-0.14, 0.58, 0.042], [-0.05, 0.62, 0.03]]) { f.cup(r, r, r * 1.5, 9, x, 0, z, BRASS); f.cup(r * 0.4, r * 0.4, r * 0.35, 6, x, r * 1.5, z, dk(BRASS, 0.8)); f.cup(r * 0.6, r * 0.6, r * 0.3, 7, x, r * 1.85, z, BRASS); }
  { const g = f.sub(0.24, 0.78, -1.9); g.box(0.07, 0.055, 0.12, 0, 0.03, 0, 0xf0a8a8); g.box(0.05, 0.05, 0.045, 0, 0.045, 0.075, 0xf0a8a8); g.box(0.026, 0.02, 0.014, 0, 0.052, 0.102, 0xd8808a); for (const s of [-1, 1]) { g.box(0.014, 0.018, 0.006, s * 0.018, 0.092, 0.07, 0xd8808a); for (const t of [-1, 1]) g.shell('tb', 0.016, 0.032, 0.016, s * 0.022, 0, t * 0.04, 0xe09898); } }
  { const x = 0.42, z = 0.82; f.shell('b', 0.06, 0.03, 0.05, x, 0, z, IRON); f.shell('b', 0.035, 0.03, 0.03, x, 0.03, z, IRON); f.shell('b', 0.12, 0.03, 0.05, x + 0.01, 0.06, z, 0x5a5a62); f.cone(0.02, 0.04, 4, x + 0.08, 0.05, z, 0x5a5a62); }
  // celui qui note tout et n'y comprend plus rien, un petit qui goûte
  { const g = islander(K, f, 3, rival, 1, -0.28, 0.78, 2.7, { L: [-0.02, 0.12, 0.06], work: { s: 1, amp: 0.25, freq: 1.6 }, R: [0.02, 0.14, 0.06] }); g.shell('b', 0.07, 0.006, 0.09, -0.01, 0.12, 0.08, WHITE); quad(p, g.w(-0.045, 0.12, 0.12), g.w(0.025, 0.12, 0.12), g.w(0.03, 0.004, 0.17), g.w(-0.04, 0.004, 0.17), WHITE, false, true); quad(p, g.w(-0.04, 0.004, 0.17), g.w(0.03, 0.004, 0.17), g.w(0.05, 0.006, 0.34), g.w(-0.03, 0.006, 0.32), 0xeae4d4, false, true); }
  small(K, f, 3, 'us', 0, 0.76, -0.14, 0.4, { R: [0.01, 0.16, 0.04] }); twoFlags(p, K, people, 0, 0.92, 0.62, 1.78, c.metal); for (const s of [-1, 1]) lamp(p, people, 3, s * 0.9, 0.28, 0.32); for (const [x, z, q] of [[-0.93, -0.18, 0.055], [-0.93, -0.06, 0.04], [0.93, -0.2, 0.05]]) shrub(p, x, z, q, 3);
  // un porteur de sac et un petit avec son chat, qui vont encore en rajouter
  { const g = islander(K, f, 3, 'us', 0, -0.36, 0.3, -0.9, { step: 0.045, hat: 'none', L: [-0.045, 0.235, 0.01], R: [0.045, 0.235, 0.01] }); g.ball(0.055, 0, 0.235, 0, 0xd8c8a0, false, 1.3, 0.75, 1); }
  { const g = small(K, f, 3, people, 0, 0.36, 0.44, 0.9, { L: [-0.02, 0.1, 0.05], R: [0.02, 0.1, 0.05] }); g.ball(0.028, 0, 0.115, 0.06, 0xe08a3a, false, 1.2, 0.9, 0.9); g.ball(0.018, 0.03, 0.14, 0.066, 0xe08a3a); g.tube([-0.03, 0.115, 0.06], [-0.045, 0.06, 0.065], 0.006, 0xe08a3a, false, 3); }
}

// ---------- Époque moderne : les montagnes russes ----------

const COURBE = new THREE.CatmullRomCurve3([[0.3, 0.99, -0.26], [0.47, 1.25, -0.2], [0.66, 1.18, -0.04], [0.8, 0.66, 0.24], [0.72, 0.4, 0.52], [0.42, 0.62, 0.7], [0.1, 0.56, 0.74], [-0.24, 0.22, 0.68], [-0.5, 0.1, 0.58]].map((q) => new THREE.Vector3(...(q as V3))), false, 'centripetal');
/** Le repère de la voie en `t` : position, avant, côté, dessus */
function railAt(t: number) {
  const o = COURBE.getPointAt(t), a = COURBE.getTangentAt(t), s = new THREE.Vector3(0, 1, 0).cross(a).normalize(), u = a.clone().cross(s).normalize();
  return { o, a, s, u, m: (dy = 0) => new THREE.Matrix4().makeBasis(s, u, a).setPosition(o.clone().addScaledVector(u, dy)) };
}
function coaster(p: Parts, f: Lean, n: number, ties: boolean) {
  const at = (t: number, k: number): V3 => { const r = railAt(t); return r.o.clone().addScaledVector(r.s, k * 0.045).toArray() as V3; };
  for (let i = 0; i < n; i++) { const t = i / n, r = railAt(t + 0.5 / n), col = r.a.y > 0.03 ? UP : DOWN; for (const k of [-1, 1]) f.tube(at(t, k), at((i + 1) / n, k), 0.012, col, 'neon', ties ? 4 : 3); if (!ties) continue; const g = new THREE.BoxGeometry(0.11, 0.008, 0.018).translate(0, -0.012, 0).applyMatrix4(r.m()); p.add(g, 0, 0.012, 0, 0xe8e4dc); }
  for (const t of ties ? [0.1, 0.22, 0.31, 0.4, 0.5, 0.6, 0.7, 0.8] : [0.14, 0.31, 0.5, 0.72]) { const { o } = railAt(t); f.cyl(0.009, 0.012, o.y - 0.02, 4, o.x, 0, o.z, 0xc8ccd2); }
}
function age4(p: Parts, f: Lean, K: ConcessionKit, people: People, v: number) {
  const c = pal(people, 4), rival = rivalOf(people), N = still(K), car = pick([0xf2c84b, 0x4a9ad0, 0xf08a3a], v);
  tiles(p, -0.9, -0.3, 0.9, 0.92, 0.3, c.ground, c.ground2); allyWing(p, people, 4, -0.02, -0.72, 1.66, 0.4, { floors: 1, fh: 0.33, door: 0.5, win: 6, side: 1, back: true });
  // le tableau des cours : la grille, les flèches, et la courbe qui en sort par le coin
  { const x = -0.3, z = -0.29, w = 1.22, y = 0.44, h = 0.7; for (const s of [-1, 1]) f.shell('tb', 0.04, y, 0.04, x + s * 0.5, 0, z, c.metal); f.shell('', w + 0.05, h + 0.05, 0.04, x, y - 0.025, z, c.trim); f.plate(w, h, 0.006, x, y, z + 0.022, 0x141a24); const F = new Face(p, 0, x, z + 0.027), B = new Face(p, PI, x, z - 0.021);
    for (let i = 1; i < 6; i++) F.plane(w - 0.04, 0.004, 0, y + (i * h) / 6, 0, 0x2f4a5a); for (let i = 1; i < 9; i++) F.plane(0.004, h - 0.04, -w / 2 + (i * w) / 9, y + h / 2, 0, 0x2f4a5a);
    // un carré de couleur par peuple, et ce qu'il vaut ce matin
    [TEAM_A, pal(people, 3).flag, pal(rival, 3).flag].forEach((col, i) => { F.plane(0.06, 0.045, -0.53 + i * 0.2, y + h - 0.07, 0.003, col); F.plane(0.08, 0.012, -0.445 + i * 0.2, y + h - 0.06, 0.003, 0xffe2a0, true); F.plane(0.055, 0.012, -0.457 + i * 0.2, y + h - 0.082, 0.003, 0xffe2a0, true); });
    const L = [[-0.88, 0.56], [-0.7, 0.7], [-0.56, 0.6], [-0.36, 0.86], [-0.2, 0.74], [0.02, 0.98], [0.14, 0.88], [0.31, 0.99]]; for (let i = 0; i < 7; i++) f.tube([L[i][0], L[i][1], z + 0.036], [L[i + 1][0], L[i + 1][1], z + 0.036], 0.014, L[i + 1][1] > L[i][1] ? UP : DOWN, 'neon', 4);
    for (let i = 0; i < 4; i++) { const u = -0.02 + i * 0.16, up = (i + v) % 3 > 0; F.add(new THREE.CircleGeometry(0.028, 3), u - 0.02, y + 0.075, 0.003, up ? UP : DOWN, 'neon', up ? PI / 2 : -PI / 2); F.plane(0.055, 0.014, u + 0.05, y + 0.09, 0.003, 0xffe2a0, true); F.plane(0.04, 0.014, u + 0.045, y + 0.062, 0.003, 0xffe2a0, true); }
    B.plane(w, h, 0, y + h / 2, 0.006, dk(c.accent, 0.9)); for (const [r, col] of [[0.24, BRASS], [0.2, 0xf2cc5a]] as const) B.add(new THREE.CircleGeometry(r, 18), 0, y + h / 2, r === 0.2 ? 0.01 : 0.008, col, r === 0.2); B.plane(0.03, 0.24, 0, y + h / 2, 0.013, dk(BRASS, 0.7)); for (const s of [-1, 1]) B.plane(0.13, 0.028, 0, y + h / 2 + s * 0.05, 0.013, dk(BRASS, 0.7)); }
  coaster(p, f, 34, true);
  // le wagonnet : les trois marchands, bras en l'air, au bord de la grande descente ; il tremble
  { const r = railAt(0.255), m = r.m(0.012).premultiply(new THREE.Matrix4().makeTranslation(0, 0.012, 0)), o = r.o, draw = (q: Parts) => posed(q, m, (g) => {
      g.box(0.13, 0.055, 0.36, 0, 0.014, 0, car); g.box(0.135, 0.012, 0.365, 0, 0.066, 0, WHITE); g.add(new THREE.CylinderGeometry(0.065, 0.065, 0.055, 8, 1, false, 0, PI).rotateY(-PI / 2), 0, 0.041, 0.18, car); g.ball(0.02, 0, 0.05, 0.245, 0xfff0c0); for (const s of [-1, 1]) for (const z of [-0.11, 0.11]) g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 7).rotateZ(PI / 2), s * 0.06, 0.014, z, INK);
      ([['us', 1, 0.1], [people, 0, -0.01], [rival, 1, -0.12]] as [Side, number, number][]).forEach(([s, i, z], k) => islander(N, g, 4, s, i, 0, z, 0, { y: 0.012, L: [-0.06 - k * 0.006, 0.255, 0.01], R: [0.06, 0.25 + (k % 2) * 0.015, -0.01], ...(k === 0 ? { hat: 'none' } : {}) })); });
    if (K.fan) K.fan(draw, [o.x, o.y, o.z], [r.s.x, r.s.y, r.s.z], 0.035, 2.2, 0, 0.006); else draw(p);
    // le chapeau qui n'a pas suivi
    f.cyl(0.036, 0.036, 0.005, 8, 0.42, 1.62, -0.3, 0xe8d8a8); f.cup(0.02, 0.022, 0.024, 7, 0.42, 1.624, -0.3, 0xe8d8a8); }
  // l'arrivée : l'étal de fruits et le wagonnet d'avant, dont ne dépassent que les jambes
  { const x = -0.66, z = 0.54, y = 0.0; for (let i = 0; i < 20; i++) { const a = i * 2.4, d = 0.03 + (i % 7) * 0.026; fruit(f, x + Math.cos(a) * d, 0.17 - d * 0.75, z + Math.sin(a) * d * 0.9, 0.034, pick([0xf08a2a, 0xe8c04a, 0xd84a3e, 0x9ac84a], i)); } for (let i = 0; i < 6; i++) fruit(f, x + 0.24 + H(i, 1) * 0.34, 0.03, z + 0.12 + H(i, 2) * 0.24, 0.028, pick([0xf08a2a, 0xd84a3e], i)); for (const [dx, dz, r] of [[-0.2, 0.05, 0.3], [0.08, -0.2, -0.2]]) { f.shell('tb', 0.17, 0.09, 0.02, x + dx, y, z + dz, C.wood, false, 0, r + PI / 2); f.shell('b', 0.17, 0.02, 0.09, x + dx - 0.03, 0.05, z + dz, dk(C.wood, 0.85), false, 0.3, r); }
    f.shell('', 0.24, 0.05, 0.12, x + 0.13, 0.06, z + 0.02, pick([0x4a9ad0, 0xf08a3a, 0xf2c84b], v), false, 0.5, -0.25); for (const k of [0, 1, 2]) for (const s of [-1, 1]) { const e = (k - 1) * 0.1 + s * 0.018, u = (k - 1) * 0.135 + s * 0.036, hy = 0.235 + (s * (k - 1) > 0 ? 0.025 : 0) + (k === 1 && s > 0 ? 0.03 : 0), bx = x - 0.01, bz = z + 0.03; f.tube([bx + e * 0.81, 0.11, bz - e * 0.59], [bx + u * 0.81, hy, bz - u * 0.59], 0.015, [TEAM_A, pal(people, 3).flag, pal(rival, 3).flag][k], false, 5); f.box(0.026, 0.024, 0.05, bx + u * 0.81, hy, bz - u * 0.59 + 0.01, INK, false, 0, 0.6); }
    for (const s of [-1, 1]) f.tube([x + s * 0.16 - 0.02, 0, z - 0.16], [x + s * 0.13 - 0.1, 0.3, z - 0.2], 0.008, C.darkwood, false, 4); for (let i = 0; i < 5; i++) quad(p, f.w(x - 0.24 + i * 0.066, 0.31, z - 0.24), f.w(x - 0.174 + i * 0.066, 0.31, z - 0.24), f.w(x - 0.15 + i * 0.066, 0.24, z - 0.06), f.w(x - 0.216 + i * 0.066, 0.24, z - 0.06), i % 2 ? WHITE : 0xd84a3e, false, true); islander(K, f, 4, people, 2, x + 0.26, z - 0.2, -0.9, { L: [-0.03, 0.2, 0.03], R: [0.03, 0.2, 0.03] }); }
  // la corbeille : l'un s'arrache les cheveux, l'autre a deux téléphones, le troisième suit à la jumelle ; les papiers volent
  islander(K, f, 4, 'us', 1, 0.02, 0.26, 0.6, { L: [-0.024, 0.2, 0.01], R: [0.024, 0.2, 0.01] }); { const g = islander(K, f, 4, people, 1, 0.27, 0.2, 0.2, { L: [-0.03, 0.165, 0.012], R: [0.03, 0.165, 0.012] }); for (const s of [-1, 1]) g.box(0.012, 0.045, 0.014, s * 0.03, 0.145, 0.01, INK); }
  { const g = islander(K, f, 4, rival, 0, -0.22, 0.34, 1.1, { L: [-0.016, 0.17, 0.045], R: [0.016, 0.17, 0.045] }); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.011, 0.014, 0.05, 6).rotateX(PI / 2), s * 0.013, 0.168, 0.05, INK); } for (let i = 0; i < 9; i++) f.add(new THREE.PlaneGeometry(0.045, 0.032).rotateX(-PI / 2), -0.36 + H(i, 7) * 0.8, 0.006 + H(i, 8) * 0.004, 0.0 + H(i, 9) * 0.42, WHITE, false, 0, 0, H(i, 6) * 6);
  // la grand-mère qui achète quand ça baisse, et tricote ; le guichet « un tour, une pièce » et sa file aux trois casques
  { const x = 0.36, z = 0.46; f.shell('b', 0.2, 0.014, 0.07, x, 0.05, z, C.wood); f.shell('b', 0.2, 0.06, 0.012, x, 0.07, z - 0.04, C.wood); for (const s of [-1, 1]) f.box(0.014, 0.05, 0.06, x + s * 0.08, 0, z, IRON); const g = islander(K, f, 4, 'us', 1, x - 0.03, z, 0.5, { sit: true, y: 0.064, hair: 0xeeeae2, skirt: 0x7a4a7a, L: [-0.02, 0.12, 0.06], R: [0.02, 0.12, 0.06] }); g.ball(0.015, 0, 0.2, -0.014, 0xeeeae2); g.shell('b', 0.04, 0.05, 0.012, 0, 0.075, 0.075, 0x4ab88a); f.ball(0.028, x + 0.07, 0.092, z, 0x4ab88a); }
  { const x = 0.2, z = -0.06; f.shell('b', 0.17, 0.2, 0.15, x, 0, z, WHITE); f.plate(0.11, 0.07, 0.004, x, 0.09, z + 0.077, 0xffe2a0, true); for (let i = 0; i < 4; i++) f.shell('b', 0.05, 0.02, 0.2, x - 0.075 + i * 0.05, 0.2, z, i % 2 ? WHITE : 0xd84a3e); f.cup(0.045, 0.045, 0.02, 10, x, 0.22, z, BRASS); ([[rival, 1], ['us', 2], [people, 0]] as [Side, number][]).forEach(([s, i], k) => { const g = islander(K, f, 4, s, i, x - 0.15 - k * 0.115, z + 0.03 + k * 0.012, PI / 2 + 0.1, { hat: 'helmet', hatColor: car }); if (k === 1) g.box(0.03, 0.03, 0.006, 0.05, 0.05, 0.02, WHITE); }); }
  // la photo souvenir : on s'y voit crier, il montre du doigt, l'autre ne veut pas la voir
  { const g = f.sub(0.11, 0.78, 0.5); for (const s of [-1, 1]) g.box(0.014, 0.1, 0.014, s * 0.1, 0, 0, c.metal); g.shell('', 0.27, 0.17, 0.02, 0, 0.09, 0, c.trim); g.plate(0.245, 0.145, 0.004, 0, 0.102, 0.011, 0xbfe4f4, true); ([[-1, TEAM_A], [0, pal(people, 3).flag], [1, pal(rival, 3).flag]] as [number, number][]).forEach(([u, col]) => { g.plate(0.045, 0.05, 0.002, u * 0.075, 0.102, 0.015, col); g.plate(0.03, 0.035, 0.002, u * 0.075, 0.155, 0.015, 0xe8b88a); g.plate(0.014, 0.014, 0.002, u * 0.075, 0.158, 0.018, INK); for (const s of [-1, 1]) g.tube([u * 0.075 + s * 0.02, 0.145, 0.016], [u * 0.075 + s * 0.032, 0.215 + s * u * 0.01, 0.016], 0.005, col, false, 3); });
    islander(K, g, 4, people, 0, -0.24, 0.06, 1.9, { R: [0.02, 0.17, 0.11], L: [-0.045, 0.1, 0.02] }); islander(K, g, 4, 'us', 1, 0.23, 0.1, -0.2, { hat: 'none', L: [-0.012, 0.165, 0.04], R: [0.012, 0.165, 0.04] }); }
  twoFlags(p, K, people, 0, 0.93, 0.62, 1.84, c.metal); lamp(p, people, 4, -0.92, 0.32, 0.36); lamp(p, people, 4, 0.92, -0.1, 0.36); tree(p, people, 0.9, -0.88, 0.45, 1);
}

// ---------- Âge futuriste : les prix qui flottent ----------

/** Les barres de prix, du moins cher au plus cher : place, hauteur ; la couleur dit si ça monte */
const BARS: [number, number, number, boolean][] = [[-0.78, 0.22, 0.05, true], [-0.56, 0.02, 0.34, true], [-0.33, 0.12, 0.26, false], [-0.12, -0.08, 0.6, true], [0.12, 0.06, 0.48, false], [0.27, -0.08, 0.72, true], [0.5, 0.08, 0.9, true], [0.78, -0.16, 1.3, true]];
/** Ce qui se vend, posé au-dessus de sa barre ; `k` : lequel */
function ware(f: Lean, k: number, x: number, y: number, z: number, v: number) {
  const g = f.sub(x, z, 0.5);
  if (k === 0) g.ball(0.034, 0, y + 0.02, 0, 0x8a8a8e, false, 1.2, 0.7, 1);
  else if (k === 1) { for (let i = 0; i < 4; i++) { const a = -0.5 + i * 0.32; g.tube([Math.sin(a) * 0.02, y + 0.12, 0], [Math.sin(a) * 0.11, y + 0.06, 0.02], 0.016, 0xf2cc3a, false, 5); g.tube([Math.sin(a) * 0.11, y + 0.06, 0.02], [Math.sin(a) * 0.13, y + 0.005, 0.03], 0.012, 0xf2cc3a, false, 5); } g.box(0.02, 0.03, 0.02, 0, y + 0.115, 0, 0x6a5a2a); }
  else if (k === 2) { g.shell('', 0.07, 0.035, 0.17, 0, y, 0, 0xc0392e); g.shell('', 0.066, 0.065, 0.07, 0, y + 0.035, -0.045, 0xc0392e); g.shell('', 0.074, 0.014, 0.18, 0, y - 0.012, 0, WHITE); for (let i = 0; i < 3; i++) g.shell('b', 0.05, 0.008, 0.008, 0, y + 0.037 + i * 0.016, 0.02 - i * 0.012, WHITE); }
  else if (k === 3) { g.add(new THREE.SphereGeometry(0.08, 8, 5).scale(1.35, 0.8, 0.5), 0, y + 0.07, 0, pick([0x4a9ad0, 0xf08a5a, 0x5ab88a], v)); g.add(new THREE.CircleGeometry(0.05, 3), -0.13, y + 0.07, 0.002, pick([0x3a7ab0, 0xd8703a, 0x3f9a70], v)); g.add(new THREE.CircleGeometry(0.05, 3).rotateY(PI), -0.13, y + 0.07, -0.002, pick([0x3a7ab0, 0xd8703a, 0x3f9a70], v)); g.ball(0.013, 0.07, y + 0.085, 0.034, INK); }
  else if (k === 4) { g.cyl(0.03, 0.022, 0.012, 8, 0, y, 0, 0x3a5ab0); g.cyl(0.062, 0.03, 0.07, 9, 0, y + 0.012, 0, 0xfafaf6); g.cyl(0.024, 0.062, 0.045, 9, 0, y + 0.082, 0, 0xfafaf6); g.cyl(0.036, 0.024, 0.022, 8, 0, y + 0.127, 0, 0x3a5ab0); g.wall(0.0635, 0.0585, 0.018, 9, 0, y + 0.062, 0, 0x3a5ab0); }
  else if (k === 5) { g.box(0.12, 0.016, 0.12, 0, y + 0.075, 0, 0xb0703a); g.box(0.12, 0.14, 0.014, 0, y + 0.085, -0.053, 0xb0703a); for (const s of [-1, 1]) for (const t of [-1, 1]) g.box(0.014, 0.075, 0.014, s * 0.05, y, t * 0.05, 0x8a5630); g.box(0.1, 0.02, 0.1, 0, y + 0.09, 0.004, 0xd84a5a); }
}
function teapot(f: Lean, x: number, y: number, z: number, c: number) {
  const g = f.sub(x, z, -0.55); g.add(new THREE.SphereGeometry(0.1, 10, 6).scale(1, 0.85, 1), 0, y + 0.09, 0, c); g.cyl(0.045, 0.05, 0.016, 9, 0, y + 0.168, 0, dk(c, 0.8)); g.ball(0.018, 0, y + 0.195, 0, BRASS); g.tube([0.08, y + 0.07, 0], [0.15, y + 0.12, 0], 0.022, c, false, 6); g.tube([0.15, y + 0.12, 0], [0.175, y + 0.17, 0], 0.014, c, false, 6); g.add(new THREE.TorusGeometry(0.05, 0.013, 4, 8), -0.115, y + 0.1, 0, dk(c, 0.8)); g.wall(0.1, 0.1, 0.014, 10, 0, y + 0.083, 0, BRASS);
}
function age5(p: Parts, f: Lean, K: ConcessionKit, people: People, v: number) {
  const c = pal(people, 5), rival = rivalOf(people), or = people === 'orient', N = still(K);
  // la Bourse des îles, basse et claire, au style de l'allié, sa coupole ou son toit, sa bande de cours qui défile
  tiles(p, -0.9, -0.4, 0.9, 0.92, 0.3, c.ground, c.ground2); const top = allyWing(p, people, 5, 0, -0.7, 1.6, 0.42, { floors: 1, fh: 0.32, door: 0, win: 6, side: 1, back: true }); if (or) { f.wall(0.22, 0.23, 0.05, 12, 0, top, -0.7, c.wall); dome(p, 0.21, 0.2, 0, top + 0.05, -0.7, 0xa8d0da, 'persian', 10, true); finial(p, 0, top + 0.25, -0.7, 0.6); }
  f.plate(1.3, 0.055, 0.012, 0, 0.305, -0.482, 0x141a24); for (let i = 0; i < 9; i++) { const u = -0.58 + i * 0.145, up = (i + v) % 3 > 0; f.add(new THREE.CircleGeometry(0.018, 3), u - 0.03, 0.33, -0.474, up ? UP : DOWN, 'neon', up ? PI / 2 : -PI / 2); f.plate(0.05, 0.012, 0.002, u + 0.02, 0.326, -0.474, 0xffe2a0, 'neon'); }
  // les barres de lumière, leur socle, l'étiquette ; la marchandise flotte juste au-dessus
  BARS.forEach(([x, z, h, up], k) => { const col = up ? UP : DOWN; f.cup(0.085, 0.095, 0.022, 12, x, 0, z, WHITE); f.wall(0.088, 0.088, 0.006, 12, x, 0.022, z, col, 'neon'); f.cup(0.05, 0.05, h, 10, x, 0.022, z, col, 'neon'); for (let i = 1; i < h / 0.16; i++) f.wall(0.0525, 0.0525, 0.008, 10, x, i * 0.16, z, dk(col, 0.45)); f.plate(0.09, 0.04, 0.005, x, 0.045, z + 0.088, 0x141a24); f.plate(0.05, 0.012, 0.002, x, 0.059, z + 0.093, 0xffe2a0, 'neon');
    const y = h + 0.065, draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]); ware(g, k, x, y, z, v); if (k === 7) teapot(g, x, y, z, pick([0xe8785a, 0x5a8ad0, 0x8a6ad0], v)); }; if (k === 6) return; if (K.fan && k !== 7) K.fan(draw, f.w(x, y + 0.05, z), [0, 1, 0], 0.35, 0.28, k * 1.3, 0.022); else draw(p); });
  // la courbe des cours passe par le sommet de chaque barre et finit en flèche
  for (let i = 0; i < 7; i++) { const [a, az, ah] = BARS[i], [b, bz, bh] = BARS[i + 1]; f.tube([a, ah + 0.03, az + 0.075], [b, bh + 0.03, bz + 0.075], 0.006, 0xfff2c0, 'neon', 4); }
  // la théière a trop monté : un de chaque peuple au bout de la même corde
  { const [x, z, h] = BARS[7], A: V3 = [x - 0.04, h + 0.13, z + 0.09], B: V3 = [0.3, 0.17, 0.62], E: V3 = [-0.24, 0.1, 0.86], L = (t: number): V3 => [B[0] + (E[0] - B[0]) * t, B[1] + (E[1] - B[1]) * t, B[2] + (E[2] - B[2]) * t]; f.tube(A, B, 0.007, ROPE, false, 4); f.tube(B, E, 0.007, ROPE, false, 4); f.add(new THREE.TorusGeometry(0.106, 0.008, 3, 10).rotateX(PI / 2), x, h + 0.155, z, ROPE); const ry = Math.atan2(B[0] - E[0], B[2] - E[2]);
    ([['us', 2, 0.12], [people, 0, 0.45], [rival, 1, 0.8]] as [Side, number, number][]).forEach(([s, i, t], k) => { const q = L(t), m = new THREE.Matrix4().makeTranslation(q[0] - 0.02, 0.012, q[2] + 0.028).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeRotationX(-0.38)), y = 0.115; const draw = (r: Parts) => posed(r, m, (g) => islander(N, g, 5, s, i, 0, 0, 0, { step: 0.035, L: [-0.012, y, 0.07], R: [0.012, y + 0.01, 0.095] })), o: V3 = [q[0], 0.012, q[2]]; if (K.fan) K.fan(draw, o, [Math.cos(ry), 0, -Math.sin(ry)], 0.05, 0.9, k * 0.4); else draw(p); }); }
  // le parapluie : il pleut depuis ce matin, son prix s'envole, et son marchand avec
  { const [x, z, h] = BARS[6], piv = f.w(x, h + 0.5, z), sw = K.swing ? K.swing(piv, [1, 0, 0.6], 0.09, 0.4) : p, g = f.on(sw, K.swing ? piv : [0, 0, 0]), y = h + 0.06; for (let k = 0; k < 8; k++) g.add(new THREE.ConeGeometry(0.2, 0.09, 1, 1, true, (k * PI) / 4, PI / 4), x, y + 0.44, z, k % 2 ? WHITE : pick([0xd84a5a, 0x4a7ad0, 0xe8a83a], v)); g.cyl(0.005, 0.005, 0.25, 4, x, y + 0.23, z, INK); g.cone(0.006, 0.03, 4, x, y + 0.48, z, INK); islander(N, g, 5, people, 1, x - 0.02, z, 0.5, { y, step: 0.03, skirt: undefined, L: [-0.035, y + 0.06, 0.02], R: [0.012, y + 0.25, 0.0] }); }
  // le marchand de cailloux, qui attend ; un petit assis sur la barre qui monte ; celui qui vient d'acheter une chaussure
  islander(K, f, 5, 'us', 1, -0.86, 0.44, 0.4, { sit: true, y: 0.03, L: [-0.012, 0.12, 0.035], R: [0.012, 0.12, 0.035] }); for (let i = 0; i < 4; i++) f.ball(0.022 + (i % 2) * 0.008, -0.72 + (i % 2) * 0.05, 0.015, 0.42 + i * 0.03, dk(0x9a9a9e, 0.85 + i * 0.06));
  { const [x, z, h] = BARS[2]; f.tube([x + 0.13, 0, z + 0.22], [x + 0.03, h + 0.05, z + 0.08], 0.006, 0xc8ccd2, false, 3); f.tube([x + 0.19, 0, z + 0.2], [x + 0.09, h + 0.05, z + 0.06], 0.006, 0xc8ccd2, false, 3); for (let i = 1; i < 5; i++) f.box(0.06, 0.006, 0.006, x + 0.16 - i * 0.02, i * 0.062, z + 0.21 - i * 0.027, 0xc8ccd2, false, 0, 0.3); islander(K, f, 5, rival, 0, x + 0.115, z + 0.18, PI + 0.5, { y: 0.12, L: [-0.03, 0.33, 0.06], R: [0.03, 0.31, 0.06] }); }
  small(K, f, 5, rival, 1, -0.12, 0.34, -2.8, { L: [-0.05, 0.26, 0.02], R: [0.05, 0.26, 0.02] }); islander(K, f, 5, people, 2, 0.08, 0.36, 2.9, { R: [0.03, 0.24, 0.04], L: [-0.045, 0.12, 0.03] });
  // le poisson volant : on le rattrape au filet ; le chien a choisi son caillou
  { const g = islander(K, f, 5, people, 0, 0.0, 0.2, -2.6, { L: [-0.02, 0.2, 0.06], R: [0.01, 0.24, 0.07] }); g.tube([-0.05, 0.14, 0.05], [0.07, 0.46, 0.12], 0.007, C.wood, false, 4); g.add(new THREE.TorusGeometry(0.055, 0.006, 3, 10), 0.09, 0.51, 0.13, IRON); g.add(new THREE.ConeGeometry(0.055, 0.12, 8, 1, true).rotateX(-PI / 2), 0.09, 0.51, 0.07, WHITE); }
  { const g = f.sub(-0.52, 0.42, -1.8), d = 0xc89a5a; g.shell('b', 0.045, 0.045, 0.1, 0, 0.035, 0, d); for (const s of [-1, 1]) for (const t of [-1, 1]) g.shell('tb', 0.013, 0.036, 0.013, s * 0.015, 0, t * 0.038, dk(d, 0.8)); g.box(0.045, 0.042, 0.05, 0, 0.07, 0.065, d); g.box(0.024, 0.02, 0.026, 0, 0.072, 0.1, dk(d, 0.8)); g.ball(0.016, 0, 0.076, 0.12, 0x8a8a8e, false, 1, 1, 1, 0); for (const s of [-1, 1]) g.box(0.01, 0.03, 0.018, s * 0.026, 0.078, 0.06, dk(d, 0.6)); g.tube([0, 0.075, -0.05], [0, 0.12, -0.08], 0.007, d, false, 3); }
  // l'oie n'est pas à vendre, mais elle vaut quelque chose : elle, on l'a attachée
  { const x = 0.8, z = 0.4; goose(f, x, 0.2, z, 0.7); f.tube([x, 0.2, z], [x + 0.02, 0.03, z + 0.05], 0.003, INK, false, 3); f.cup(0.03, 0.034, 0.045, 8, x + 0.02, 0, z + 0.05, IRON); islander(K, f, 5, 'us', 0, x - 0.02, z + 0.22, PI, { L: [-0.03, 0.12, 0.06], R: [0.03, 0.12, 0.06] }); }
  twoFlags(p, K, people, 0, 0.93, 0.62, 1.84, c.metal); for (const [x, z] of [[-0.92, -0.2], [0.93, 0.36]]) lamp(p, people, 5, x, z, 0.36); tree(p, people, -0.88, -0.86, 0.42, 1);
}

// ---------- De loin ----------

function far(p: Parts, age: number, people: People, v: number) {
  const f = new Lean(p), c = pal(people, age), or = people === 'orient', AL = pal(people, 3).flag; for (const s of [-1, 1]) f.wall(0.008, 0.008, 0.62, 4, s * (age === 3 ? 0.89 : 0.92), 0, age === 3 ? 0.92 : 0.93, c.metal);
  const roof = (w: number, d: number, h: number, y: number, z: number) => { if (or) { f.shell('b', w, 0.05, d, 0, y, z, c.trim); return; } f.add(new THREE.CylinderGeometry(0.3 * Math.SQRT2, Math.SQRT1_2, h, 4, 1, true).rotateY(PI / 4).scale(w, 1, d), 0, y + h / 2, z, c.roof); f.shell('b', w * 0.6, 0.02, d * 0.6, 0, y + h - 0.01, z, dk(c.roof, 0.9)); };
  if (age === 3) {
    const { w: W, d: D, z: Z, h: HH } = HALL, metal = pick([BRASS, 0xc8743a, 0xc8ccd2], v); f.shell('b', W, HH, D - 0.06, 0, 0, Z - 0.03, or ? dk(c.wall, 0.8) : dk(c.wall, 0.7)); for (let i = 0; i < 6; i++) f.shell('tb', 0.05, HH, 0.05, -0.81 + i * 0.324, 0, Z + D / 2 - 0.03, or ? c.trim : c.accent); if (or) f.plate(W, 0.17, 0.02, 0, HH - 0.14, Z + D / 2, c.wall); roof(W + 0.08, D + 0.1, 0.24, HH, Z); if (or) for (let i = 0; i < 3; i++) f.add(new THREE.SphereGeometry(0.17, 8, 3, 0, PI * 2, 0, PI / 2), (i - 1) * 0.55, HH + 0.06, Z, i === 1 ? 0x2f9e9a : 0xf3eee3);
    for (const s of [-1, 0, 1]) f.shell('b', 0.3, 0.1, 0.12, s * 0.56, 0, Z + D / 2 + 0.09, C.wood); const z = 0.14; f.cup(0.2, 0.22, 0.1, 10, 0, 0, z, WHITE); f.wall(0.03, 0.045, 1.25, 6, 0, 0.1, z, metal); f.ball(0.05, 0, 1.37, z, metal); f.add(new THREE.CircleGeometry(0.2, 10, 0, PI), 0, 0.66, z + 0.06, 0xfff6dc, true);
    for (const s of [-1, 1]) { const e: V3 = [s * 0.6, 1.3 - s * 0.072, z], y = e[1] - 0.86; f.tube([0, 1.3, z], e, 0.02, metal, false, 4); for (const k of [-1, 1]) f.tube(e, [e[0] + k * 0.25, y + 0.05, z], 0.007, dk(metal, 0.72), false, 3); f.cyl(0.275, 0.2, 0.05, 10, e[0], y, z, metal); for (const [dx, dz, i] of [[-0.09, 0.07, 0], [0.09, -0.04, 1]]) { f.shell('b', 0.07, 0.15, 0.05, e[0] + dx, y + 0.05, z + dz, s < 0 ? TEAM_A : i ? AL : dk(AL, 0.85)); f.shell('b', 0.036, 0.045, 0.036, e[0] + dx, y + 0.2, z + dz, 0xc89870); } f.shell('b', 0.16, 0.08, 0.1, e[0], y + 0.05, z - 0.13, 0x8a5a3a); } f.shell('b', 0.14, 0.3, 0.12, 0.16, 0, 0.36, 0xa8764a);
  } else if (age === 4) {
    f.shell('b', 1.66, 0.38, 0.4, -0.02, 0, -0.72, c.wall); roof(1.7, 0.5, 0.1, 0.38, -0.72); f.shell('', 1.27, 0.75, 0.04, -0.3, 0.415, -0.29, c.trim); f.plate(1.22, 0.7, 0.006, -0.3, 0.44, -0.267, 0x141a24); const L = [[-0.88, 0.56], [-0.7, 0.7], [-0.56, 0.6], [-0.36, 0.86], [-0.2, 0.74], [0.02, 0.98], [0.14, 0.88], [0.31, 0.99]]; for (let i = 0; i < 7; i++) f.tube([L[i][0], L[i][1], -0.255], [L[i + 1][0], L[i + 1][1], -0.255], 0.016, L[i + 1][1] > L[i][1] ? UP : DOWN, 'neon', 3);
    coaster(p, f, 18, false); const { o } = railAt(0.255); f.shell('', 0.14, 0.12, 0.3, o.x, o.y + 0.03, o.z, pick([0xf2c84b, 0x4a9ad0, 0xf08a3a], v), false, 0, 0.8); f.add(new THREE.SphereGeometry(0.2, 7, 3, 0, PI * 2, 0, PI / 2), -0.66, 0, 0.54, 0xf08a2a);
  } else {
    f.shell('b', 1.6, 0.36, 0.42, 0, 0, -0.7, c.wall); roof(1.66, 0.5, 0.16, 0.36, -0.7); if (or) f.add(new THREE.SphereGeometry(0.21, 8, 3, 0, PI * 2, 0, PI / 2), 0, 0.42, -0.7, 0xa8d0da, true); f.plate(1.4, 0.12, 0.01, 0, 0.1, -0.486, c.glass, true);
    BARS.forEach(([x, z, h, up], k) => { f.cup(0.055, 0.055, h + 0.02, 6, x, 0, z, up ? UP : DOWN, 'neon' as Glow); if (k !== 6 && k) f.ball(k === 7 ? 0.11 : 0.075, x, h + 0.13, z, [0, 0xf2cc3a, 0xc0392e, 0x4a9ad0, 0xfafaf6, 0xb0703a, 0, pick([0xe8785a, 0x5a8ad0, 0x8a6ad0], v)][k]); }); f.tube([0.74, 1.43, -0.07], [0.3, 0.17, 0.62], 0.009, ROPE, false, 3); f.tube([0.3, 0.17, 0.62], [-0.24, 0.1, 0.86], 0.009, ROPE, false, 3);
  }
}

export function exchangeHallModel(p: Parts, age: number, people: People, K: ConcessionKit, v: number) {
  const f = new Lean(p), a = Math.min(5, Math.max(3, age)), k = v % 3;
  if (K.far) far(K.far(), a, people, k);
  if (a === 3) age3(p, f, K, people, k); else if (a === 4) age4(p, f, K, people, k); else age5(p, f, K, people, k);
}
