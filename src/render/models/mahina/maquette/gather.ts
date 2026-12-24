import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts, Glow } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H, neonWord } from '../../../maquette';
import { folk } from '../../../barber';
import { limb } from '../../../fire';
import { sector } from '../../../senate';
import { discWater } from '../../../buildingWater';
import { P0, P1, P4, P5, cloth, dark } from '../kit';
import { cocotier, facet, fern, gourd, hen, hullRoof, soil, solarSail, soup, starRing, up } from '../pieces';
import { kid, lamp4, lamp5, nut, rope, still } from './frontForge';

/**
 * La place du village des Mahina (3 × 3) façon maquette (lot 12d, 24 déc. 2026), âges 4 et 5, de -1,5 à 1,5.
 * - Âge 4, la plus grande natte du monde : les tisseuses, sous le pavillon aux côtes de bois lamellé, ne se sont pas arrêtées. La
 *   natte a recouvert la place, la statue, le banc et ceux qui y étaient assis, la voiture (phares allumés dessous) ; une bosse
 *   s'y promène, on la poursuit au balai. On a laissé ses savates au bord, et l'homme des records n'a plus assez de mètre.
 * - Âge 5, l'anémone qui donne la parole : une anémone de mer géante tend ses micros, et tout le monde parle en même temps. Un
 *   grand sablier compte : qui parle trop longtemps est avalé (il n'en dépasse que les jambes, et il parle encore). Les gradins
 *   du fond se bouchent les oreilles.
 * Restent libres : l'anneau de 0,86 à 1,06 où l'on danse les jours de fête (`festivities.ts`), les places des trophées
 * (`MAHINA_SLOTS`, `SLOTS` de trophies.ts : rien de plus haut que 0,3) et du bâton du fondateur (`STAFF_SLOTS`)
 */
const PI = Math.PI;
/** Point de l'angle `a` (0 vers +z, compté vers +x) au rayon `r` */
const at = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r];

// ---------- Âge 4 : la plus grande natte du monde ----------

/** L'étendue de la natte, et sa hauteur en (x, z) : posée à plat, elle monte sur la statue du milieu et se relève à un coin */
const MX = 1.2, Z0 = -0.72, Z1 = 1.1;
function matY(x: number, z: number) {
  const r = Math.hypot(x, z), c = Math.max(0, 1 - Math.hypot(x + MX, z - Z1) / 0.42);
  return 0.012 + (r < 0.3 ? 0.075 * Math.pow(1 - r / 0.3, 1.5) : 0) + 0.15 * c * c + 0.004 * Math.sin(x * 9 + z * 4) * Math.sin(z * 7);
}
/** Quelqu'un (ou quelque chose) sous la natte : une cloche d'étoffe, la bosse de la tête, un bras levé ou non. 40 à 60 triangles */
function under(f: Lean, x: number, z: number, h: number, r: number, c: number, o: { y?: number; arm?: number; frieze?: number } = {}) {
  const y = o.y ?? 0.012, g = f.sub(x, z), d = dark(c, 0.9);
  const n = Math.max(0.03, h * 0.088); g.wall(r * 0.5, r, h * 0.7, 8, 0, y, 0, c); g.wall(n * 0.8, r * 0.5, h * 0.08, 8, 0, y + h * 0.7, 0, d); g.add(new THREE.IcosahedronGeometry(n, h > 0.4 ? 1 : 0), 0, y + h * 0.78 + n * 0.8, 0, c);
  if (o.arm !== undefined) { const a = o.arm, l = 0.06 + h * 0.2; limb(g, [Math.sin(a) * 0.02, y + h * 0.68, Math.cos(a) * 0.02], [Math.sin(a) * l, y + h * 1.0, Math.cos(a) * l], h * 0.07 + 0.012, 0.017, d, 5); g.add(new THREE.OctahedronGeometry(0.02), Math.sin(a) * l, y + h * 1.0, Math.cos(a) * l, c); }
  if (o.frieze !== undefined) for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2, b = a + 0.5, q = (u: number, t: number): V3 => { const rr = r * (1 - 0.5 * t) + 0.003; return [Math.sin(u) * rr, y + h * 0.7 * t, Math.cos(u) * rr]; }; facet(g, [q(a, 0.12), q(b, 0.12), q((a + b) / 2, 0.42)], o.frieze); }
}
/** Rouleau de lanières de pandanus, couché le long de x local */
function coil(f: Lean, x: number, y: number, z: number, r: number, w: number, c: number, ry = 0) { const g = up(f.sub(x, z, ry), y); g.add(new THREE.CylinderGeometry(r, r, w, 9, 1, true).rotateZ(PI / 2), 0, r, 0, c); for (const s of [-1, 1]) { g.add(new THREE.CircleGeometry(r, 9).rotateY((s * PI) / 2), (s * w) / 2, r, 0, dark(c, 0.82)); g.add(new THREE.RingGeometry(r * 0.35, r * 0.6, 9).rotateY((s * PI) / 2), s * (w / 2 + 0.001), r, 0, dark(c, 0.6)); } }
/** Paire de savates laissées au bord de la natte. 8 triangles */
function flips(f: Lean, x: number, z: number, ry: number, c: number) { const g = f.sub(x, z, ry); for (const s of [-1, 1]) { g.plate(0.014, 0.005, 0.034, s * 0.0095, 0.002, 0, c); g.plate(0.014, 0.004, 0.006, s * 0.0095, 0.007, 0.006, dark(c, 0.55)); } }

/** Le grand peigne du pavillon : onze côtes de lamellé dressées derrière la scène, plus hautes au milieu, leurs lattes. 330 triangles, 22 de loin */
function palisade(f: Lean, c: number, far = false) {
  const n = 11, at2 = (k: number, t: number): V3 => { const u = (k / (n - 1)) * 2 - 1, h = 0.62 + 0.36 * Math.cos(u * 1.5); return [u * (0.8 + 0.08 * t), h * t, -1.41 - 0.07 * Math.sin(t * PI * 0.9) + 0.16 * t * t]; };
  for (let k = 0; k < n; k++) { if (far) { const a = at2(k, 0), b = at2(k, 1); facet(f, [[a[0] - 0.02, 0, a[2]], [a[0] + 0.02, 0, a[2]], [b[0], b[1], b[2]]], c, true); continue; } for (let i = 0; i < 3; i++) f.tube(at2(k, i / 3), at2(k, (i + 1) / 3), 0.014 - i * 0.003, k % 2 ? c : dark(c, 0.88), false, 4); }
  if (!far) for (const t of [0.4, 0.58, 0.76]) for (let k = 0; k + 1 < n; k += 2) f.tube(at2(k, t), at2(k + 2, t), 0.006, dark(c, 0.8), false, 3);
}
function greatMat(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), CR = [0xeadcb8, 0xe8dcc4, 0xe6d6b0][v], INK = [P0.tapaBrown, P1.nightBlue, 0x8a4a2a][v], INK2 = [P0.tapaBlack, 0x7a3f22, 0x2a2624][v], PAND = 0xd0b87a;
  // le parvis de béton clair sous la natte : ses bords, en dalles, et les allées qui y mènent
  for (let k = 0; k < 9; k++) { const u = -1.2 + k * 0.3; for (const [x, z] of [[u, 1.3], [u, -0.86]]) f.shell('b', 0.29, 0.007, z > 0 ? 0.3 : 0.24, x, 0, z, k % 2 ? P4.concrete : dark(P4.concrete, 0.95)); } for (let k = 0; k < 6; k++) for (const s of [-1, 1]) f.shell('b', 0.24, 0.007, 0.29, s * 1.33, 0, -0.59 + k * 0.3, k % 2 ? P4.concrete : dark(P4.concrete, 0.95));
  // la natte : un tressage de deux crèmes très proches, sa grande étoile au milieu, une seule frise tout autour, ses franges
  { const nx = 16, nz = 12, T: number[][] = [[], []], q = (i: number, j: number): V3 => { const x = -MX + (2 * MX * i) / nx, z = Z0 + ((Z1 - Z0) * j) / nz; return [x, matY(x, z), z]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = q(i, j), b = q(i, j + 1), c = q(i + 1, j + 1), d = q(i + 1, j); T[(i + j) % 2].push(...a, ...b, ...c, ...a, ...c, ...d); }
    soup(f, T[0], 0, 0, 0, CR); soup(f, T[1], 0, 0, 0, dark(CR, 0.95));
    const on = (x: number, z: number, d = 0.003): V3 => [x, matY(x, z) + d, z], A: number[] = [], B: number[] = [], edge = (n: number, P: (t: number, w: number) => [number, number]) => { for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, m = (t0 + t1) / 2; A.push(...on(...P(t0, 0.03)), ...on(...P(t1, 0.03)), ...on(...P(m, 0.13))); B.push(...on(...P(t0, 0.155)), ...on(...P(t1, 0.155)), ...on(...P(t0, 0.175))); B.push(...on(...P(t1, 0.155)), ...on(...P(t1, 0.175)), ...on(...P(t0, 0.175))); } };
    edge(18, (t, w) => [-MX + 2 * MX * t, Z1 - w]); edge(18, (t, w) => [MX - 2 * MX * t, Z0 + w]); edge(14, (t, w) => [MX - w, Z1 - (Z1 - Z0) * t]); edge(14, (t, w) => [-MX + w, Z0 + (Z1 - Z0) * t]);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2, h = PI / 16, big = k % 2 === 0, r1 = big ? 0.64 : 0.5, P0a = at(a + h, 0.34), P1a = at(a - h, 0.34), P2a = at(a, r1); (big ? A : B).push(...on(...P0a), ...on(...P1a), ...on(...P2a)); }
    soup(f, A, 0, 0, 0, INK); soup(f, B, 0, 0, 0, INK2); f.add(sector(0.7, 0.725, 0, 0, 0, PI * 2, 28, 't'), 0, 0.02, 0, INK);
    const F: number[] = []; for (let k = 0; k < 34; k++) { const x = -MX + 0.05 + k * 0.0695, y = matY(x, Z1); F.push(x - 0.008, y, Z1, x, 0.008, Z1 + 0.035, x + 0.008, y, Z1); } soup(f, F, 0, 0, 0, dark(CR, 0.86)); }
  // sous la natte : la statue du fondateur au milieu, trois personnes sur leur banc, celui qui a fait un trou pour sa tête
  under(f, 0, 0, 0.5, 0.15, CR, { y: 0.07, arm: 0.7, frieze: INK });
  { const g = f.sub(0.44, -0.4, -0.83); [[-0.1, 0.23, 2.4], [0, 0.21], [0.1, 0.235, -1.6]].forEach(([x, h, a], i) => under(g, x, 0, h, 0.085, i === 1 ? dark(CR, 0.95) : CR, { arm: a, frieze: i === 1 ? INK2 : undefined })); g.shell('bf', 0.4, 0.075, 0.06, 0, 0.01, 0.01, dark(CR, 0.92)); }
  { const g = f.sub(-0.3, 0.42, 0.5); g.wall(0.028, 0.075, 0.075, 8, 0, 0.012, 0, CR); g.add(new THREE.RingGeometry(0.018, 0.03, 8).rotateX(-PI / 2), 0, 0.088, 0, dark(CR, 0.7)); g.shell('tb', 0.032, 0.034, 0.032, 0, 0.088, 0, 0xa8744e); g.shell('b', 0.035, 0.013, 0.035, 0, 0.12, 0, 0x241e1a); g.tube([0.05, 0.03, 0.02], [0.09, 0.13, 0.03], 0.008, 0xa8744e, false, 4); }
  // la voiture, ses phares qui luisent à travers la natte, le rétroviseur ; son conducteur la cherche
  { const g = f.sub(0.98, 0.9, 0.62), S: [number, number, number][] = [[-0.24, 0.05, 0.02], [-0.2, 0.095, 0.1], [-0.13, 0.1, 0.12], [-0.07, 0.085, 0.2], [0.07, 0.085, 0.2], [0.13, 0.1, 0.125], [0.21, 0.095, 0.105], [0.25, 0.05, 0.02]], A: number[] = [], B: number[] = [];
    for (let i = 0; i + 1 < S.length; i++) { const [z0, w0, h0] = S[i], [z1, w1, h1] = S[i + 1], a: V3 = [-w0, h0, z0], b: V3 = [w0, h0, z0], c: V3 = [-w1, h1, z1], d: V3 = [w1, h1, z1], e = 0.045; A.push(...a, ...c, ...b, ...b, ...c, ...d); for (const s of [-1, 1]) { const p0: V3 = [s * w0, h0, z0], p1: V3 = [s * w1, h1, z1], g0: V3 = [s * (w0 + e), 0.012, z0], g1: V3 = [s * (w1 + e), 0.012, z1]; if (s > 0) B.push(...p0, ...p1, ...g0, ...p1, ...g1, ...g0); else B.push(...p0, ...g0, ...p1, ...p1, ...g0, ...g1); } }
    soup(g, A, 0, 0, 0, CR); soup(g, B, 0, 0, 0, dark(CR, 0.93)); for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.024, 7).rotateX(-0.35), s * 0.062, 0.085, 0.232, 0xffe2a0, true); for (let k = 0; k < 5; k++) facet(g, [[0.1012, 0.2 - 0.1, -0.17 + k * 0.075], [0.1262, 0.05, -0.2 + k * 0.075], [0.1262, 0.05, -0.14 + k * 0.075]].map(([a, b, c]): V3 => [a + 0.012, b, c]).reverse() as V3[], k % 2 ? INK : INK2, true); }
  folk(K, f, 1.33, 0.62, -2.6, cloth(4, 3), { L: [-0.045, 0.2, 0.0], R: [0.045, 0.2, 0.0], hat: 'brim' }); f.box(0.014, 0.004, 0.03, 1.36, 0.115, 0.6, P4.steel);
  // la bosse qui se promène dessous, et celle qui la suit au balai ; l'homme à l'aspirateur, et son fil
  { const pv = f.w(0, 0, 0), F = f.on(K.turn(pv, [0, 1, 0], 0.32), pv), g = F.sub(0, 0.46); g.add(new THREE.SphereGeometry(0.075, 7, 3, 0, PI * 2, 0, PI / 2).scale(1.3, 0.95, 1), 0, 0.008, 0, CR); for (const s of [-1, 1]) g.cone(0.016, 0.034, 4, 0.04, 0.066, s * 0.026, dark(CR, 0.93)); g.tube([-0.07, 0.04, 0], [-0.12, 0.09, 0], 0.012, dark(CR, 0.93), false, 4); const h = F.sub(-0.2, 0.41, 0); folk({ ...K, fan: undefined }, h, 0, 0, PI / 2 - 0.4, cloth(4, 1), { y: 0.014, step: 0.03, L: [-0.02, 0.17, 0.06], R: [0.03, 0.2, 0.03], long: true }); h.tube([-0.03, 0.24, -0.02], [0.13, 0.06, 0.04], 0.0045, P0.bamboo, false, 4); h.box(0.03, 0.02, 0.06, 0.14, 0.05, 0.045, 0xb8583a); }
  { const g = folk(K, f, 0.62, 0.3, 0.7, 0xf0ece2, { y: 0.014, hat: 'cap', hatColor: 0x3a5a8a, L: [-0.03, 0.13, 0.05], R: [0.035, 0.12, 0.06], work: { s: 1, amp: 0.25, freq: 0.9 } }); g.tube([0.03, 0.125, 0.06], [0.05, 0.025, 0.16], 0.006, P4.steel, false, 4); g.box(0.07, 0.014, 0.025, 0.05, 0.012, 0.165, 0x3a3a40); g.box(0.05, 0.05, 0.07, -0.1, 0.014, -0.03, 0xd8503a); rope(g, [-0.08, 0.05, 0.0], [0.03, 0.12, 0.05], 0.03, 0.006, 0x3a3a40); }
  // au coin levé : deux qui regardent dessous, à la lampe
  for (const [x, z, r, c] of [[-1.36, 1.02, 1.1, 2], [-1.1, 1.29, 2.5, 5]]) kid(K, f, x, z, r, cloth(4, c), { L: [-0.05, 0.16, 0.06], R: [0.05, 0.17, 0.06] }); f.box(0.02, 0.02, 0.05, -1.2, 0.05, 1.12, 0xf2c84b); f.add(new THREE.CircleGeometry(0.012, 6).rotateY(PI + 0.6), -1.2, 0.06, 1.09, 0xffe2a0, true);
  // les savates au bord, celui qui ne retrouve pas les siennes ; l'homme des records, son mètre déroulé, son carnet
  for (let k = 0; k < 24; k++) flips(f, -0.62 + (k % 12) * 0.112 + H(k, 31) * 0.03, 1.215 + Math.floor(k / 12) * 0.065 + H(k, 32) * 0.02, (H(k, 33) - 0.5) * 1.1, [0xd8503a, 0x3a6a9a, 0xe8b84a, 0x4a4a52, 0xe8e0d0, 0x5a8a4a][k % 6]);
  { const g = folk(K, f, 0.22, 1.4, PI, cloth(4, 0), { L: [-0.05, 0.13, 0.05], R: [0.03, 0.2, 0.01] }); flips(up(g, 0.13), -0.05, 0.065, 0, 0xe8b84a); }
  f.box(1.66, 0.004, 0.022, -0.02, 0.02, 1.145, 0xf2c23a); for (let k = 0; k < 14; k++) f.plate(0.004, 0.002, 0.014, -0.8 + k * 0.12, 0.0245, 1.145, 0x2a2624); { const g = folk(K, f, -0.9, 1.24, 1.9, 0x2e3a52, { hat: 'cap', hatColor: 0x2e3a52, L: [-0.04, 0.12, 0.06], R: [0.03, 0.14, 0.06] }); g.box(0.05, 0.07, 0.006, -0.02, 0.1, 0.068, 0xf4f0e6, false, 0, 0); g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 8).rotateX(PI / 2), 0.035, 0.135, 0.075, 0xf2c23a); }

  // le pavillon : sa scène de bois, sa coque de bois lamellé, les côtes dressées derrière (gardées de l'ancien parc)
  const zb = -1.1; f.shell('b', 1.5, 0.06, 0.52, 0, 0, zb, P4.concreteD); f.shell('b', 1.44, 0.012, 0.46, 0, 0.06, zb, P4.glulam); for (let k = 0; k < 7; k++) f.plate(1.44, 0.002, 0.005, 0, 0.0725, zb - 0.2 + k * 0.066, P4.glulamD);
  palisade(f, [P4.glulam, 0xb88a5a, 0xd0a878][v]);
  for (const [x, z] of [[-0.62, -0.9], [0.62, -0.9], [-0.62, -1.3], [0.62, -1.3]]) f.tube([x, 0.07, z], [x * 0.92, 0.46, z * 0.98], 0.014, P4.glulamD, false, 5); hullRoof(f, 0, 0.45, -1.1, 0.86, 0.33, 0.17, { c: P4.concrete, edge: P4.glulam });
  f.box(0.62, 0.012, 0.03, 0, 0.455, -0.76, P4.glulamD); f.box(0.6, 0.1, 0.008, 0, 0.465, -0.768, P4.glulamD); neonWord(f, 'RECORD', 0, 0.475, -0.755, 1.15, 0xffd890, 0xff9a6a);
  // la natte descend de la scène ; les tisseuses au travail tout le long, leurs lanières, leurs bobines ; le maire et ses ciseaux
  { const w = 0.56, P: [number, number][] = [[0.076, -1.02], [0.076, -0.85], [0.07, -0.83], [0.02, -0.74], [0.018, -0.66]]; for (let i = 0; i + 1 < P.length; i++) facet(f, [[-w, P[i][0], P[i][1]], [-w, P[i + 1][0], P[i + 1][1]], [w, P[i + 1][0], P[i + 1][1]], [w, P[i][0], P[i][1]]], i % 2 ? CR : dark(CR, 0.95)); const S: number[] = []; for (let k = 0; k < 22; k++) { const x = -w + 0.02 + k * 0.0515, l = 0.05 + H(k, 41) * 0.07; S.push(x - 0.009, 0.08, -1.02, x + 0.009, 0.08, -1.02, x + (H(k, 42) - 0.5) * 0.04, 0.084, -1.02 - l); } soup(f, S, 0, 0, 0, PAND); }
  for (let k = 0; k < 6; k++) { const x = -0.48 + k * 0.192; folk(K, f, x, -1.12, 0, cloth(4, k + v), { sit: true, y: 0.1, long: k % 2 === 0, L: [-0.03, 0.15, 0.07], R: [0.03, 0.15, 0.07], hair: k === 2 ? 0xd8d2c8 : undefined, work: k % 3 === 1 ? { s: 1, amp: 0.3, freq: 1.3, phase: k } : undefined }); }
  { const g = folk(still(K), f, -0.72, -0.72, 1.2, 0xf4f0e6, { L: [-0.02, 0.12, 0.09], R: [0.03, 0.13, 0.09] }); facet(g, [[-0.03, 0.175, 0.0195], [0.02, 0.175, 0.0195], [0.03, 0.085, 0.0195], [0.015, 0.085, 0.0195]], 0x3a5a8a); for (const s of [-1, 1]) { g.add(new THREE.TorusGeometry(0.022, 0.006, 3, 7), s * 0.024, 0.118, 0.1, 0xd8503a); g.tube([s * 0.012, 0.13, 0.11], [-s * 0.03, 0.16, 0.28], 0.007, P4.steel, false, 3); } }
  // à droite, le camion des îles qui apporte encore du pandanus ; à gauche, les lanières qui sèchent, les rouleaux
  { const g = f.sub(1.16, -1.06, 0.3), c = [0x3e6a8a, 0xb8583a, 0x4f7a5a][v]; for (const [x, z] of [[-0.075, 0.13], [0.075, 0.13], [-0.075, -0.13], [0.075, -0.13]]) g.add(new THREE.CylinderGeometry(0.034, 0.034, 0.026, 8).rotateZ(PI / 2), x, 0.034, z, 0x26262a); g.box(0.17, 0.02, 0.44, 0, 0.045, -0.02, 0x3a3a40); g.box(0.16, 0.11, 0.13, 0, 0.065, 0.14, c); g.shell('b', 0.14, 0.05, 0.11, 0, 0.175, 0.135, c); g.plate(0.12, 0.04, 0.003, 0, 0.178, 0.191, P4.glass); for (const s of [-1, 1]) { g.box(0.003, 0.038, 0.08, s * 0.071, 0.18, 0.135, P4.glass); g.plate(0.026, 0.018, 0.003, s * 0.055, 0.1, 0.206, 0xffe2a0, true); g.box(0.006, 0.05, 0.26, s * 0.08, 0.065, -0.1, dark(c, 0.8)); } g.box(0.16, 0.05, 0.006, 0, 0.065, -0.235, dark(c, 0.8)); for (const [x, y, z] of [[0, 0.068, 0.0], [0, 0.068, -0.09], [0, 0.068, -0.18], [0, 0.135, -0.05], [0, 0.135, -0.14]]) coil(g, x, y, z, 0.043, 0.14, y > 0.1 ? PAND : dark(PAND, 0.93)); }
  { const g = folk(K, f, 0.86, -0.82, -1.2, cloth(4, 2), { step: 0.03, L: [-0.05, 0.19, 0.02], R: [0.05, 0.19, 0.02], hat: 'brim' }); coil(up(g, 0.2), 0, 0, 0, 0.036, 0.13, PAND); }
  { const g = f.sub(-1.17, -1.12, 0.35); for (const s of [-1, 1]) for (const z of [-0.12, 0.12]) g.tube([s * 0.17, 0, z], [s * 0.17, 0.26, 0], 0.008, P0.bamboo, false, 4); g.tube([-0.2, 0.26, 0], [0.2, 0.26, 0], 0.008, P0.bamboo, false, 4); for (let k = 0; k < 9; k++) facet(g, [[-0.16 + k * 0.038, 0.262, 0.01], [-0.132 + k * 0.038, 0.262, 0.01], [-0.136 + k * 0.038, 0.06 + H(k, 51) * 0.04, 0.03], [-0.156 + k * 0.038, 0.05, 0.03]].reverse() as V3[], [PAND, 0x9ab05a, dark(PAND, 0.88)][k % 3], true); coil(g, -0.05, 0, 0.2, 0.05, 0.1, PAND, 0.3); coil(g, 0.09, 0, 0.19, 0.04, 0.09, 0x9ab05a, -0.2); }
  { const [a, b] = [-1.28, -0.7]; for (const [x, z, c] of [[a, b, INK], [a + 0.1, b + 0.05, 0xb8583a]] as [number, number, number][]) { f.cup(0.04, 0.03, 0.05, 7, x, 0, z, 0x5a4a40); f.add(new THREE.CircleGeometry(0.036, 7).rotateX(-PI / 2), x, 0.045, z, c); } folk(K, f, a + 0.03, b - 0.12, 0.2, cloth(4, 4), { R: [0.04, 0.1, 0.08], long: true, apron: 0xe8dcc0 }); }

  // les promeneurs du bord, l'enfant qui glisse sur la natte, la poule et ses petits qui l'ont adoptée
  kid(K, f, -0.62, 0.72, 0.9, cloth(4, 0), { y: 0.016, step: 0.045, L: [-0.09, 0.14, 0.02], R: [0.09, 0.15, 0.0] }); kid(K, f, -0.5, -0.16, -0.6, cloth(4, 5), { sit: true, y: 0.03 }); kid(K, f, -0.62, -0.06, 2.0, cloth(4, 1), { sit: true, y: 0.03 }); { const g = up(f, 0.012); hen(g, 0.42, 0.72, 0.6, 0xb8683a); for (const [x, z] of [[0.35, 0.74], [0.33, 0.68]]) g.add(new THREE.OctahedronGeometry(0.009), x, 0.01, z, 0xf2d060); }
  folk(K, f, 1.36, 0.1, -PI / 2, cloth(4, 2), { L: [-0.03, 0.13, 0.05] }); folk(K, f, 1.37, -0.02, -1.3, cloth(4, 4), { long: true, R: [0.05, 0.2, 0.05] }); folk(K, f, -1.37, 0.12, 1.4, cloth(4, 1), { L: [-0.05, 0.2, 0.0], R: [0.05, 0.2, 0.0] });
  // les lampes de bois, les bacs, les cocotiers des coins, les fougères
  for (const [x, z, r] of [[-1.36, 0.36, PI / 2], [1.38, 0.44, -PI / 2], [-0.86, -0.78, 0.4], [0.82, 1.4, PI], [-0.62, 1.42, PI]]) lamp4(f, x, z, r, 0.4);
  for (const [x, z, h, s, r] of [[-1.36, -1.36, 0.86, 1, 2.2], [1.4, 0.2, 0.72, 2, 0.3], [-1.36, -0.32, 0.7, 3, 3.0], [0.98, -1.38, 0.9, 4, 1.9]]) cocotier(f, x, z, h, 1700 + s, { lean: 0.07, ry: r }); for (const [x, z, s] of [[-1.4, 0.62, 0.07], [1.4, 1.38, 0.08], [1.4, -0.42, 0.07], [-0.86, -1.36, 0.09], [0.72, -1.4, 0.08], [-1.38, -0.94, 0.07]]) fern(f, x, z, s, Math.round(x * 40 + z * 90));

  if (!K.far) return;
  const q = new Lean(K.far()); q.shell('b', 2.86, 0.008, 2.3, 0, 0, 0.3, P4.concrete); q.shell('b', 2 * MX, 0.014, Z1 - Z0, 0, 0, (Z0 + Z1) / 2, CR); for (const s of [-1, 1]) { q.plate(0.09, 0.003, Z1 - Z0 - 0.06, s * (MX - 0.08), 0.0145, (Z0 + Z1) / 2, INK); q.plate(2 * MX - 0.06, 0.003, 0.09, 0, 0.0145, (Z0 + Z1) / 2 + s * ((Z1 - Z0) / 2 - 0.08), INK); }
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2, A = at(a + 0.22, 0.3), B = at(a - 0.22, 0.3), T = at(a, 0.64); facet(q, [[A[0], 0.018, A[1]], [B[0], 0.018, B[1]], [T[0], 0.018, T[1]]], INK); } q.wall(0.02, 0.19, 0.56, 6, 0, 0.01, 0, CR); for (const x of [-0.07, 0.07]) q.wall(0.02, 0.08, 0.22, 5, 0.44 + x * 0.7, 0.01, -0.4 + x * 0.7, CR); { const g = q.sub(0.98, 0.9, 0.62); g.shell('b', 0.24, 0.11, 0.46, 0, 0.01, 0, CR); g.shell('b', 0.17, 0.09, 0.17, 0, 0.12, 0, CR); for (const s of [-1, 1]) g.plate(0.045, 0.045, 0.003, s * 0.062, 0.06, 0.231, 0xffe2a0, true); }
  q.shell('b', 1.5, 0.072, 0.52, 0, 0, zb, P4.glulam); palisade(q, P4.glulam, true); hullRoof(q, 0, 0.45, -1.1, 0.86, 0.33, 0.17, { far: true }); for (const x of [-0.6, 0.6]) q.shell('tb', 0.03, 0.4, 0.03, x, 0.07, -0.92, P4.glulamD); q.box(0.6, 0.09, 0.02, 0, 0.475, -0.76, 0xffd890, 'neon'); for (let k = 0; k < 5; k++) q.shell('b', 0.06, 0.13, 0.05, -0.44 + k * 0.22, 0.07, -1.1, cloth(4, k + v));
  { const g = q.sub(1.16, -1.06, 0.3); g.shell('b', 0.17, 0.12, 0.44, 0, 0.03, -0.02, [0x3e6a8a, 0xb8583a, 0x4f7a5a][v]); g.shell('b', 0.14, 0.07, 0.2, 0, 0.15, -0.1, PAND); g.shell('b', 0.14, 0.05, 0.11, 0, 0.15, 0.13, P4.glass); } for (const [x, z, c] of [[-0.9, 1.24, 0], [1.33, 0.62, 3], [0.62, 0.3, 1], [-0.72, -0.72, 2], [0.86, -0.82, 4]]) q.shell('b', 0.055, 0.17, 0.045, x, 0, z, cloth(4, c)); q.shell('b', 0.36, 0.2, 0.04, -1.17, 0.05, -1.12, PAND);
  for (const [x, z, h, s, r] of [[-1.26, -1.26, 0.86, 1, 2.2], [1.26, 0.2, 0.72, 2, 0.3], [-1.26, -0.32, 0.7, 3, 3.0], [0.98, -1.26, 0.9, 4, 1.9]]) cocotier(q, x, z, h, 1700 + s, { far: true, lean: 0.03, ry: r, crown: 0.17 });
}

// ---------- Âge 5 : l'anémone qui donne la parole ----------

/** Un long tentacule : une ligne de points, du corps au bout, qui s'amincit ; ses perles de lumière de chaque côté. 12 triangles par tronçon, 8 par perle */
function arm(f: Lean, P: V3[], r0: number, r1: number, c: number, spots: number, far = false) {
  const n = P.length - 1; for (let i = 0; i < n; i++) limb(f, P[i], P[i + 1], r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n, i % 2 ? c : dark(c, 0.95), far ? 3 : 6);
  if (!far) for (let i = 1; i < n; i++) { const r = (r0 + ((r1 - r0) * i) / n), a = P[i - 1], b = P[i + 1], h = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, s = [-(b[2] - a[2]) / h, (b[0] - a[0]) / h]; for (const t of [-1, 1]) f.add(new THREE.OctahedronGeometry(r * 0.34), P[i][0] + s[0] * r * 0.95 * t, P[i][1] - r * 0.12, P[i][2] + s[1] * r * 0.95 * t, spots, 'neon'); }
}
/** Micro : la tige et la boule. 14 triangles */
function mic(f: Lean, a: V3, b: V3, s = 1) { f.tube(a, b, 0.006 * s, 0x3a3648, false, 4); f.add(new THREE.OctahedronGeometry(0.015 * s), b[0], b[1], b[2], P5.nacre); }
/** Ce que dit chacun, en lumière au-dessus de lui : poisson, noix, maison, cœur, éclair, étoile, vague, point d'interrogation. Une ligne brisée ou un aplat, vu des deux côtés */
const WORDS: [number, number][][][] = [
  [[[-0.05, 0], [-0.01, -0.024], [0.03, 0], [-0.01, 0.024]], [[0.025, 0], [0.055, -0.022], [0.055, 0.022]]], [[[-0.03, 0], [-0.015, -0.028], [0.015, -0.028], [0.03, 0], [0.015, 0.028], [-0.015, 0.028]]], [[[-0.03, -0.03], [0.03, -0.03], [0.03, 0.006], [-0.03, 0.006]], [[-0.042, 0.006], [0.042, 0.006], [0, 0.044]]],
  [[[0, -0.038], [0.04, 0.008], [0.022, 0.03], [0, 0.014], [-0.022, 0.03], [-0.04, 0.008]]], [[[0.012, 0.042], [-0.026, -0.002], [0.002, -0.002]], [[-0.012, -0.042], [0.026, 0.004], [-0.002, 0.004]]], [[[0, 0.045], [-0.011, 0.011], [-0.045, 0], [-0.011, -0.011], [0, -0.045], [0.011, -0.011], [0.045, 0], [0.011, 0.011]]],
  [[[-0.045, -0.02], [-0.02, 0.02], [0.0, -0.02]], [[0.0, -0.02], [0.025, 0.02], [0.05, -0.02]]], [[[-0.008, -0.036], [0.008, -0.036], [0.008, -0.02], [-0.008, -0.02]], [[-0.008, -0.012], [0.008, -0.012], [0.026, 0.016], [0.012, 0.04], [-0.016, 0.04], [-0.026, 0.018], [0.004, 0.018]]],
];
function word(f: Lean, x: number, y: number, z: number, ry: number, k: number, c: number, s = 1) {
  const g = up(f.sub(x, z, ry), y); for (const P of WORDS[k % 8]) { const m = P.reduce((a, b) => [a[0] + b[0] / P.length, a[1] + b[1] / P.length], [0, 0]), o: number[] = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; for (const [u, w] of [[a, b], [b, a]]) o.push(m[0] * s, m[1] * s, 0, u[0] * s, u[1] * s, 0, w[0] * s, w[1] * s, 0); } soup(g, o, 0, 0, 0, c, 'neon' as Glow); }
}

/** Poisson-clown : le corps orange, ses deux bandes blanches, la queue. 24 triangles. Nage vers +x local */
function clown(f: Lean, x: number, y: number, z: number, ry: number, s = 1) { const g = up(f.sub(x, z, ry, s), y / s); g.add(new THREE.OctahedronGeometry(0.024).scale(1.5, 0.85, 0.5), 0, 0, 0, 0xe8853a); for (const [u, h] of [[0.013, 0.016], [-0.012, 0.018]]) g.shell('tb', 0.007, h * 1.7, 0.02, u, -h * 0.85, 0, 0xf8f4ec); facet(g, [[-0.028, 0, 0], [-0.054, 0.018, 0], [-0.054, -0.018, 0]], 0xe8853a, true); }

function anemone(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), SK = [0xe6a496, 0xe8c08a, 0xb4c88e][v], SK2 = dark(SK, 0.82), TIP = [0xffe0c8, 0xfff0c0, 0xf0ffd0][v], sh = [P5.shell, 0xf2ece2, 0xece8f2][v], neon = P5.neon, pearl = P5.neon2, TALK = [pearl, 0xffb8a0, 0xffe08a, 0xd8c8ff], still5 = still(K);
  // le sol : trois couronnes de dalles de nacre, le compas d'étoiles au bord de l'anneau des danses, les quatre allées
  f.add(new THREE.CircleGeometry(1.1, 28).rotateX(-PI / 2), 0, 0.002, 0, dark(P5.shellD, 0.8)); for (const s of [-1, 1]) soil(f, [[s * 1.2, 1.2, 0.27]], P5.shellD, 1810 + s); for (let k = 0; k < 18; k++) { const a = (k / 18) * PI * 2, b = ((k + 1) / 18) * PI * 2 - 0.02; f.add(sector(0.36, 0.8, 0, 0, a, b, 1, 't'), 0, 0.004, 0, k % 2 ? sh : dark(sh, 0.95)); f.add(sector(0.815, 1.08, 0, 0, a, b, 1, 't'), 0, 0.003, 0, k % 2 ? P5.shellD : dark(P5.shellD, 0.94)); }
  f.add(new THREE.CircleGeometry(0.35, 14).rotateX(-PI / 2), 0, 0.005, 0, P5.pearlGlass); starRing(f, 0, 0.008, 0, 1.1, { t: 0.007, ticks: false }); for (let k = 0; k < 32; k++) { const a = (k / 32) * PI * 2, b = k % 8 === 0, l = b ? 0.09 : k % 4 === 0 ? 0.06 : 0.03, g = f.sub(...at(a, 1.08 - l / 2), a); g.plate(b ? 0.02 : 0.009, 0.003, l, 0, 0.004, 0, k % 4 ? neon : pearl, 'neon'); }
  for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) { const g = f.sub(...at((k * PI) / 2, 1.18 + i * 0.125), (k * PI) / 2); g.shell('b', 0.42, 0.006, 0.115, 0, 0, 0, i % 2 ? sh : P5.shellD); }

  // l'anémone : le pied, la colonne, la lèvre, le disque et la bouche ; deux couronnes de tentacules au bout allumé
  { const prof: [number, number][] = [[0.3, 0.012], [0.225, 0.08], [0.19, 0.2], [0.215, 0.31], [0.275, 0.375]]; for (let i = 0; i < 4; i++) f.wall(prof[i + 1][0], prof[i][0], prof[i + 1][1] - prof[i][1], 14, 0, prof[i][1], 0, i % 2 ? SK2 : SK); f.add(new THREE.CylinderGeometry(0.275, 0.1, 0.035, 14, 1, true).scale(-1, 1, 1), 0, 0.3575, 0, dark(SK, 0.74)); f.add(new THREE.TorusGeometry(0.1, 0.022, 5, 12).rotateX(PI / 2), 0, 0.352, 0, TIP); for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2 + 0.2, [x, z] = at(a, k % 2 ? 0.2 : 0.232); f.add(new THREE.OctahedronGeometry(0.015), x, k % 2 ? 0.245 : 0.09, z, k % 2 ? TIP : pearl, 'neon'); } }
  for (const [n, r0, out, h, w] of [[11, 0.16, 0.06, 0.13, 0.024], [16, 0.235, 0.12, 0.17, 0.026]]) for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2 + r0, d = (H(k, n) - 0.5) * 0.5, q = h * (0.8 + H(k, n + 1) * 0.45), P = (r: number, y: number, e: number): V3 => { const [x, z] = at(a + e, r); return [x, y, z]; }, A0 = P(r0, 0.362, 0), B0 = P(r0 + out * 0.75, 0.362 + q * 0.6, d * 0.3), C0 = P(r0 + out, 0.362 + q, d); limb(f, A0, B0, w, w * 0.8, k % 2 ? SK : dark(SK, 1.08), 5); limb(f, B0, C0, w * 0.8, w * 0.55, k % 2 ? SK : dark(SK, 1.08), 5); f.add(new THREE.OctahedronGeometry(w * 0.85), ...C0, TIP, 'neon'); }
  // celui qui a parlé trop longtemps : avalé, les jambes en l'air ; il parle encore, son micro dépasse
  { const legs = (q: Lean, s: number) => { const c = s > 0 ? 0xa8744c : 0xf4efe4; limb(q, [s * 0.03, 0.35, 0], [s * 0.07, 0.6, 0.03], 0.04, 0.032, 0xf4efe4, 6); limb(q, [s * 0.07, 0.6, 0.03], [s * 0.075, 0.76, -0.05], 0.03, 0.024, c, 6); q.shell('', 0.046, 0.032, 0.1, s * 0.075, 0.755, -0.022, s > 0 ? 0xa8744c : 0x4a3f7a); }; for (const s of [-1, 1]) { if (K.fan) K.fan((q) => legs(f.on(q, [0, 0, 0]), s), f.w(s * 0.026, 0.37, 0), [1, 0, 0], 0.22, 2.6, s * 1.5); else legs(f, s); } limb(f, [-0.06, 0.35, 0.04], [-0.1, 0.5, 0.09], 0.016, 0.012, 0xf0e2c0, 4); mic(f, [-0.1, 0.49, 0.09], [-0.1, 0.55, 0.11], 1.6); word(f, 0.02, 0.96, 0, 0.6, 4, 0xffb8a0, 2.1); f.shell('', 0.046, 0.032, 0.1, 0.2, 0.82, 0.1, 0x4a3f7a, false, 0.7, 0.8); }
  // les longs tentacules, chacun son micro tendu à son orateur, chacun sa parole en l'air au-dessus de lui
  const A = [0.4, 1.12, 1.95, 2.7, 3.56, 4.3, 5.05, 5.85], POSE: { L?: V3; R?: V3 }[] = [{ L: [-0.1, 0.18, 0.02], R: [0.1, 0.2, 0.02] }, { R: [0.06, 0.24, 0.03] }, { L: [-0.05, 0.14, 0.05], R: [0.05, 0.14, 0.05] }, { L: [-0.07, 0.23, 0.02], R: [0.07, 0.23, 0.02] }, { R: [0.03, 0.18, 0.07] }, { L: [-0.09, 0.12, 0.05] }, { L: [-0.03, 0.12, 0.05], R: [0.1, 0.16, 0.03] }, { L: [-0.06, 0.23, 0.02], R: [0.05, 0.11, 0.05] }];
  A.forEach((a, k) => {
    const hi = 0.3 + (k % 3) * 0.07, w = (k % 2 ? 1 : -1) * 0.13, pt = (r: number, y: number, d: number): V3 => { const [x, z] = at(a + d, r); return [x, y, z]; };
    arm(f, Array.from({ length: 7 }, (_, i) => { const t = i / 6; return pt(0.25 + 0.32 * t, (1 - t) * (1 - t) * 0.37 + 2 * t * (1 - t) * (0.64 + hi * 0.45) + t * t * 0.235, w * Math.sin(PI * t) * 0.8); }), 0.034, 0.012, k % 2 ? SK : dark(SK, 1.08), k % 2 ? TIP : pearl);
    const [x, z] = at(a, 0.68), g = f.sub(x, z, a + PI), P = POSE[k]; g.wall(0.055, 0.065, 0.045, 9, 0, 0, 0, sh); g.add(new THREE.CircleGeometry(0.055, 9).rotateX(-PI / 2), 0, 0.0455, 0, P5.weave); g.wall(0.0665, 0.0665, 0.006, 9, 0, 0.012, 0, TALK[k % 4], 'neon');
    mic(f, pt(0.565, 0.24, 0), pt(0.628, 0.2, 0)); folk(k % 3 ? still5 : K, g, 0, 0, 0, cloth(5, k + v), { y: 0.046, long: k % 2 === 1, L: P.L && [P.L[0], P.L[1] + 0.046, P.L[2]], R: P.R && [P.R[0], P.R[1] + 0.046, P.R[2]], hair: k === 5 ? 0xd8d2c8 : undefined, work: k % 3 === 0 ? { s: 1, amp: 0.35, freq: 1.1, phase: k } : undefined });
    word(f, ...((): [number, number, number] => { const [u, w2] = at(a, 0.74); return [u, 0.39 + (k % 2) * 0.07, w2]; })(), 0.6, k, TALK[k % 4], 1.7);
  });
  // les poissons-clowns, chez eux : la ronde autour de la couronne, et ceux qui regardent entre les tentacules
  { const pv = f.w(0, 0.66, 0), F = f.on(K.turn(pv, [0, 1, 0], 0.4), pv); for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2, [x, z] = at(a, 0.4 + (k % 3) * 0.03); clown(F, x, 0.62 + (k % 2) * 0.06, z, a, k ? 1 : 1.5); } } clown(f, 0.12, 0.45, 0.2, -1.2, 1.2); clown(f, -0.19, 0.44, 0.12, -2.2, 1);

  // devant, le grand sablier de nacre, presque vide ; la greffière le montre du doigt, et le suivant déchire la moitié de son discours
  { const [x, z] = at(0.02, 0.5), g = f.sub(x, z, 0.1); g.cup(0.075, 0.085, 0.03, 10, 0, 0, 0, sh); g.cup(0.075, 0.075, 0.02, 10, 0, 0.28, 0, sh); for (let k = 0; k < 3; k++) { const [u, w] = at(k * 2.1 + 0.5, 0.066); g.wall(0.007, 0.007, 0.25, 4, u, 0.03, w, P5.nacre); } g.wall(0.012, 0.055, 0.125, 10, 0, 0.03, 0, P5.pearlGlass); g.wall(0.055, 0.012, 0.125, 10, 0, 0.155, 0, P5.pearlGlass); g.cone(0.0585, 0.075, 10, 0, 0.03, 0, pearl, 'neon'); g.wall(0.0345, 0.0255, 0.025, 10, 0, 0.187, 0, pearl, 'neon'); g.add(new THREE.TorusGeometry(0.077, 0.005, 3, 12).rotateX(PI / 2), 0, 0.302, 0, neon, 'neon');
    folk(K, f, x - 0.14, z - 0.02, 0.5, 0x4a3f7a, { long: true, R: [0.1, 0.17, 0.03], L: [-0.04, 0.23, 0.05], work: { s: -1, amp: 0.4, freq: 1.6 } }); const h = folk(still5, f, x + 0.03, z + 0.29, PI - 0.2, cloth(5, 6), { L: [-0.05, 0.14, 0.06], R: [0.05, 0.16, 0.06] }); for (const s of [-1, 1]) facet(h, [[s * 0.012, 0.12, 0.075], [s * 0.07, 0.11, 0.065], [s * 0.078, 0.2, 0.065], [s * 0.03, 0.205, 0.075]], 0xf6f2ea, true); for (const [u, w, a] of [[0.05, 0.1, 0.4], [-0.09, 0.08, 1.2], [0.1, -0.02, 2.2]]) h.add(new THREE.PlaneGeometry(0.045, 0.034).rotateX(-PI / 2), u, 0.011, w, 0xf6f2ea, false, 0, 0, a); }

  // les gradins du fond, en deux arcs : on s'y bouche les oreilles, on y dort, une vieille dame note tout
  const rows: [number, number][] = [[1.95, 2.86], [3.42, 4.33]]; for (const [a0, a1] of rows) { f.add(sector(1.16, 1.46, 0, 0.05, a0, a1, 6, 'toi'), 0, 0, 0, sh); f.add(sector(1.31, 1.46, 0.05, 0.1, a0, a1, 6, 'toi'), 0, 0, 0, P5.weave); f.add(sector(1.157, 1.163, 0.03, 0.036, a0, a1, 6, 'ti'), 0, 0, 0, neon, 'neon'); for (const a of [a0, a1]) for (const r of [1.235, 1.385]) { const [x, z] = at(a, r); f.shell('b', 0.05, r > 1.3 ? 0.13 : 0.08, 0.13, x, 0, z, sh, false, 0, a); } }
  const SEAT: [number, number, number, V3?, V3?][] = [[2.06, 0, 0, [-0.03, 0.15, 0.0], [0.03, 0.15, 0.0]], [2.22, 0, 1], [2.4, 0, 2, [-0.03, 0.15, 0.0], [0.03, 0.15, 0.0]], [2.62, 0, 3, [-0.05, 0.2, 0.02], [0.05, 0.2, 0.02]], [2.1, 1, 4], [2.32, 1, 5, [-0.03, 0.15, 0.0], [0.03, 0.15, 0.0]], [2.56, 1, 6], [2.74, 1, 7, undefined, [0.05, 0.2, 0.03]], [3.52, 0, 8, [-0.03, 0.15, 0.0], [0.03, 0.15, 0.0]], [4.06, 0, 9], [4.22, 0, 10, [-0.02, 0.07, 0.06], [0.03, 0.08, 0.06]], [3.5, 1, 11], [4.1, 1, 12, [-0.03, 0.15, 0.0], [0.03, 0.15, 0.0]], [4.25, 1, 13]];
  for (const [a, up1, i, L, R] of SEAT) { const y = up1 ? 0.102 : 0.052, [x, z] = at(a, up1 ? 1.375 : 1.225), add = (q?: V3): V3 | undefined => q && [q[0], q[1] + y, q[2]]; folk(still5, f, x, z, a + PI, cloth(5, i + v), { sit: true, y: y + 0.012, L: add(L), R: add(R), long: i % 3 === 0, hair: i === 10 ? 0xd8d2c8 : undefined }); } { const g = f.sub(...at(4.22, 1.225), 4.22 + PI); g.box(0.05, 0.004, 0.036, 0, 0.125, 0.07, 0xf6f2ea); }
  // le dormeur du premier rang, sa conque sur l'oreille
  { const [x, z] = at(3.68, 1.24), g = f.sub(x, z, 3.68 + PI / 2); g.shell('b', 0.05, 0.034, 0.1, 0, 0.052, 0, cloth(5, 3)); for (const s of [-1, 1]) g.shell('b', 0.02, 0.022, 0.09, s * 0.014, 0.052, 0.09, 0x4a4a52); g.shell('b', 0.034, 0.034, 0.034, 0, 0.056, -0.068, 0x9a6a44); g.add(new THREE.ConeGeometry(0.018, 0.05, 6).rotateZ(PI / 2), 0.012, 0.1, -0.068, P5.nacre); }

  // devant : deux jardins bas, taros et algues autour de leur bassin, des enfants qui ont trouvé mieux à faire
  for (const s of [-1, 1]) { const x = s * 1.2, z = 1.2; f.wall(0.2, 0.215, 0.035, 12, x, 0, z, sh); f.add(new THREE.RingGeometry(0.17, 0.2, 12).rotateX(-PI / 2), x, 0.035, z, sh); f.add(discWater(0.172, 12), x, 0.027, z, 0x5f8fa8); f.add(new THREE.TorusGeometry(0.202, 0.005, 3, 14).rotateX(PI / 2), x, 0.03, z, neon, 'neon'); for (let k = 0; k < 5; k++) { const a = k * 1.25 + s, [u, w] = at(a, 0.11); f.add(new THREE.CircleGeometry(0.03, 6).rotateX(-PI / 2), x + u, 0.031, z + w, k % 2 ? P5.algae : 0x7aa860); if (k % 2) f.add(new THREE.OctahedronGeometry(0.012), x + u, 0.04, z + w, 0xf4d8e4); } for (let k = 0; k < 4; k++) { const [u, w] = at(k * 1.4 + 0.5, 0.265); fern(f, x + u, z + w, 0.055, k + 5, k % 2 ? P5.algae : 0x4f8a3e); } }
  kid(K, f, -0.86, 1.3, 1.9, cloth(5, 2), { R: [0.04, 0.17, 0.07], work: { s: 1, amp: 0.4, freq: 1.2 } }); kid(K, f, 0.72, 1.32, -0.6, cloth(5, 4), { sit: true, y: 0.02 }); { const g = f.sub(0.63, 1.38, 0.6); for (let k = 0; k < 3; k++) nut(g, k * 0.05 - 0.05, 0, (k % 2) * 0.03); } folk(K, f, -0.52, 1.36, 0.9, cloth(5, 1), { L: [-0.03, 0.18, 0.0], R: [0.03, 0.18, 0.0], step: 0.03 }); folk(K, f, 0.14, 1.32, PI, cloth(5, 3), { L: [-0.05, 0.13, 0.04], long: true }); folk(K, f, -0.08, 1.34, PI - 0.2, cloth(5, 5), {});
  { const g = f.sub(1.38, 0.24); gourd(g, 0, 0, 0, 1.2); gourd(g, 0.05, 0, 0.05, 0.9, 0x9a6a34); }
  // les deux voiles solaires, les cocotiers du fond, les lampes de perle, un peu de sable au pied
  soil(f, [[-1.34, -0.34, 0.11], [1.34, -0.34, 0.11]], P5.shellD, 1805); solarSail(f, -1.34, 0, -0.34, 0.72, { ry: 0.5, mast: 0.3 }); solarSail(f, 1.34, 0, -0.34, 0.72, { ry: PI - 0.5, mast: 0.3 });
  for (const [x, z, h, s, r] of [[-1.38, -1.36, 0.88, 1, 2.4], [1.38, -1.38, 0.94, 2, 1.7]]) cocotier(f, x, z, h, 1800 + s, { lean: 0.05, ry: r }); for (const [x, z] of [[-1.38, 0.42], [1.38, 0.42], [-0.34, 1.42], [0.36, 1.42], [-0.36, -1.42], [0.36, -1.42]]) lamp5(f, x, z, 0.24);

  if (!K.far) return;
  const q = new Lean(K.far()); q.add(sector(0, 1.1, 0, 0, 0, PI * 2, 14, 't'), 0, 0.004, 0, sh); q.add(sector(1.08, 1.11, 0, 0.008, 0, PI * 2, 14, 't'), 0, 0, 0, neon, 'neon'); for (let k = 0; k < 4; k++) { const g = q.sub(...at((k * PI) / 2, 1.28), (k * PI) / 2); g.shell('b', 0.42, 0.006, 0.38, 0, 0, 0, P5.shellD); }
  q.wall(0.19, 0.3, 0.2, 7, 0, 0.01, 0, SK2); q.wall(0.275, 0.19, 0.165, 7, 0, 0.21, 0, SK); q.add(new THREE.CircleGeometry(0.27, 7).rotateX(-PI / 2), 0, 0.37, 0, dark(SK, 0.74)); for (let k = 0; k < 11; k++) { const a = (k / 11) * PI * 2, [x, z] = at(a, 0.22), [x2, z2] = at(a, 0.33); q.tube([x, 0.36, z], [x2, 0.56, z2], 0.026, SK, false, 3); q.add(new THREE.OctahedronGeometry(0.03), x2, 0.56, z2, TIP, 'neon'); } for (const s of [-1, 1]) q.tube([s * 0.03, 0.35, 0], [s * 0.075, 0.76, 0], 0.032, 0xf4efe4, false, 3); q.wall(0.06, 0.07, 0.3, 6, 0.01, 0, 0.5, pearl, 'neon');
  A.forEach((a, k) => { const hi = 0.3 + (k % 3) * 0.07, w = (k % 2 ? 1 : -1) * 0.13, pt = (r: number, y: number, d: number): V3 => { const [x, z] = at(a + d, r); return [x, y, z]; }; arm(q, [pt(0.255, 0.375, 0), pt(0.42, 0.4 + hi * 0.4, w * 0.9), pt(0.6, 0.22, 0)], 0.036, 0.016, SK, neon, true); const [x, z] = at(a, 0.68); q.shell('b', 0.055, 0.2, 0.045, x, 0.01, z, cloth(5, k + v)); if (k % 2) q.box(0.09, 0.06, 0.006, ...at3(a, 0.74, 0.4), TALK[k % 4], 'neon'); });
  for (const [a0, a1] of rows) { q.add(sector(1.16, 1.46, 0, 0.05, a0, a1, 4, 'toi'), 0, 0, 0, sh); q.add(sector(1.31, 1.46, 0.05, 0.1, a0, a1, 4, 'toi'), 0, 0, 0, P5.weave); } for (const [a, u, i] of SEAT) if (i % 2 === 0) { const [x, z] = at(a, u ? 1.375 : 1.225); q.shell('b', 0.055, 0.14, 0.05, x, u ? 0.1 : 0.05, z, cloth(5, i + v)); }
  for (const s of [-1, 1]) { q.wall(0.2, 0.215, 0.035, 8, s * 1.2, 0, 1.2, sh); q.add(new THREE.CircleGeometry(0.2, 8).rotateX(-PI / 2), s * 1.2, 0.034, 1.2, 0x5f8fa8); solarSail(q, s * 1.24, 0, -0.34, 0.68, { ry: s < 0 ? 0.5 : PI - 0.5, mast: 0.3, far: true }); } cocotier(q, -1.26, -1.26, 0.88, 1801, { far: true, lean: 0.03, ry: 2.4, crown: 0.17 }); cocotier(q, 1.26, -1.26, 0.94, 1802, { far: true, lean: 0.03, ry: 1.7, crown: 0.17 });
}
const at3 = (a: number, r: number, y: number): V3 => { const [x, z] = at(a, r); return [x, y, z]; };

export const MODELS: MahinaMaquettes = { gather: { size: 3, ages: { 4: greatMat, 5: anemone } } };
