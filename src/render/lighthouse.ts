import * as THREE from 'three';
import type { Parts, Glow } from './parts';
import { quad, type ModelKit, type V3, PI } from './frame';
import { Lean, C, H, dk, rock, tiledRoof, barrel, flowers, parasol, ROPE, IRON } from './maquette';
import { folk } from './barber';
import { at, pony } from './temple';
import { still, tuft, boulder } from './health';
import { ground, tilted } from './stable';
import { flames } from './fire';
import { TEAM_FLAG, TEAM_EMBLEM } from './teamPaint';

/**
 * Le phare (2 × 2) façon maquette (lot 14e, 25 déc. 2026) : le même feu, quatre silhouettes, et la vie du gardien au pied.
 * - Moyen Âge, l'âne têtu : une tour en colimaçon, sa rampe tourne jusqu'au feu. L'âne qui monte le bois s'est assis en route.
 * - Âge industriel, le tricot : le phare a froid, la grand-mère lui tricote un pull rayé et un bonnet à pompon. Il manque le bas.
 * - Époque moderne, le GPS : une tour de poutrelles, un yacht encastré dedans, et un capitaine qui regarde encore son téléphone.
 * - Âge futuriste, les deux pêcheurs : le phare automatisé a une tête et deux bras. Il pêche à côté du vieux gardien, il a pris
 *   une botte, et il lui tient son parasol.
 * Le faisceau (`beacon.ts`) part du cœur de la lanterne (`LAMP` : sa hauteur). Pas d'eau dessinée : celle du jeu est à côté
 */
export interface BeaconKit extends ModelKit { beam: (x: number, y: number, z: number, color: number, speed: number) => void }

const WHITE = 0xf6f3ea, RED = 0xcf3f30, GOLD = 0xe8b84a, STONE = 0xa49c8e, SAND = 0xd8c69c, LIT = 0xffe0a0, DARK = 0x2e3238;
/** La tour, la même place à tous les âges, et la hauteur du feu à chacun (dans le repère du modèle) */
const TX = -0.27, TZ = -0.28, LAMP = [0, 0, 1.545, 1.69, 1.74, 1.89];

// ---------- Pièces communes, la halle et la plateforme s'en servent aussi ----------

/** Mouette posée, ou les ailes ouvertes, tournée vers +z local */
export function gull(f: Lean, x: number, y: number, z: number, ry: number, wings = false, k = 1) {
  const g = at(f, x, y, z, ry, k);
  g.shell('b', 0.026, 0.022, 0.056, 0, 0.014, 0, 0xfbfaf6); g.shell('b', 0.02, 0.02, 0.02, 0, 0.033, 0.026, 0xfbfaf6); g.shell('b', 0.007, 0.006, 0.016, 0, 0.038, 0.042, 0xf2a03a);
  if (!wings) { g.shell('b', 0.031, 0.01, 0.046, 0, 0.03, -0.012, 0x9aa6b2); g.shell('b', 0.01, 0.014, 0.004, 0, 0, 0.004, 0xf2a03a); return; }
  for (const s of [-1, 1]) { quad(g.p, g.w(s * 0.012, 0.034, 0.016), g.w(s * 0.012, 0.034, -0.02), g.w(s * 0.055, 0.056, -0.018), g.w(s * 0.055, 0.056, 0.014), 0xb4bec8, false, true); quad(g.p, g.w(s * 0.055, 0.056, 0.014), g.w(s * 0.055, 0.056, -0.018), g.w(s * 0.095, 0.046, -0.026), g.w(s * 0.095, 0.046, -0.018), 0x8a96a2, false, true); }
}
/** Chat assis ou debout (`walk`), tourné vers +z local */
export function cat(f: Lean, x: number, y: number, z: number, ry: number, c: number, walk = false, k = 1) {
  const g = at(f, x, y, z, ry, k), hy = walk ? 0.042 : 0.05, hz = walk ? 0.036 : 0.008;
  if (walk) { g.shell('b', 0.028, 0.026, 0.07, 0, 0.02, 0, c); for (const s of [-1, 1]) for (const u of [-0.026, 0.026]) g.shell('tb', 0.009, 0.022, 0.009, s * 0.009, 0, u, c); }
  else { g.wall(0.012, 0.024, 0.052, 6, 0, 0, 0, c); g.shell('b', 0.022, 0.008, 0.018, 0, 0, 0.024, c); }
  g.shell('', 0.036, 0.03, 0.03, 0, hy, hz, c); g.plate(0.018, 0.012, 0.004, 0, hy + 0.003, hz + 0.016, WHITE);
  for (const s of [-1, 1]) g.cone(0.008, 0.016, 3, s * 0.011, hy + 0.029, hz, c);
  g.tube([0, walk ? 0.04 : 0.008, walk ? -0.034 : -0.02], [0.012, walk ? 0.085 : 0.012, walk ? -0.05 : -0.058], 0.005, c, false, 4);
}
/** Une tranche de coque : [x, demi-largeur au plat-bord, au bouchain, hauteur du plat-bord, du bouchain, de la quille] */
export type Rib = [number, number, number, number, number, number];
/** Un morceau de coque, la proue vers le dernier rang : le bordé, le fond, le pont (`drop` sous le plat-bord), son dedans, le tableau */
export function hullGeo(S: Rib[], part: 'side' | 'keel' | 'deck' | 'inner' | 'stern', drop = 0): THREE.BufferGeometry {
  const pos: number[] = [], q = (a: V3, b: V3, c: V3, d: V3) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  if (part === 'stern') { const [x, a, b, t, m, k] = S[0]; q([x, t, -a], [x, m, -b], [x, m, b], [x, t, a]); pos.push(x, m, -b, x, k, 0, x, m, b); }
  else for (let i = 0; i + 1 < S.length; i++) {
    const A = S[i], B = S[i + 1], P = (r: Rib, s: number, u: 1 | 2 | 0, y: number): V3 => [r[0], y, u ? s * r[u] : 0];
    if (part === 'deck') { q(P(A, 1, 1, A[3] - drop), P(B, 1, 1, B[3] - drop), P(B, -1, 1, B[3] - drop), P(A, -1, 1, A[3] - drop)); continue; }
    for (const s of [1, -1]) {
      const o = part === 'keel' ? [P(A, s, 0, A[5]), P(B, s, 0, B[5]), P(B, s, 2, B[4]), P(A, s, 2, A[4])]
        : part === 'side' ? [P(A, s, 2, A[4]), P(B, s, 2, B[4]), P(B, s, 1, B[3]), P(A, s, 1, A[3])]
        : [P(A, s, 1, A[3]), P(B, s, 1, B[3]), P(B, s, 1, B[3] - drop), P(A, s, 1, A[3] - drop)];
      if (s > 0) q(o[0], o[1], o[2], o[3]); else q(o[3], o[2], o[1], o[0]);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}
/** Les rangs d'une barque de longueur `L`, large de `B`, haute de `h` */
const skiff = (L: number, B: number, h: number): Rib[] => [[-0.5, 0.36, 0.26, 1, 0.45, 0.1], [-0.2, 0.5, 0.36, 0.86, 0.32, 0], [0.12, 0.46, 0.32, 0.88, 0.34, 0], [0.36, 0.26, 0.16, 1.02, 0.46, 0.1], [0.52, 0.02, 0.01, 1.22, 0.7, 0.3]].map(([x, a, b, t, m, k]) => [x * L, a * B, b * B, t * h, m * h, k * h] as Rib);
/** Barque tirée au sec, la proue vers +x local, un peu couchée ; son mât, ses bancs, ses rames */
export function rowboat(f: Lean, x: number, z: number, ry: number, L: number, out: number, inn: number, o: { mast?: number; heel?: number } = {}) {
  const S = skiff(L, L * 0.42, L * 0.24), g = f.sub(x, z, ry);
  const rx = o.heel ?? 0.16; for (const [part, c] of [['side', out], ['keel', dk(out, 0.72)], ['stern', dk(out, 0.88)], ['inner', inn], ['deck', dk(inn, 0.82)]] as const) g.add(hullGeo(S, part, L * 0.13), 0, 0.002, 0, c, false, 0, rx);
  for (const u of [-0.24, 0.1]) g.box(L * 0.06, 0.007, L * 0.36, u * L, L * 0.15, 0, dk(inn, 1.15)); g.tube([-L * 0.3, L * 0.2, L * 0.1], [L * 0.4, L * 0.25, L * 0.02], 0.004, dk(inn, 1.2), false, 4);
  if (o.mast) { g.tube([L * 0.06, L * 0.1, 0], [L * 0.02, o.mast, -o.mast * rx], 0.006, C.darkwood, false, 5); }
}
/** Girouette d'or : la tige, la flèche et le petit bateau */
function goldVane(f: Lean, x: number, y: number, z: number, k = 1) {
  const g = at(f, x, y, z, 0.35, k); g.wall(0.004, 0.005, 0.15, 4, 0, 0, 0, IRON); g.ball(0.013, 0, 0.012, 0, GOLD);
  g.box(0.15, 0.007, 0.004, 0, 0.1, 0, GOLD); g.add(new THREE.ConeGeometry(0.014, 0.03, 4).rotateZ(-PI / 2), 0.085, 0.1035, 0, GOLD); g.box(0.034, 0.03, 0.004, -0.066, 0.089, 0, GOLD);
  g.box(0.05, 0.014, 0.005, 0, 0.112, 0, GOLD); g.box(0.022, 0.03, 0.004, 0.002, 0.126, 0, GOLD);
}
/** Le pavillon du village sur son mât */
export function flagpole(f: Lean, x: number, z: number, h: number, c = 0xe4ded0, y = 0) { f.wall(0.005, 0.008, h, 5, x, y, z, c); f.ball(0.011, x, y + h, z, GOLD); f.box(0.16, 0.105, 0.004, x + 0.084, y + h - 0.12, z, TEAM_FLAG); }
/** La grève sèche : une nappe de galets et quelques gros cailloux ronds */
export function shingle(f: Lean, x: number, z: number, rx: number, rz: number, c: number, seed: number, n = 9) {
  ground(f, x, z, rx, rz, c, seed, -0.004, 18, 2.6);
  for (let k = 0; k < n; k++) { const a = H(k, seed) * 6.3, r = 0.35 + H(k, seed + 1) * 0.55; f.add(new THREE.OctahedronGeometry(0.018 + H(k, seed + 2) * 0.02).scale(1.2, 0.5, 1), x + Math.cos(a) * r * rx, 0.004, z + Math.sin(a) * r * rz, dk(c, 0.78 + H(k, seed + 3) * 0.4), false, 0, 0, k); }
}
/** Tour ronde d'après son profil [hauteur, rayon], une couleur par tronçon */
export function tower(f: Lean, x: number, z: number, prof: [number, number][], seg: number, c: (i: number) => number) { for (let i = 0; i + 1 < prof.length; i++) f.wall(prof[i + 1][1], prof[i][1], prof[i + 1][0] - prof[i][0], seg, x, prof[i][0], z, c(i)); }
/** Garde-corps rond : `n` montants et deux lisses */
function roundRail(f: Lean, x: number, y: number, z: number, r: number, h: number, n: number, c: number, seg = 14) {
  for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; f.shell('tb', 0.008, h, 0.008, x + Math.sin(a) * r, y, z + Math.cos(a) * r, c, false, 0, a); }
  for (const u of [0.55, 1]) f.add(new THREE.TorusGeometry(r, 0.006, 3, seg).rotateX(PI / 2), x, y + h * u, z, c);
}
/** Le rocher sous la tour : une galette de pierre cassée et ses blocs */
function crag(f: Lean, r: number, h: number, c: number, blocks: [number, number, number][]) {
  const g = new THREE.CylinderGeometry(r * 0.94, r * 1.12, h, 11, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 0.93 + H(Math.round((a + PI) * 1.75), p.getY(i) > 0 ? 61 : 62) * 0.14; if (Math.hypot(p.getX(i), p.getZ(i)) > 0.01) p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
  f.add(g, TX, h / 2, TZ, c); blocks.forEach(([x, z, s], k) => rock(f.p, f.X(x, z), 0.02, f.Z(x, z), s, dk(c, 0.86 + H(k, 63) * 0.2), k + 7, 0.72));
}

// ---------- Moyen Âge : l'âne têtu ----------

/** La rampe : `s` tours depuis le bas (l'âne est à `DK`). Rayon du bord, hauteur, angle (elle part de devant à gauche et monte vers la droite) */
const DK = 1.235, TURNS = 2.5, Y0 = 0.13, YT = 1.385, A0 = -0.75;
const rampR = (s: number) => 0.46 - 0.081 * s, rampY = (s: number) => Y0 + ((YT - Y0) * Math.min(s, TURNS)) / TURNS, rampA = (s: number) => A0 + s * PI * 2;
/** La tour en colimaçon : le mur extérieur de chaque tour tombe sur la rampe du tour d'avant, le parapet, le cordon clair */
function spiral(f: Lean, n: number, wall: number, path: number, trim: number, near: boolean) {
  const P = (s: number, r: number, y: number): V3 => f.w(TX + Math.sin(rampA(s)) * r, y, TZ + Math.cos(rampA(s)) * r), N = Math.round(TURNS * n);
  for (let i = 0; i < N + n; i++) {
    const a = i / n, b = (i + 1) / n, ra = rampR(a), rb = rampR(b), lo = (s: number) => (s < 1 ? Y0 - 0.03 : rampY(s - 1)), onRamp = i < N, k = near ? 0.93 + H(i, 71) * 0.11 : 1;
    if (near) { // (deux assises de pierre, chaque moellon à sa teinte)
      const ma = lo(a) + (rampY(a) - lo(a)) * 0.5, mb = lo(b) + (rampY(b) - lo(b)) * 0.5;
      quad(f.p, P(a, ra, lo(a)), P(b, rb, lo(b)), P(b, rb, mb), P(a, ra, ma), dk(wall, k * 0.96)); quad(f.p, P(a, ra, ma), P(b, rb, mb), P(b, rb, rampY(b)), P(a, ra, rampY(a)), dk(wall, 0.95 + H(i, 72) * 0.1));
    } else quad(f.p, P(a, ra, lo(a)), P(b, rb, lo(b)), P(b, rb, rampY(b)), P(a, ra, rampY(a)), wall);
    if (!onRamp) continue;
    quad(f.p, P(a, ra, rampY(a)), P(b, rb, rampY(b)), P(b, rampR(b + 1), rampY(b)), P(a, rampR(a + 1), rampY(a)), path);
    if (!near) continue;
    const e = 0.012, h = 0.036, d = 0.014; // le cordon qui déborde et le parapet
    quad(f.p, P(a, ra + e, rampY(a) - 0.02), P(b, rb + e, rampY(b) - 0.02), P(b, rb + e, rampY(b) + h), P(a, ra + e, rampY(a) + h), trim); quad(f.p, P(a, ra + e, rampY(a) + h), P(b, rb + e, rampY(b) + h), P(b, rb - d, rampY(b) + h), P(a, ra - d, rampY(a) + h), dk(trim, 1.05)); quad(f.p, P(b, rb - d, rampY(b)), P(a, ra - d, rampY(a)), P(a, ra - d, rampY(a) + h), P(b, rb - d, rampY(b) + h), dk(trim, 0.9));
  }
  for (let i = N; i < N + n; i++) { const a = i / n, b = (i + 1) / n; quad(f.p, P(a, rampR(a), YT), P(b, rampR(b), YT), P(b, 0, YT), P(a, 0, YT), path); }
}
/** Un point de la rampe, tourné vers la montée (+x local), au milieu du chemin ou à `off` vers le bord */
const onRamp = (f: Lean, s: number, off = 0) => { const r = rampR(s) - 0.042 + off, a = rampA(s); return at(f, TX + Math.sin(a) * r, rampY(s), TZ + Math.cos(a) * r, a); };
/** Fagot couché le long de x local */
function faggot(g: Lean, x: number, y: number, z: number, L: number, r: number, k = 0) { g.add(new THREE.CylinderGeometry(r, r * 0.92, L, 6).rotateZ(PI / 2), x, y, z, dk(0x8a6238, 0.92 + H(k, 81) * 0.2)); g.add(new THREE.CylinderGeometry(r * 1.06, r * 1.06, 0.01, 6, 1, true).rotateZ(PI / 2), x, y, z, ROPE); }

function age2(p: Parts, K: BeaconKit, v: number) {
  const f = new Lean(p), ST = [0xd9c49a, 0xd2c8b4, 0xd8b896][v], TRIM = [0xeadfc2, 0xe8e2d4, 0xead2b4][v], HULL = [0x7a4a30, 0x3f5a6a, 0x5a6a42][v], ly = LAMP[2];
  shingle(f, -0.56, 0.66, 0.42, 0.32, SAND, 11, 12);
  crag(f, 0.52, Y0, STONE, [[-0.8, -0.2, 0.1], [0.22, -0.55, 0.13], [-0.55, -0.78, 0.11], [0.3, -0.1, 0.08], [-0.76, 0.12, 0.07]]);
  spiral(f, 16, ST, dk(ST, 0.86), TRIM, true);
  // les marches du départ, les meurtrières allumées et leur encadrement
  for (let k = 0; k < 3; k++) { const a = A0 - 0.1 - k * 0.13, r = 0.44; f.box(0.1, Y0 - 0.02 - k * 0.04, 0.075, TX + Math.sin(a) * r, 0, TZ + Math.cos(a) * r, dk(TRIM, 0.96 - k * 0.03), false, 0, a + PI / 2); }
  for (const [s, u] of [[1.02, 0.5], [1.32, 0.48], [1.8, 0.45], [2.12, 0.5], [2.36, 0.5], [2.92, 0.55]]) { const a = rampA(s), r = rampR(s) + 0.001, y = rampY(s - 1) + (rampY(s) - rampY(s - 1)) * u - 0.04, g = at(f, TX + Math.sin(a) * r, y, TZ + Math.cos(a) * r, a); g.plate(0.05, 0.1, 0.01, 0, -0.012, 0.002, TRIM); g.plate(0.022, 0.07, 0.006, 0, 0, 0.007, 0xffc870, true); }
  for (let k = 0; k < 15; k++) { const s = 0.1 + k * 0.165; if (Math.abs(s - DK - 0.04) < 0.05) continue; const a = rampA(s), q = rampR(s), y = rampY(s) + 0.034; f.wall(0.0045, 0.0055, 0.05, 3, TX + Math.sin(a) * q, y, TZ + Math.cos(a) * q, IRON); f.shell('b', 0.02, 0.026, 0.02, TX + Math.sin(a) * q, y + 0.05, TZ + Math.cos(a) * q, 0xffc070, true, 0, a); }
  for (let k = 0; k < 26; k++) { const s = 0.75 + H(k, 73) * 2.5, a = rampA(s), y0 = rampY(s - 1) + 0.05, y = y0 + H(k, 74) * (rampY(s) - y0 - 0.1), q = rampR(s); at(f, TX + Math.sin(a) * q, y, TZ + Math.cos(a) * q, a).plate(0.05 + H(k, 75) * 0.025, 0.026, 0.005, 0, 0, 0, dk(ST, 0.78 + H(k, 76) * 0.34)); }
  // la chambre du feu : cinq piliers, la corbeille et ses flammes, le toit de pierre en cône et la girouette d'or
  f.cyl(0.215, 0.2, 0.03, 12, TX, YT - 0.012, TZ, TRIM);
  for (let k = 0; k < 5; k++) { const a = 0.32 + (k * PI * 2) / 5; f.shell('tb', 0.034, 0.21, 0.034, TX + Math.sin(a) * 0.125, YT + 0.018, TZ + Math.cos(a) * 0.125, dk(ST, 1.04), false, 0, a); }
  f.wall(0.06, 0.035, 0.05, 7, TX, YT + 0.03, TZ, IRON); f.cyl(0.056, 0.056, 0.01, 7, TX, YT + 0.07, TZ, 0xd8582e, true); flames(f, TX, YT + 0.075, TZ, 0.72, 5, 2);
  f.cyl(0.165, 0.155, 0.03, 10, TX, YT + 0.225, TZ, TRIM); f.cone(0.18, 0.27, 10, TX, YT + 0.255, TZ, [0x6a7080, 0x8a5a48, 0x5e7468][v]); goldVane(f, TX, YT + 0.51, TZ, 0.95);
  K.smoke(TX, YT + 0.5, TZ, 1); K.beam(TX, ly, TZ, 0xffc070, 0.07);
  // là-haut, le veilleur réclame son bois
  { const g = onRamp(f, 3.1, 0.012); folk(K, at(g, 0, 0.018, 0), 0, 0, 0.2, 0x8a3a34, { hat: 'cone', hatColor: 0x3a4a5a, L: [-0.06, 0.12, 0.05], R: [0.05, 0.2, 0.03], work: { s: 1, amp: 0.5, freq: 1.3, axis: [0, 0, 1] } }); }
  // l'âne s'est assis au milieu de la rampe, son bois sur le dos : l'un tire, l'autre pousse, la suite attend
  const d = onRamp(f, DK), slope = 0.26;
  tilted(d, 0.012, 0.006, 0, 0, slope + 0.4, (g0) => { const g = g0.sub(0.035, 0, 0, 0.98); pony(g, 0xb4aca2, 0x4a443e); g.shell('b', 0.026, 0.03, 0.032, 0.147, 0.128, 0, 0xf4eee2, false, -0.35); for (const s of [-1, 1]) g.shell('b', 0.011, 0.056, 0.012, 0.096, 0.17, s * 0.014, 0x8c847a, false, 0.4); g.shell('b', 0.075, 0.014, 0.062, -0.015, 0.132, 0, 0xc8402e); for (const [y, z, k] of [[0.166, 0.02, 0], [0.166, -0.024, 1], [0.2, 0, 2]]) faggot(g, -0.02, y, z, 0.15, 0.024, k); });
  const up2 = onRamp(f, DK + 0.132), lo2 = onRamp(f, DK - 0.105);
  { const g = folk(K, up2, 0, 0, -PI / 2, 0x3f6a8a, { hat: 'cap', hatColor: 0x6a4a34, step: 0.03, L: [-0.012, 0.115, 0.07], R: [0.012, 0.105, 0.075] }); g.tube([0, 0.11, 0.075], [0, 0.085, 0.155], 0.003, ROPE, false, 3); }
  folk(K, lo2, -0.012, 0, PI / 2, 0xc8883a, { hat: 'brim', hatColor: 0xd8b868, step: 0.035, L: [-0.02, 0.1, 0.07], R: [0.02, 0.09, 0.07] });
  for (const [s, c] of [[1.0, 0x6a7a4a], [0.86, 0x8a5a6a], [0.2, 0x7a5a3a]] as const) { const g = folk(K, onRamp(f, s), 0, 0, PI / 2, c, { hat: 'cap', hatColor: dk(c, 0.6), L: [-0.05, 0.16, -0.01], R: [0.05, 0.16, -0.01] }); faggot(g, 0, 0.185, -0.02, 0.12, 0.026, 3); }
  // la maison du gardien : une barque retournée sur ses murets, le tuyau qui fume, le hublot, la porte
  const h = f.sub(0.56, 0.42, -0.22), S = skiff(0.74, 0.44, 0.24), W = 0xcabfa8;
  h.shell('tb', 0.56, 0.15, 0.32, -0.03, 0, 0, W); for (let k = 0; k < 9; k++) h.plate(0.06, 0.026, 0.005, -0.26 + H(k, 91) * 0.46, 0.012 + Math.floor(H(k, 92) * 4) * 0.034, 0.161, dk(W, 0.8 + H(k, 93) * 0.3));
  for (const [part, c] of [['side', HULL], ['keel', dk(HULL, 1.18)], ['stern', dk(HULL, 0.85)]] as const) h.add(hullGeo(S, part).rotateX(PI), 0, 0.37, 0, c);
  h.shell('b', 0.66, 0.022, 0.024, 0.005, 0.362, 0, 0xe0c890); for (const [part, dy, k] of [['side', 0.004, 1.14]] as const) h.add(hullGeo(S.map(([x, a, , t]) => [x, a + 0.005, a + 0.002, t, t - 0.022, 0] as Rib), part).rotateX(PI), 0, 0.37 + dy, 0, dk(HULL, k * 1.3)); h.tube([0.28, 0, 0.2], [0.2, 0.25, 0.19], 0.007, 0xe0c890, false, 4); h.box(0.026, 0.07, 0.008, 0.19, 0.24, 0.187, 0xe0c890, false, 0.3);
  h.plate(0.1, 0.135, 0.012, 0.09, 0, 0.162, 0x4a6a7a); h.plate(0.012, 0.012, 0.01, 0.12, 0.06, 0.17, GOLD); h.add(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 8).rotateX(PI / 2), -0.14, 0.085, 0.163, 0xe0c890); h.add(new THREE.CircleGeometry(0.028, 8), -0.14, 0.085, 0.171, LIT, true);
  h.wall(0.02, 0.022, 0.13, 6, -0.2, 0.32, -0.05, IRON); h.cyl(0.028, 0.028, 0.01, 6, -0.2, 0.46, -0.05, IRON); K.smoke(h.X(-0.2, -0.05), 0.49, h.Z(-0.2, -0.05), 0);
  h.box(0.16, 0.012, 0.05, -0.13, 0.045, 0.24, C.wood); for (const s of [-1, 1]) h.box(0.012, 0.045, 0.04, -0.13 + s * 0.06, 0, 0.24, C.darkwood); cat(h, -0.1, 0.057, 0.24, 0.5, 0xd88a3a);
  // le tas de bois et celui qui le fend, la barque et ses filets, le potager et la chèvre
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) faggot(f.sub(-0.02, 0.62 + (k - (3 - r) / 2) * 0.062, 0.25), 0, 0.03 + r * 0.05, 0, 0.17, 0.03, r * 4 + k);
  f.cup(0.035, 0.04, 0.045, 7, 0.2, 0, 0.78, C.wood); folk(K, f, 0.13, 0.78, PI / 2, 0x7a6a4a, { hat: 'cap', hatColor: 0x5a3a2a, work: { s: 1, amp: 0.7, freq: 1.4, axis: [1, 0, 0], tool: (g, q) => { g.tube(q, [q[0], q[1] + 0.09, q[2] + 0.05], 0.004, C.darkwood, false, 3); g.box(0.012, 0.03, 0.04, q[0], q[1] + 0.075, q[2] + 0.06, IRON); } }, R: [0.03, 0.15, 0.05] });
  rowboat(f, -0.62, 0.68, 0.35, 0.4, 0x8a5a38, 0xb88a5a, { mast: 0.3 }); barrel(f, -0.3, 0, 0.86, 0.034, 0.07); gull(f, -0.3, 0.07, 0.86, 0.8); gull(f, -0.84, 0, 0.46, 2.2); gull(f, h.X(0.3, 0), 0.38, h.Z(0.3, 0), 1.2);
  for (const z of [-0.74, -0.6, -0.46]) { f.shell('b', 0.34, 0.016, 0.07, 0.7, 0, z, 0x7a5a3e); for (let k = 0; k < 5; k++) f.ball(0.022, 0.57 + k * 0.066, 0.026, z, [0x6a9a48, 0x8ab05a, 0xe08a3a][Math.round(z * 7 + 9) % 3]); }
  for (const x of [0.5, 0.7, 0.9]) f.box(0.014, 0.085, 0.014, x, 0, -0.36, C.darkwood); for (const y of [0.035, 0.065]) f.shell('rl', 0.42, 0.012, 0.01, 0.7, y, -0.36, C.wood);
  flagpole(f, 0.83, 0.12, 0.54, C.wood); for (const [x, z] of [[0.36, 0.1], [0.92, 0.72], [-0.92, -0.5], [0.4, -0.86]]) tuft(f, x, z, Math.round(x * 10)); flowers(f, 0.72, 0.02, 0.66, 4, 0.18, 5);
}

// ---------- Âge industriel : le tricot ----------

const T3: [number, number][] = [[0.1, 0.265], [0.3, 0.225], [0.62, 0.188], [1.02, 0.155], [1.58, 0.13]];
const r3 = (y: number) => { for (let i = 0; i + 1 < T3.length; i++) if (y <= T3[i + 1][0]) return T3[i][1] + ((T3[i + 1][1] - T3[i][1]) * (y - T3[i][0])) / (T3[i + 1][0] - T3[i][0]); return T3[4][1]; };
/** Rang de tricot : une bande dont le bas fait des dents, posée sur la bande du dessous */
function knit(r0: number, r1: number, y0: number, y1: number, teeth: number, amp: number): THREE.BufferGeometry {
  const pos: number[] = [], n = teeth * 2, P = (i: number, top: boolean): V3 => { const a = (i / n) * PI * 2, y = top ? y1 : y0 - (i % 2 ? amp : 0), r = top ? r1 : r0; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  for (let i = 0; i < n; i++) { const a = P(i, false), b = P(i + 1, false), c = P(i + 1, true), d = P(i, true); pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}
/** Mouton tourné vers +x local ; `bare` : tondu, tout rose */
function sheep(f: Lean, x: number, z: number, ry: number, bare: boolean) {
  const g = f.sub(x, z, ry), skin = 0xf0c4b4, wool = 0xf4efe2, face = bare ? skin : 0x3a3230;
  if (bare) g.shell('b', 0.11, 0.05, 0.046, 0, 0.045, 0, skin); else { g.ball(0.055, 0, 0.078, 0, wool, false, 1.25, 0.85, 0.85, 1); g.ball(0.026, 0.066, 0.122, 0, wool); }
  g.shell('b', 0.044, 0.034, 0.03, 0.08, 0.086, 0, face, false, -0.25); g.shell('b', 0.01, 0.01, 0.062, 0.066, 0.108, 0, face); for (const s of [-1, 1]) for (const u of [-0.036, 0.036]) g.shell('tb', 0.013, 0.046, 0.013, u, 0, s * 0.016, face);
}
/** Pelote : la boule et ses brins croisés */
function wool(f: Lean, x: number, y: number, z: number, r: number, c: number) { f.ball(r, x, y, z, c, false, 1, 0.94, 1, 1); for (const [a, b] of [[0.4, 0.2], [1.5, 1.1], [-0.7, 2]]) f.add(new THREE.TorusGeometry(r * 0.98, r * 0.07, 3, 10).rotateX(a).rotateY(b), x, y, z, dk(c, 0.82)); }

function age3(p: Parts, K: BeaconKit, v: number) {
  const f = new Lean(p), WOOL = [RED, 0x2f6a9a, 0x3f8a5a][v], ROOF = [0xc8563c, 0x5a6a80, 0xb06a3a][v], DOOR = [0x2c5a8a, 0xc8563c, 0x8a3a2e][v], ly = LAMP[3], X = TX, Z = TZ;
  shingle(f, -0.58, 0.66, 0.4, 0.32, SAND, 21, 12);
  crag(f, 0.42, 0.1, STONE, [[-0.7, -0.4, 0.11], [0.12, -0.6, 0.12], [-0.6, 0.02, 0.09], [0.2, -0.36, 0.08]]);
  // la tour nue en bas (la chaux, la porte, deux fenêtres), puis le pull : bandes à dents, torsade devant, col roulé
  tower(f, X, Z, T3, 16, () => WHITE); f.cup(0.29, 0.31, 0.06, 16, X, 0.08, Z, 0x8a8478);
  const HEM = 0.62, n = 6, bh = (1.53 - HEM) / n;
  for (let i = 0; i < n; i++) { const y0 = HEM + i * bh, y1 = y0 + bh; f.add(knit(r3(y0) + 0.02 + i * 0.0012, r3(y1) + 0.017 + i * 0.0012, y0, y1 + 0.004, 14, i ? 0.034 : 0), X, 0, Z, i % 2 ? 0xf6ecd6 : WOOL); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 14; k++) { const a = ((k + 0.5) / 14) * PI * 2, y = HEM + (i + (i ? 0.56 : 0.5)) * bh, q = r3(y) + 0.0225 + i * 0.0012, g = at(f, X + Math.sin(a) * q, y, Z + Math.cos(a) * q, a); quad(g.p, g.w(0, -0.03, 0.001), g.w(0.017, 0, 0), g.w(0, 0.03, -0.001), g.w(-0.017, 0, 0), i % 2 ? WOOL : 0xf6ecd6); }
  f.add(new THREE.TorusGeometry(r3(1.52) + 0.012, 0.03, 6, 16).rotateX(PI / 2).scale(1, 1.1, 1), X, 1.525, Z, WOOL); f.add(new THREE.TorusGeometry(r3(HEM) + 0.016, 0.014, 4, 16).rotateX(PI / 2), X, HEM, Z, dk(WOOL, 0.85));
  { const a = 0.1, g = at(f, X + Math.sin(a) * 0.243, 0.1, Z + Math.cos(a) * 0.243, a); g.shell('d', 0.15, 0.2, 0.05, 0, 0, 0, dk(WHITE, 0.92)); g.plate(0.092, 0.15, 0.01, 0, 0.005, 0.028, DOOR); g.gable(0.05, 0.05, 0.18, 0, 0.2, 0, ROOF); g.plate(0.014, 0.014, 0.01, 0.028, 0.07, 0.036, GOLD); g.box(0.17, 0.05, 0.09, 0, -0.05, 0.07, 0xb8b0a2); g.box(0.2, 0.025, 0.08, 0, -0.1, 0.13, 0xa8a092); }
  for (const [a, y] of [[0.95, 0.42], [2.4, 0.36], [5.2, 0.44], [3.8, 0.3]]) { const r = r3(y + 0.04), g = at(f, X + Math.sin(a) * r, y, Z + Math.cos(a) * r, a); g.plate(0.062, 0.09, 0.012, 0, -0.01, 0, dk(DOOR, 0.9)); g.plate(0.042, 0.066, 0.008, 0, 0.002, 0.008, LIT, true); }
  // la galerie de fonte, la lanterne et sa lentille, le bonnet à pompon
  f.cyl(0.2, 0.15, 0.035, 14, X, 1.555, Z, DARK); roundRail(f, X, 1.59, Z, 0.19, 0.07, 10, DARK);
  f.cup(0.1, 0.105, 0.03, 10, X, 1.59, Z, DARK); f.wall(0.09, 0.09, 0.165, 10, X, 1.615, Z, 0xfff0c8, true); for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; f.shell('tb', 0.009, 0.17, 0.009, X + Math.sin(a) * 0.093, 1.612, Z + Math.cos(a) * 0.093, DARK, false, 0, a); } for (const y of [1.655, 1.725]) f.add(new THREE.TorusGeometry(0.093, 0.005, 3, 10).rotateX(PI / 2), X, y, Z, GOLD);
  f.add(new THREE.TorusGeometry(0.112, 0.026, 5, 14).rotateX(PI / 2), X, 1.795, Z, 0xf6ecd6); for (const [y, h, a, b, c] of [[1.8, 0.065, 0.118, 0.1, 0], [1.865, 0.05, 0.1, 0.062, 1], [1.915, 0.03, 0.062, 0.012, 0]]) f.wall(b, a, h, 12, X, y, Z, c ? 0xf6ecd6 : WOOL); f.ball(0.052, X, 1.98, Z, 0xfbf6ea, false, 1, 1, 1, 1);
  K.beam(X, ly, Z, 0xfff0c8, 0.085);
  // la grand-mère, dans son fauteuil pendu à la galerie, et ses aiguilles plus longues qu'elle
  const ca = 0.98, cx = X + Math.sin(ca) * 0.335, cz = Z + Math.cos(ca) * 0.335, piv = f.w(cx, 1.62, cz), CY = 0.43;
  { const g0 = f.on(K.sway(piv, [Math.cos(ca), 0, -Math.sin(ca)], 0.022, 0.35), piv), g = at(g0, cx, CY, cz, ca - 1.2, 1.22);
    for (const s of [-1, 1]) { g.tube([s * 0.055, 0.02, 0.045], [0, 0.42, 0], 0.0035, ROPE, false, 3); g.tube([s * 0.055, 0.15, -0.04], [0, 0.42, 0], 0.0035, ROPE, false, 3); g.box(0.012, 0.012, 0.13, s * 0.06, 0.05, 0.005, C.wood); g.shell('tb', 0.01, 0.05, 0.01, s * 0.06, 0, 0.055, C.darkwood); } g.tube([0, 0.42, 0], [0, 0.975, 0], 0.004, ROPE, false, 4);
    g.box(0.13, 0.014, 0.12, 0, 0, 0, C.wood); g.shell('b', 0.12, 0.15, 0.014, 0, 0.012, -0.055, 0x9a6a44); const o = folk(still(K), g, 0, 0, 0, 0x7a5a9a, { sit: true, y: 0.02, skirt: 0x5a4478, hair: 0xe8e4dc, L: [-0.035, 0.085, 0.066], R: [0.035, 0.085, 0.066] }); o.ball(0.018, 0, 0.142, -0.016, 0xe8e4dc); o.shell('b', 0.064, 0.022, 0.044, 0, 0.082, -0.002, 0xf0d8a0); o.plate(0.03, 0.007, 0.003, 0, 0.116, 0.017, DARK);
    for (const s of [-1, 1]) { g.tube([s * 0.09, 0.05, 0.1], [-s * 0.075, 0.2, 0.05], 0.0055, 0xe8c890, false, 5); g.ball(0.011, s * 0.09, 0.05, 0.1, GOLD); } g.shell('b', 0.07, 0.05, 0.014, 0, 0.07, 0.082, WOOL); }
  // le fil : de l'ouvrage au bas du pull, et jusqu'à la grosse pelote où le chat s'est pris
  const g3 = (a: number, r: number, y: number): V3 => [X + Math.sin(a) * r, y, Z + Math.cos(a) * r];
  f.tube(g3(0.75, 0.215, HEM), g3(0.93, 0.29, 0.52), 0.006, WOOL, false, 4); f.tube(g3(0.98, 0.37, 0.48), [0.24, 0.2, 0.36], 0.0045, WOOL, false, 4);
  wool(f, 0.24, 0.115, 0.36, 0.115, WOOL); cat(f, 0.23, 0.215, 0.35, 0.7, 0x6a6a72); { const L: V3[] = [[0.3, 0.05, 0.45], [0.36, 0.005, 0.54], [0.38, 0.005, 0.63], [0.32, 0.005, 0.7], [0.24, 0.005, 0.69], [0.21, 0.005, 0.62], [0.16, 0.005, 0.58], [0.1, 0.005, 0.64]]; for (let k = 0; k + 1 < L.length; k++) f.tube(L[k], L[k + 1], 0.0048, WOOL, false, 4); }
  // le gardien tient l'écheveau, les moutons attendent leur tour, le dernier est déjà passé
  f.cup(0.035, 0.04, 0.05, 7, 0.05, 0, 0.62, C.wood); { const g = folk(K, f, 0.05, 0.62, 0.55, 0x2c3e5a, { sit: true, y: 0.05, legs: 0x4a4a52, hat: 'cap', hatColor: 0x1e2a3e, beard: [0xf0ece0, 0.035], L: [-0.055, 0.14, 0.07], R: [0.055, 0.14, 0.07] }); g.add(new THREE.TorusGeometry(0.056, 0.012, 4, 8).rotateX(PI / 2), 0, 0.142, 0.07, 0xf6ecd6); }
  f.wall(0.055, 0.045, 0.06, 8, -0.1, 0, 0.7, 0xc89a5c); for (const [x, z, c] of [[-0.12, 0.69, WOOL], [-0.08, 0.72, 0xf6ecd6], [-0.09, 0.67, 0xf6ecd6]] as const) f.ball(0.03, x, 0.065, z, c); for (const s of [-1, 1]) f.tube([-0.1, 0.06, 0.7], [-0.1 + s * 0.05, 0.15, 0.72], 0.004, 0xe8c890, false, 4);
  sheep(f, 0.42, 0.84, 0.25, true); f.shell('b', 0.07, 0.054, 0.052, 0.418, 0.045, 0.842, WOOL, false, 0, 0.25); sheep(f, 0.64, 0.86, 2.7, false); sheep(f, 0.84, 0.78, 2.4, false);
  // le logis de brique sous ses tuiles, sa cheminée, son linge, le banc ; le pavillon et la girouette
  const h = f.sub(0.62, 0.02, -0.12), W = 0xf0e6d2; h.shell('tb', 0.44, 0.2, 0.3, 0, 0, 0, W); h.shell('tb', 0.45, 0.03, 0.31, 0, 0, 0, 0xa8604a); tiledRoof(p, h.X(0, 0), 0.212, h.Z(0, 0), 0.44, 0.3, 0.17, ROOF, W, h.ry, 4);
  h.plate(0.08, 0.14, 0.012, -0.02, 0, 0.152, DOOR); h.box(0.12, 0.02, 0.06, -0.02, 0, 0.18, 0xb8b0a2); for (const x of [-0.14, 0.12]) { h.plate(0.09, 0.09, 0.01, x, 0.07, 0.151, WHITE); h.plate(0.068, 0.07, 0.008, x, 0.08, 0.156, LIT, true); h.plate(0.006, 0.07, 0.004, x, 0.08, 0.161, WHITE); h.box(0.1, 0.022, 0.03, x, 0.045, 0.168, C.darkwood); flowers(h, x, 0.074, 0.17, 4, 0.09, 3 + Math.round(x * 9)); }
  { const s = h.sub(0.222, 0, PI / 2); s.plate(0.08, 0.08, 0.01, 0, 0.075, 0, WHITE); s.plate(0.06, 0.06, 0.008, 0, 0.085, 0.004, LIT, true); }
  h.shell('b', 0.055, 0.2, 0.055, -0.13, 0.26, -0.04, 0xa8604a); h.box(0.068, 0.016, 0.068, -0.13, 0.46, -0.04, 0x8a4a38); K.smoke(h.X(-0.13, -0.04), 0.5, h.Z(-0.13, -0.04), 0); goldVane(h, 0.17, 0.37, 0, 0.8);
  // la corde à linge derrière : rien que des lainages rayés
  for (const x of [0.4, 0.88]) f.box(0.014, 0.2, 0.014, x, 0, -0.5, C.darkwood); f.tube([0.4, 0.195, -0.5], [0.88, 0.195, -0.5], 0.003, ROPE, false, 3); for (const [x, w, a, b] of [[0.48, 0.07, 0.07, 0], [0.6, 0.09, 0.09, 1], [0.73, 0.045, 0.1, 0], [0.81, 0.045, 0.1, 0]]) { for (let k = 0; k < 3; k++) f.box(w, a / 3, 0.008, x, 0.192 - (k + 1) * (a / 3), -0.5, (k + b) % 2 ? 0xf6ecd6 : WOOL); }
  rowboat(f, -0.62, 0.7, 0.3, 0.4, 0x2e3238, 0xc89a68, { mast: 0.32 }); f.box(0.012, 0.12, 0.13, -0.63, 0.2, 0.64, 0xf4eee0); gull(f, -0.36, 0, 0.88, 0.7); gull(f, -0.86, 0, 0.44, 2); gull(f, X - 0.19, 1.665, Z + 0.02, -1.4);
  flagpole(f, 0.84, 0.42, 0.54); for (const [x, z] of [[0.36, -0.75], [0.93, -0.3], [-0.92, -0.62], [-0.2, 0.9]]) tuft(f, x, z, Math.round(x * 10)); boulder(f, -0.36, 0.02, 0.36, 0.05, STONE);
}

// ---------- Époque moderne : le GPS ----------

/** La tour de poutrelles : demi-côté à la hauteur `y` */
const HB = 0.3, HT = 0.115, YA = 0.06, YB = 1.56;
const half4 = (y: number) => HB + ((HT - HB) * (y - YA)) / (YB - YA);
const LV = [YA, 0.52, 0.9, 1.24, YB];
/** Le yacht (la proue vers +x local) : coque blanche à filet, pont de bois, cabine à vitres fumées, passerelle */
function yacht(g: Lean, K: ModelKit, stripe: number) {
  const S: Rib[] = ([[-0.46, 0.13, 0.115, 0.17, 0.07, 0.03], [-0.2, 0.145, 0.12, 0.17, 0.06, 0.005], [0.1, 0.135, 0.1, 0.182, 0.065, 0], [0.32, 0.085, 0.055, 0.2, 0.09, 0.025], [0.48, 0.008, 0.006, 0.225, 0.14, 0.08]] as Rib[]);
  g.add(hullGeo(S, 'side'), 0, 0, 0, WHITE); g.add(hullGeo(S, 'keel'), 0, 0, 0, stripe); g.add(hullGeo(S, 'stern'), 0, 0, 0, WHITE); g.add(hullGeo(S, 'deck', 0.012), 0, 0, 0, 0xc89a68);
  g.add(hullGeo(S.map(([x, a, , t]) => [x, a + 0.002, a + 0.001, t - 0.022, t - 0.042, 0] as Rib), 'side'), 0, 0, 0, stripe);
  g.shell('b', 0.4, 0.085, 0.19, -0.06, 0.16, 0, WHITE); g.shell('tb', 0.36, 0.045, 0.194, -0.05, 0.182, 0, 0x2a3a4a); for (const x of [-0.16, -0.06, 0.04]) g.shell('tbrl', 0.07, 0.034, 0.198, x, 0.187, 0, LIT, true);
  g.add(new THREE.BoxGeometry(0.13, 0.008, 0.17), 0.18, 0.215, 0, 0x2a3a4a, false, -0.6); g.box(0.36, 0.014, 0.21, -0.1, 0.245, 0, WHITE); g.shell('b', 0.09, 0.05, 0.14, 0.02, 0.258, 0, WHITE); g.add(new THREE.BoxGeometry(0.006, 0.05, 0.14), 0.06, 0.325, 0, 0x7ab0c8, false, 0.4);
  for (const s of [-1, 1]) { g.tube([-0.26, 0.258, s * 0.09], [-0.2, 0.37, s * 0.08], 0.006, WHITE, false, 4); for (const x of [0.2, 0.32]) g.tube([x, 0.18, s * (x > 0.3 ? 0.078 : 0.11)], [x + 0.01, 0.25, s * (x > 0.3 ? 0.074 : 0.106)], 0.004, C.metal, false, 3); g.tube([0.2, 0.248, s * 0.106], [0.33, 0.25, s * 0.074], 0.004, C.metal, false, 3); g.tube([0.33, 0.25, s * 0.074], [0.48, 0.285, 0], 0.004, C.metal, false, 3); }
  g.box(0.03, 0.012, 0.17, -0.2, 0.366, 0, WHITE); g.wall(0.003, 0.003, 0.12, 3, -0.2, 0.37, 0.05, DARK); g.ball(0.02, -0.2, 0.392, -0.03, WHITE, false, 1.3, 0.6, 1.3);
  // le capitaine, le nez sur son téléphone
  const c = folk(still(K), g, -0.08, 0, PI / 2, WHITE, { y: 0.259, legs: 0x2a4a7a, hat: 'cap', hatColor: 0x24406a, L: [-0.045, 0.375, 0.04], R: [0.012, 0.375, 0.062] }); c.box(0.02, 0.034, 0.006, 0.012, 0.368, 0.074, DARK); c.box(0.016, 0.028, 0.004, 0.012, 0.371, 0.07, 0x7ae0ff, 'neon');
}
function age4(p: Parts, K: BeaconKit, v: number) {
  const f = new Lean(p), R4 = [0xd2402f, 0xe07a26, 0x2f6fae][v], ROOF = [0x5a6a7a, 0x8a4a3a, 0x4a6a5a][v], STR = [0x24406a, 0x8a2f3a, 0x1e6a6a][v], ly = LAMP[4], X = TX, Z = TZ, ST = 0xd4d8dc;
  shingle(f, -0.6, 0.6, 0.38, 0.37, SAND, 31, 12);
  crag(f, 0.5, 0.05, STONE, [[-0.8, -0.42, 0.1], [0.2, -0.66, 0.1], [0.22, 0.02, 0.07], [-0.5, -0.8, 0.09]]);
  // les quatre pieds rouges et blancs, leurs croisillons, la colonne de l'escalier au milieu
  const P = (i: number, y: number): V3 => { const h = half4(y); return [X + (i === 0 || i === 3 ? -h : h), y, Z + (i < 2 ? h : -h)]; };
  for (let i = 0; i < 4; i++) { f.box(0.1, 0.05, 0.1, P(i, YA)[0], 0.03, P(i, YA)[2], 0xb8b4ac); for (let k = 0; k < 4; k++) { const c = k % 2 ? WHITE : R4, a = LV[k], b = LV[k + 1], j = (i + 1) % 4; f.tube(P(i, a), P(i, b), 0.021 - k * 0.0015, c, false, 4); f.tube(P(i, b), P(j, b), 0.012, c, false, 4); if (k || i !== 0 && i !== 3) { f.tube(P(i, a), P(j, b), 0.0075, c, false, 3); f.tube(P(j, a), P(i, b), 0.0075, c, false, 3); } } }
  f.wall(0.062, 0.072, 1.5, 10, X, 0.05, Z, 0xf2f4f6); for (let k = 0; k < 7; k++) { const a = 0.5 + k * 1.25, y = 0.22 + k * 0.18, r = 0.071; const g = at(f, X + Math.sin(a) * r, y, Z + Math.cos(a) * r, a); g.plate(0.03, 0.07, 0.008, 0, 0, 0, LIT, true); } for (const y of [0.52, 0.9, 1.24]) f.wall(0.078, 0.078, 0.014, 10, X, y, Z, R4);
  for (let k = 0; k < 30; k++) { const a = 0.9 + k * 0.52, y = 0.1 + k * 0.048; f.box(0.03, 0.007, 0.062, X + Math.sin(a) * 0.098, y, Z + Math.cos(a) * 0.098, C.metal, false, 0, a); }
  // la plate-forme, la galerie, la lanterne sous sa coupole, le radar et l'antenne
  f.cyl(0.215, 0.13, 0.05, 12, X, 1.54, Z, WHITE); f.wall(0.217, 0.217, 0.018, 12, X, 1.572, Z, R4); roundRail(f, X, 1.59, Z, 0.206, 0.07, 12, ST, 12);
  f.cup(0.105, 0.115, 0.055, 12, X, 1.59, Z, WHITE); f.wall(0.095, 0.095, 0.16, 12, X, 1.645, Z, 0xfff0c8, true); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; f.shell('tb', 0.007, 0.16, 0.007, X + Math.sin(a) * 0.097, 1.645, Z + Math.cos(a) * 0.097, R4, false, 0, a); }
  f.cyl(0.125, 0.115, 0.02, 12, X, 1.8, Z, R4); f.wall(0.07, 0.118, 0.055, 12, X, 1.82, Z, R4); f.cyl(0.02, 0.07, 0.035, 12, X, 1.875, Z, dk(R4, 1.08)); goldVane(f, X, 1.9, Z, 0.9);
  f.wall(0.004, 0.004, 0.3, 3, X - 0.17, 1.66, Z - 0.1, ST); f.box(0.09, 0.02, 0.014, X + 0.15, 1.7, Z - 0.13, WHITE, false, 0, 0.5); f.wall(0.006, 0.006, 0.05, 4, X + 0.15, 1.655, Z - 0.13, ST); K.beam(X, ly, Z, 0xfff0c8, 0.085);
  // le yacht est entré entre les pieds, la proue en l'air sur le rocher ; son sillon dans les galets
  const YR = 0.86, yx = -0.52, yz = 0.36; for (let k = 0; k < 4; k++) f.add(new THREE.PlaneGeometry(0.17 - k * 0.012, 0.1).rotateX(-PI / 2), yx - 0.2 - k * 0.052, 0.001 + k * 0.0006, yz + 0.24 + k * 0.06, dk(SAND, 0.74 + (k % 2) * 0.08), false, 0, 0, YR - PI / 2);
  tilted(f, yx, 0.045, yz, YR, 0.2, (g) => yacht(g, K, STR)); for (const [x, z, s] of [[-0.38, 0.12, 0.06], [-0.12, 0.2, 0.05], [-0.62, 0.12, 0.05], [-0.2, 0.32, 0.035]]) boulder(f, x, 0.03, z, s, dk(STONE, 0.94));
  // la famille est descendue avec son flamant, le gardien montre la lampe à tour de bras
  for (const [x, z, r, c, k] of [[-0.16, 0.66, 0.4, 0xf28a3c, 1], [-0.06, 0.74, 0.1, 0xf28a3c, 0.72]] as const) { const g = folk(K, at(f, x, 0, z, 0, k), 0, 0, r, 0xf2f0e8, { legs: k < 1 ? 0xe05a7a : 0x3a6a9a, long: k === 1, hair: 0xd8a050, L: [-0.05, 0.12, 0.04], R: [0.05, 0.12, 0.04] }); g.shell('b', 0.064, 0.056, 0.046, 0, 0.08, 0, c); }
  { const g = f.sub(-0.06, 0.74, 0.1); g.add(new THREE.TorusGeometry(0.052, 0.017, 5, 9).rotateX(PI / 2), 0, 0.06, 0, 0xff8ab0); g.tube([0, 0.066, 0.06], [0, 0.135, 0.075], 0.01, 0xff8ab0, false, 4); g.shell('b', 0.018, 0.018, 0.034, 0, 0.13, 0.086, 0xff8ab0); g.shell('b', 0.012, 0.01, 0.016, 0, 0.128, 0.108, DARK); }
  folk(K, f, 0.16, 0.44, -1.0, 0x2c3e5a, { legs: 0x4a4a52, hat: 'cap', hatColor: 0x1e2a3e, beard: [0xf0ece0, 0.035], L: [-0.05, 0.12, 0.05], R: [0.05, 0.22, 0.03], work: { s: 1, amp: 0.45, freq: 1.7, axis: [0, 0, 1] } });
  f.cup(0.02, 0.016, 0.03, 7, 0.26, 0, 0.5, WHITE); ground(f, 0.3, 0.52, 0.05, 0.03, 0x6a4a34, 5, 0.001, 8, 2);
  // le logis moderne : murs blancs, toit d'ardoise et ses panneaux, grande baie, terrasse, parasol et barbecue
  const h = f.sub(0.6, -0.06, -0.12); h.shell('tb', 0.5, 0.21, 0.32, 0, 0, 0, 0xf4f2ec); tiledRoof(p, h.X(0, 0), 0.222, h.Z(0, 0), 0.5, 0.32, 0.12, ROOF, 0xf4f2ec, h.ry, 4, 0.03);
  { const a = Math.atan2(0.12, 0.16); for (const x of [-0.13, 0.03]) { h.add(new THREE.BoxGeometry(0.14, 0.008, 0.13).translate(0, 0.022, 0.095).rotateX(a), x, 0.33, 0, 0x24406a); h.add(new THREE.BoxGeometry(0.004, 0.01, 0.13).translate(0, 0.023, 0.095).rotateX(a), x, 0.33, 0, 0x9ac0e0); } }
  h.plate(0.2, 0.15, 0.01, -0.1, 0.02, 0.16, 0x4a5058); for (const x of [-0.146, -0.054]) h.plate(0.084, 0.136, 0.008, x, 0.026, 0.166, LIT, true); h.plate(0.08, 0.16, 0.012, 0.1, 0, 0.161, STR); h.plate(0.05, 0.05, 0.01, 0.195, 0.1, 0.161, LIT, true); h.shell('b', 0.05, 0.12, 0.05, 0.19, 0.29, -0.06, 0xf4f2ec); h.add(new THREE.CylinderGeometry(0.045, 0.02, 0.016, 8).rotateX(1.1), -0.2, 0.4, -0.05, 0xe4e8ec); h.wall(0.005, 0.005, 0.07, 4, -0.2, 0.33, -0.05, ST);
  { const s = h.sub(0.252, 0, PI / 2); s.plate(0.1, 0.08, 0.008, 0, 0.08, 0, LIT, true); s.plate(0.11, 0.012, 0.014, 0, 0.066, 0, WHITE); } { const s = h.sub(0, -0.162, PI); for (const x of [-0.13, 0.13]) s.plate(0.08, 0.08, 0.008, x, 0.08, 0, LIT, true); }
  h.shell('b', 0.5, 0.014, 0.18, 0, 0, 0.25, 0xc8a070); parasol(at(h, -0.12, 0.014, 0.27), 0, 0, 0.2, 0.12, R4, WHITE); h.cyl(0.04, 0.04, 0.008, 8, -0.12, 0.075, 0.27, WHITE);
  { const g = h.sub(0.07, 0.27, 0.5); g.add(new THREE.BoxGeometry(0.06, 0.008, 0.09), 0, 0.045, 0, R4, false, 0, 0.1); g.add(new THREE.BoxGeometry(0.06, 0.008, 0.08), 0, 0.078, -0.06, R4, false, 0, 1); for (const s of [-1, 1]) g.tube([s * 0.028, 0.014, 0.03], [s * 0.028, 0.06, -0.05], 0.004, C.wood, false, 3); }
  { const x = 0.8, z = 0.38; for (let k = 0; k < 3; k++) f.tube([x + Math.cos(k * 2.1) * 0.035, 0, z + Math.sin(k * 2.1) * 0.035], [x, 0.08, z], 0.004, DARK, false, 3); f.cup(0.045, 0.025, 0.03, 8, x, 0.07, z, DARK); f.cyl(0.038, 0.038, 0.004, 8, x, 0.099, z, 0xff7a3a, true); for (const d of [-0.014, 0.014]) f.box(0.05, 0.008, 0.012, x, 0.104, z + d, 0xb0c0cc); K.smoke(x, 0.13, z, 0); cat(f, x + 0.02, 0, z + 0.12, PI, 0x2e2e34); }
  // la dépanneuse est déjà là, son crochet a l'air bien petit
  { const g = f.sub(0.56, 0.74, PI - 0.25), Y4 = 0xf2b83a; g.shell('b', 0.12, 0.1, 0.13, 0.13, 0.03, 0, Y4); g.shell('b', 0.09, 0.05, 0.12, 0.118, 0.13, 0, Y4); g.shell('tb', 0.092, 0.036, 0.122, 0.12, 0.134, 0, 0x7ab0c8); g.shell('b', 0.22, 0.04, 0.13, -0.05, 0.03, 0, DARK); g.box(0.05, 0.014, 0.08, 0.118, 0.18, 0, 0xffa030, 'neon'); g.tube([0.02, 0.07, 0], [-0.18, 0.2, 0], 0.011, Y4, false, 4); g.tube([-0.18, 0.2, 0], [-0.18, 0.11, 0], 0.003, DARK, false, 3); g.box(0.016, 0.024, 0.01, -0.18, 0.09, 0, C.metal);
    for (const s of [-1, 1]) for (const x of [0.13, -0.09]) { g.add(new THREE.CylinderGeometry(0.032, 0.032, 0.024, 8).rotateX(PI / 2), x, 0.032, s * 0.062, 0x26262a); g.add(new THREE.CircleGeometry(0.016, 6).rotateY(s > 0 ? 0 : PI), x, 0.032, s * 0.0745, C.metal); } for (const s of [-1, 1]) g.box(0.006, 0.02, 0.026, 0.191, 0.06, s * 0.045, 0xfff4d0, true); }
  folk(K, f, 0.3, 0.8, -0.8, 0xf28a3c, { legs: 0x3a5a8a, hat: 'cap', hatColor: 0x3a5a8a, R: [0.018, 0.2, 0.01], L: [-0.055, 0.09, 0.01] });
  flagpole(f, 0.84, -0.6, 0.58, 0xe8ecf0); gull(f, -0.86, 0, 0.42, 1.6); gull(f, X + 0.2, 1.665, Z + 0.06, 1.2); gull(f, -0.88, 0, 0.86, 0.9); for (const [x, z] of [[0.36, -0.7], [0.93, 0.2], [-0.92, -0.62], [0.1, 0.92]]) tuft(f, x, z, Math.round(x * 10)); flowers(f, 0.72, 0.02, -0.4, 5, 0.26, 7);
}

// ---------- Âge futuriste : les deux pêcheurs ----------

const T5: [number, number][] = [[0.05, 0.31], [0.12, 0.3], [0.5, 0.215], [0.95, 0.18], [1.28, 0.2], [1.5, 0.185], [1.62, 0.1], [1.72, 0.09]];
/** Où est sa tête tournée */
const FACE = 0.42;
function age5(p: Parts, K: BeaconKit, v: number) {
  const f = new Lean(p), N5 = [0x5ae0ff, 0xffb84a, 0x8affc0][v], SHELL = 0xf8fafc, JOINT = 0x5a6674, PV = 0x24468a, ly = LAMP[5], X = TX, Z = TZ;
  shingle(f, -0.6, 0.62, 0.38, 0.35, 0xe0d6bc, 41, 11);
  crag(f, 0.4, 0.06, STONE, [[-0.72, -0.4, 0.11], [0.1, -0.64, 0.1], [-0.62, -0.02, 0.08], [0.16, -0.24, 0.07]]);
  // le corps : une tour blanche et ses anneaux de lumière, la porte, les hublots
  tower(f, X, Z, T5, 18, (i) => (i === 0 ? JOINT : i === 6 ? JOINT : SHELL));
  for (const [y, r] of [[0.12, 0.302], [0.72, 0.2], [1.28, 0.204]]) f.add(new THREE.TorusGeometry(r, 0.009, 4, 20).rotateX(PI / 2), X, y, Z, N5, 'neon');
  const b = f.sub(X, Z, FACE);
  { const g = at(b, 0, 0.06, 0.288, 0); g.shell('d', 0.16, 0.22, 0.05, 0, 0, -0.02, SHELL); g.plate(0.11, 0.18, 0.01, 0, 0, 0.006, 0x2a3a4a); g.plate(0.012, 0.18, 0.006, 0, 0, 0.012, N5, 'neon'); g.box(0.18, 0.02, 0.1, 0, -0.03, 0.05, 0xc4ccd4); }
  for (const [y, r, s] of [[0.52, 0.213, 0.026], [0.62, 0.206, 0.026], [0.86, 0.187, 0.03]]) { b.add(new THREE.CylinderGeometry(s + 0.01, s + 0.01, 0.014, 10).rotateX(PI / 2), 0, y, r, JOINT); b.add(new THREE.CircleGeometry(s, 10), 0, y, r + 0.009, LIT, true); }
  // le plastron au blason du village, la tête : la lanterne, deux yeux, la casquette du gardien
  b.box(0.13, 0.13, 0.012, 0, 1.05, 0.192, TEAM_EMBLEM); b.box(0.15, 0.15, 0.01, 0, 1.04, 0.184, JOINT);
  f.cyl(0.155, 0.12, 0.05, 16, X, 1.72, Z, SHELL); f.wall(0.157, 0.157, 0.012, 16, X, 1.752, Z, N5, 'neon'); f.wall(0.148, 0.148, 0.21, 16, X, 1.77, Z, 0xd4f6ff, 'neon');
  for (const s of [-1, 1]) { const g = at(b, Math.sin(s * 0.36) * 0.149, 1.835, Math.cos(s * 0.36) * 0.149, s * 0.36); g.add(new THREE.CircleGeometry(0.026, 10).scale(0.8, 1.25, 1), 0, 0.042, 0.004, 0x1e2c44); g.add(new THREE.CircleGeometry(0.008, 6), 0.007, 0.056, 0.006, WHITE, 'neon'); g.add(new THREE.BoxGeometry(0.046, 0.01, 0.01), 0, 0.096, 0.005, JOINT, false, -s * 0.12); }
  for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.12, g = at(b, Math.sin(a) * 0.15, 1.806 + Math.abs(k - 2) ** 1.6 * 0.006, Math.cos(a) * 0.15, a); g.add(new THREE.BoxGeometry(0.021, 0.009, 0.006), 0, 0, 0, 0x1e2c44, false, (k - 2) * 0.32); }
  f.cyl(0.175, 0.165, 0.035, 16, X, 1.975, Z, 0x24406a); f.wall(0.17, 0.16, 0.06, 16, X, 2.01, Z, 0x2c4c7c); f.cyl(0.12, 0.17, 0.035, 16, X, 2.07, Z, 0x2c4c7c); f.wall(0.164, 0.164, 0.012, 16, X, 2.01, Z, GOLD); b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.014, 12, 1, false, -PI / 2, PI).scale(1, 1, 0.8), 0, 1.982, 0.13, 0x24406a); goldVane(f, X, 2.1, Z, 0.75);
  K.beam(X, ly, Z, 0xbff4ff, 0.1);
  // l'écharpe tricotée de l'autre siècle, ses deux pans
  for (const [y, q, c] of [[1.585, 0.128, RED], [1.62, 0.122, WHITE], [1.655, 0.116, RED]] as const) f.add(new THREE.TorusGeometry(q, 0.024, 4, 14).rotateX(PI / 2), X, y, Z, c);
  for (const [x, n, a] of [[-0.05, 5, 0.1], [-0.105, 4, -0.12]] as const) for (let k = 0; k < n; k++) b.box(0.055, 0.05, 0.016, x - Math.sin(a) * k * 0.05, 1.545 - k * 0.05, 0.142 + Math.min(k, 2) * 0.026, k % 2 ? WHITE : RED, false, a);
  // les ailes solaires dans le dos
  for (const s of [-1, 1]) { const q = (a: V3, c: V3, d: V3, e: V3, col: number, g: Glow = false) => quad(b.p, b.w(...a), b.w(...c), b.w(...d), b.w(...e), col, g, true); b.tube([s * 0.08, 1.25, -0.16], [s * 0.2, 1.3, -0.24], 0.016, JOINT, false, 5);
    for (let k = 0; k < 3; k++) { const x0 = 0.17 + k * 0.125, x1 = x0 + 0.115; q([s * x0, 1.02 + k * 0.05, -0.235 - k * 0.04], [s * x1, 1.06 + k * 0.05, -0.27 - k * 0.04], [s * x1, 1.5 + k * 0.05, -0.27 - k * 0.04], [s * x0, 1.44 + k * 0.05, -0.235 - k * 0.04], k % 2 ? dk(PV, 1.15) : PV); } b.tube([s * 0.17, 1.44, -0.235], [s * 0.535, 1.61, -0.35], 0.008, N5, 'neon', 4); b.tube([s * 0.17, 1.02, -0.235], [s * 0.535, 1.165, -0.35], 0.008, SHELL, false, 4); }
  // les bras : l'un tient la canne, l'autre le parasol au-dessus du vieux gardien
  const arm = (a: V3, e: V3, h: V3) => { b.ball(0.062, ...a, JOINT, false, 1, 1, 1, 1); b.tube(a, e, 0.036, SHELL, false, 8); b.ball(0.045, ...e, JOINT, false, 1, 1, 1, 1); b.tube(e, h, 0.032, SHELL, false, 8); b.ball(0.046, ...h, SHELL, false, 1, 1, 1, 1); b.add(new THREE.TorusGeometry(0.036, 0.007, 3, 8).rotateX(PI / 2), h[0], h[1] + 0.03, h[2], N5, 'neon'); };
  arm([0.205, 1.38, 0], [0.37, 0.94, 0.1], [0.5, 0.74, 0.46]); arm([-0.205, 1.38, 0], [-0.34, 1.02, 0.16], [-0.3, 0.98, 0.46]);
  { const h: V3 = [0.5, 0.74, 0.46], g = at(b, h[0], h[1] - 0.14, h[2], 0); for (let k = 0; k < 8; k++) g.add(new THREE.ConeGeometry(0.27, 0.1, 8, 1, true, (k * PI) / 4, PI / 4), 0, 0.42, 0, k % 2 ? WHITE : RED); g.add(new THREE.ConeGeometry(0.262, 0.094, 8, 1, true).scale(-1, 1, 1), 0, 0.418, 0, 0xe8dcd0); g.wall(0.008, 0.008, 0.44, 5, 0, 0, 0, C.wood); g.ball(0.018, 0, 0.475, 0, RED); g.ball(0.018, 0, 0, 0, C.wood); }
  const tip: V3 = [-0.42, 1.36, 0.98], hand: V3 = [-0.3, 0.98, 0.46]; b.tube([-0.27, 0.9, 0.34], hand, 0.017, 0x8a5a38, false, 5); b.tube(hand, [-0.35, 1.18, 0.7], 0.014, 0xc89a5c, false, 5); b.tube([-0.35, 1.18, 0.7], tip, 0.0095, 0xe0c080, false, 4); b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8).rotateZ(PI / 2), -0.3, 0.95, 0.47, RED);
  // au bout du fil, une botte qui se balance
  { const w = b.w(...tip), q = K.sway(w, [Math.cos(FACE), 0, -Math.sin(FACE)], 0.07, 0.5), g = b.on(q, w), x = tip[0], z = tip[2], o = at(g, x, 0.62, z, 0, 1.35); g.tube(tip, [x, 0.84, z], 0.0045, 0xf0f4f8, false, 3); o.wall(0.04, 0.036, 0.13, 7, 0, 0.032, 0, 0x4a5a3a); o.wall(0.043, 0.043, 0.016, 7, 0, 0.15, 0, 0x7a8a5a); o.shell('', 0.07, 0.045, 0.12, 0, 0.002, 0.03, 0x4a5a3a); o.shell('t', 0.076, 0.014, 0.126, 0, -0.01, 0.03, 0x2a2e24); o.tube([0.03, 0.11, 0.02], [0.055, -0.03, 0.03], 0.007, 0x5a9a5a, false, 3); }
  // le vieux gardien, sa petite canne, son seau plein, son chat, et sa vieille maison qu'il n'a pas quittée
  const kx = b.X(0.5, 0.44), kz = b.Z(0.5, 0.44); { const g = f.sub(kx, kz, 0.1); g.box(0.09, 0.01, 0.08, 0, 0.05, 0, 0x2f6a9a); g.shell('b', 0.09, 0.09, 0.01, 0, 0.05, -0.045, 0x2f6a9a); for (const s of [-1, 1]) g.tube([s * 0.04, 0, 0.04], [s * 0.04, 0.12, -0.05], 0.005, C.wood, false, 4);
    const o = folk(K, g, 0, 0, 0, 0x2c3e5a, { sit: true, y: 0.06, legs: 0x4a4a52, hat: 'cap', hatColor: 0x1e2a3e, beard: [0xf6f2e8, 0.045], L: [-0.02, 0.1, 0.07], R: [0.02, 0.105, 0.08] }); o.tube([0, 0.09, 0.05], [-0.04, 0.24, 0.3], 0.004, C.wood, false, 4); o.tube([-0.04, 0.24, 0.3], [-0.045, 0.02, 0.33], 0.002, 0xf0f4f8, false, 3); o.ball(0.014, -0.045, 0.03, 0.33, RED);
    g.wall(0.042, 0.034, 0.06, 8, 0.12, 0, 0.05, 0x9ab0bc); for (const [x, z, r] of [[0.11, 0.04, 0.3], [0.13, 0.06, -0.3], [0.125, 0.035, 0.1]]) { g.add(new THREE.ConeGeometry(0.013, 0.05, 4), x, 0.075, z, 0x8ab4cc, false, r); g.box(0.026, 0.02, 0.005, x - Math.sin(r) * 0.028, 0.095, z, 0x6a94b0, false, r); } cat(g, 0.2, 0, 0.1, -1.2, 0xd88a3a); }
  { const h = f.sub(0.64, -0.42, -0.3), W = 0xf0e6d2; h.shell('tb', 0.4, 0.18, 0.28, 0, 0, 0, W); tiledRoof(p, h.X(0, 0), 0.192, h.Z(0, 0), 0.4, 0.28, 0.15, [0xc8563c, 0x5a6a80, 0xb06a3a][v], W, h.ry, 4); h.plate(0.075, 0.13, 0.012, 0, 0, 0.141, 0x2c5a8a); for (const x of [-0.13, 0.13]) { h.plate(0.08, 0.08, 0.01, x, 0.06, 0.14, WHITE); h.plate(0.06, 0.06, 0.008, x, 0.07, 0.145, LIT, true); flowers(h, x, 0.05, 0.158, 3, 0.07, 6); } h.shell('b', 0.05, 0.17, 0.05, -0.12, 0.23, -0.03, 0xa8604a); K.smoke(h.X(-0.12, -0.03), 0.44, h.Z(-0.12, -0.03), 0); h.add(new THREE.CylinderGeometry(0.05, 0.02, 0.016, 8).rotateX(1), 0.13, 0.36, 0, 0xe4eaf0); }
  // un robot de jardin arrose les choux, une mouette sur le crâne du géant, le pavillon
  for (const z of [0.02, 0.13]) { f.shell('b', 0.32, 0.016, 0.06, 0.74, 0, z, 0x7a5a3e); for (let k = 0; k < 5; k++) f.ball(0.022, 0.62 + k * 0.062, 0.026, z, k % 2 ? 0x6a9a48 : 0x8ab05a); }
  { const g = f.sub(0.5, 0.08, 1.4); g.ball(0.036, 0, 0.05, 0, SHELL, false, 1, 1, 1, 1); g.ball(0.024, 0, 0.1, 0, SHELL); g.plate(0.03, 0.012, 0.004, 0, 0.096, 0.02, N5, 'neon'); g.wall(0.02, 0.03, 0.02, 6, 0, 0, 0, JOINT); g.tube([0.03, 0.06, 0], [0.03, 0.07, 0.06], 0.006, JOINT, false, 4); g.cup(0.018, 0.016, 0.03, 6, 0.03, 0.055, 0.075, 0x5a9ac8); }
  gull(f, X - 0.1, 2.103, Z + 0.02, 1.1); gull(f, -0.86, 0, 0.44, 1.8); gull(f, -0.3, 0, 0.9, 0.6); rowboat(f, -0.68, 0.72, 0.4, 0.34, 0x2f6a9a, 0xe8e0d0); flagpole(f, 0.84, 0.42, 0.54, SHELL); for (const [x, z] of [[0.36, -0.8], [0.93, -0.12], [-0.92, -0.6], [0.05, 0.9]]) tuft(f, x, z, Math.round(x * 10));
}

// ---------- De loin ----------

function far(q: Parts, age: number, v: number) {
  const f = new Lean(q), X = TX, Z = TZ; ground(f, -0.58, 0.66, 0.4, 0.32, SAND, 11, -0.004, 9, 2.6); f.cup(age === 2 ? 0.49 : 0.42, age === 2 ? 0.57 : 0.5, age === 2 ? Y0 : 0.06, 8, X, 0, Z, STONE);
  const cot = (x: number, z: number, ry: number, w: number, d: number, h: number, rh: number, roof: number) => { const g = f.sub(x, z, ry); g.shell('tb', w, h, d, 0, 0, 0, 0xf0e8d8); g.gable(w + 0.05, rh, d + 0.06, 0, h, 0, roof); g.plate(w * 0.5, h * 0.4, 0.006, 0, h * 0.35, d / 2, LIT, true); };
  if (age === 2) {
    spiral(f, 9, [0xd9c49a, 0xd2c8b4, 0xd8b896][v], dk([0xd9c49a, 0xd2c8b4, 0xd8b896][v], 0.84), 0, false);
    f.wall(0.05, 0.07, 0.17, 6, X, YT, Z, 0xffa84a, true); for (let k = 0; k < 4; k++) { const a = 0.32 + (k * PI) / 2; f.shell('tb', 0.036, 0.23, 0.036, X + Math.sin(a) * 0.125, YT, Z + Math.cos(a) * 0.125, 0xeadfc2); } f.cup(0, 0.18, 0.3, 8, X, YT + 0.22, Z, [0x6a7080, 0x8a5a48, 0x5e7468][v]);
    const d = onRamp(f, 1.235); d.shell('b', 0.17, 0.08, 0.06, 0, 0.03, 0, 0xb4aca2, false, 0.5); d.shell('b', 0.15, 0.06, 0.08, -0.03, 0.12, 0, 0x8a6238, false, 0.5);
    const h = f.sub(0.56, 0.42, -0.22), S = skiff(0.74, 0.44, 0.24), HU = [0x7a4a30, 0x3f5a6a, 0x5a6a42][v]; h.shell('tb', 0.56, 0.15, 0.32, -0.03, 0, 0, 0xcabfa8); h.add(hullGeo(S, 'side').rotateX(PI), 0, 0.37, 0, HU); h.add(hullGeo(S, 'keel').rotateX(PI), 0, 0.37, 0, dk(HU, 1.18)); h.plate(0.08, 0.08, 0.006, -0.14, 0.05, 0.162, LIT, true); f.shell('b', 0.2, 0.12, 0.24, -0.02, 0, 0.62, 0x8a6238);
  } else if (age === 3) {
    const W = [RED, 0x2f6a9a, 0x3f8a5a][v]; f.wall(0.188, 0.265, 0.52, 10, X, 0.1, Z, WHITE); for (let i = 0; i < 6; i++) { const y = 0.62 + i * 0.152; f.wall(r3(y + 0.152) + 0.02, r3(y) + 0.022, 0.152, 10, X, y, Z, i % 2 ? 0xf6ecd6 : W); }
    f.cyl(0.2, 0.15, 0.05, 10, X, 1.54, Z, DARK); f.wall(0.09, 0.09, 0.19, 8, X, 1.6, Z, 0xfff0c8, true); f.wall(0.12, 0.125, 0.04, 9, X, 1.775, Z, 0xf6ecd6); f.wall(0.02, 0.118, 0.13, 9, X, 1.81, Z, W); f.ball(0.052, X, 1.98, Z, 0xfbf6ea);
    f.shell('b', 0.1, 0.17, 0.1, X + 0.28, 0.43, Z + 0.19, 0x7a5a9a); f.ball(0.115, 0.24, 0.115, 0.36, W); cot(0.62, 0.02, -0.12, 0.44, 0.3, 0.2, 0.17, [0xc8563c, 0x5a6a80, 0xb06a3a][v]); for (const [x, z] of [[0.64, 0.86], [0.84, 0.78]]) f.shell('b', 0.12, 0.1, 0.09, x, 0.02, z, 0xf4efe2);
  } else if (age === 4) {
    const R4 = [0xd2402f, 0xe07a26, 0x2f6fae][v], P = (i: number, y: number): V3 => { const h = half4(y); return [X + (i === 0 || i === 3 ? -h : h), y, Z + (i < 2 ? h : -h)]; };
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const c = k % 2 ? WHITE : R4, a = LV[k], b = LV[k + 1]; f.tube(P(i, a), P(i, b), 0.02, c, false, 3); f.tube(P(i, b), P((i + 1) % 4, b), 0.012, c, false, 3); if (k) f.tube(P(i, a), P((i + 1) % 4, b), 0.009, c, false, 3); }
    f.wall(0.062, 0.072, 1.5, 6, X, 0.05, Z, 0xf2f4f6); f.cyl(0.215, 0.13, 0.06, 9, X, 1.54, Z, WHITE); f.wall(0.1, 0.1, 0.2, 8, X, 1.6, Z, 0xfff0c8, true); f.cup(0.03, 0.125, 0.11, 9, X, 1.8, Z, R4);
    tilted(f, -0.52, 0.045, 0.36, 0.86, 0.2, (g) => { const S = [[-0.46, 0.13, 0.115, 0.17, 0.07, 0.03], [0.1, 0.14, 0.1, 0.18, 0.06, 0], [0.48, 0.008, 0.006, 0.225, 0.14, 0.08]] as Rib[]; for (const [t, c] of [['side', WHITE], ['keel', [0x24406a, 0x8a2f3a, 0x1e6a6a][v]], ['deck', 0xc89a68], ['stern', WHITE]] as const) g.add(hullGeo(S, t), 0, 0, 0, c); g.shell('b', 0.38, 0.08, 0.19, -0.07, 0.16, 0, 0x2a3a4a); g.shell('b', 0.38, 0.025, 0.21, -0.09, 0.238, 0, WHITE); }); cot(0.6, -0.06, -0.12, 0.5, 0.32, 0.21, 0.13, [0x5a6a7a, 0x8a4a3a, 0x4a6a5a][v]); f.shell('b', 0.32, 0.12, 0.13, 0.56, 0.02, 0.74, 0xf2b83a, false, 0, -0.25);
  } else {
    const N5 = [0x5ae0ff, 0xffb84a, 0x8affc0][v], b = f.sub(X, Z, FACE); tower(f, X, Z, T5.filter((_, i) => i !== 1 && i !== 7), 9, () => 0xf8fafc); for (const [y, r] of [[0.72, 0.205], [1.27, 0.206]]) f.wall(r, r, 0.024, 9, X, y, Z, N5, 'neon');
    f.wall(0.15, 0.12, 0.17, 9, X, 1.6, Z, 0xf8fafc); f.wall(0.148, 0.148, 0.21, 9, X, 1.77, Z, 0xd4f6ff, 'neon'); f.cup(0.15, 0.172, 0.12, 9, X, 1.98, Z, 0x2c4c7c); for (const s of [-1, 1]) { b.plate(0.04, 0.06, 0.006, s * 0.052, 1.85, 0.142, 0x1e2c44); quad(q, b.w(s * 0.17, 1.02, -0.235), b.w(s * 0.535, 1.165, -0.35), b.w(s * 0.535, 1.61, -0.35), b.w(s * 0.17, 1.44, -0.235), 0x24468a, false, true); }
    for (const [a, e, h] of [[[0.205, 1.38, 0], [0.37, 0.94, 0.1], [0.5, 0.74, 0.46]], [[-0.205, 1.38, 0], [-0.34, 1.02, 0.16], [-0.3, 0.98, 0.46]]] as V3[][]) { b.tube(a, e, 0.045, 0xf8fafc, false, 5); b.tube(e, h, 0.04, 0xf8fafc, false, 5); } b.tube([-0.27, 0.9, 0.34], [-0.42, 1.36, 0.98], 0.012, 0xc89a5c, false, 3);
    const g = at(b, 0.5, 0.6, 0.46, 0); for (let k = 0; k < 8; k++) g.add(new THREE.ConeGeometry(0.27, 0.1, 8, 1, true, (k * PI) / 4, PI / 4), 0, 0.42, 0, k % 2 ? WHITE : RED); g.wall(0.012, 0.012, 0.4, 3, 0, 0, 0, C.wood); f.shell('b', 0.09, 0.17, 0.09, b.X(0.5, 0.44), 0, b.Z(0.5, 0.44), 0x2c3e5a); cot(0.64, -0.42, -0.3, 0.4, 0.28, 0.18, 0.15, [0xc8563c, 0x5a6a80, 0xb06a3a][v]);
  }
}

export function lighthouseModel(p: Parts, age: number, K: BeaconKit, v: number) {
  v %= 3; [age2, age3, age4, age5][Math.min(5, Math.max(2, age)) - 2](p, K, v);
  if (K.far) far(K.far(), Math.min(5, Math.max(2, age)), v);
}
