import * as THREE from 'three';
import type { Parts } from './parts';
import { type ModelKit, type V3, PI, quad } from './frame';
import { Lean, H, dk, neonWord, blob, horse } from './maquette';
import { folk } from './barber';
import { mark } from './police';
import { limb, up, pebble } from './fire';
import { ground, tilted } from './stable';
import { still } from './health';
import { TEAM_EMBLEM, TEAM_FLAG } from './teamPaint';

/**
 * Le cosmodrome (4 × 4) façon maquette (lot 14i, 25 déc. 2026), âge futuriste, de -2 à 2, vers +z.
 * L'arche : sur le grand transbordeur, une arche de bois, quatre fusées sanglées à ses flancs, sa voile dorée. Les bêtes y
 * montent deux par deux, un bocal sur la tête (celui des girafes est très haut). Les deux escargots sont encore loin.
 * Gardés de l'ancien modèle : le pas de tir et sa tour rouge, le grand hall blanc, la salle de contrôle et l'antenne qui suit
 * le ciel. La fusée du jeu se dresse sur le pas de tir (`SPACEPAD`) : rien au-dessus, ni à moins d'une case devant.
 */
/** Place de la fusée sur le pas de tir, dans le repère du modèle (dessus de la dalle) */
export const SPACEPAD: [number, number, number] = [-0.85, 0.13, -0.75];
const [PX, , PZ] = SPACEPAD, WHITE = 0xf2f4f6, STEEL = 0x8a96a2, CONC = 0xc9cdd1, TRACK = 0xb7aa92, INK = 0x24262e, GOLD = 0xf2c23a, WOOD = [0xa8703c, 0x96602f, 0xb87e48], GLASS = 0x86bcd4, WARM = 0xffd890, C_WOOD = 0x8a5a34;

// ---------- L'arche ----------

/** L'arche : son milieu, le dessous de la quille, sa demi-longueur */
const ARK = { x: 0.36, z: 0.3, y: 0.27, l: 0.92 };
/** Coupe de la coque à `u` (-1 l'étrave, 1 la poupe ; l'arche est posée l'étrave à droite) : demi-largeur au bord, quille, bord */
const rim = (u: number): [number, number, number] => { const a = Math.abs(u); return [0.35 * Math.sqrt(Math.max(0, 1 - Math.pow(a, 3.2))) + 0.02, 0.25 * Math.pow(a, 3), 0.42 + 0.27 * Math.pow(a, 2.6)]; };
/** Point de la coque, `t` de la quille (0) au bord (1) */
const skin = (u: number, t: number, s: number): V3 => { const [w, k, g] = rim(u); return [u * ARK.l * (0.9 + 0.1 * t), ARK.y + k + (g - k) * t, s * w * Math.pow(0.12 + 0.88 * t, 0.55)]; };
/** Coque en virures de bois, `n` tranches et `m` virures par bord, le pont, la lisse */
function hull(f: Lean, n: number, m: number, fine: boolean) {
  for (const s of [-1, 1]) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = -1 + (2 * i) / n, b = a + 2 / n, c = dk(WOOD[j % 3], 0.92 + H(i + j * 31, 5) * 0.14), P = [skin(a, j / m, s), skin(b, j / m, s), skin(b, (j + 1) / m, s), skin(a, (j + 1) / m, s)].map((q) => f.w(...q));
    if (s < 0) P.reverse(); quad(f.p, P[0], P[1], P[2], P[3], c, false, j === m - 1);
  }
  for (let i = 0; i < n; i++) {
    const a = -1 + (2 * i) / n, b = a + 2 / n, dy = 0.05, D = (u: number, s: number): V3 => { const q = skin(u, 1, s); return f.w(q[0], q[1] - dy, q[2] * 0.97); };
    quad(f.p, D(a, 1), D(b, 1), D(b, -1), D(a, -1), i % 2 ? 0xd2a468 : 0xc89a5e);
    if (fine) for (const s of [-1, 1]) { f.tube(skin(a, 1, s), skin(b, 1, s), 0.015, 0x7a4a26, false, 4); f.tube(skin(a, 0.62, s), skin(b, 0.62, s), 0.009, 0x7a4a26, false, 3); }
  }
  if (fine) for (const u of [-1, 1]) f.tube(skin(u, 0, 0), [skin(u, 1, 0)[0] + u * 0.05, skin(u, 1, 0)[1] + 0.08, 0], 0.024, 0x7a4a26, false, 5);
}
/** Fusée d'appoint sanglée au flanc de l'arche : fût blanc, coiffe, tuyère */
function booster(f: Lean, x: number, z: number, c: number, fine: boolean) {
  const n = fine ? 9 : 6, y = ARK.y - 0.02; f.wall(0.088, 0.088, 0.62, n, x, y, z, WHITE); f.cone(0.088, 0.17, n, x, y + 0.62, z, c); f.wall(0.042, 0.082, 0.11, n, x, y - 0.11, z, 0x4a4e58);
  if (!fine) return; f.add(new THREE.CircleGeometry(0.07, 8).rotateX(PI / 2), x, y - 0.1, z, 0xffa040, 'neon'); for (const h of [0.08, 0.5]) f.wall(0.091, 0.091, 0.045, n, x, y + h, z, h > 0.3 ? c : INK);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2 + (z > 0 ? PI / 6 : PI / 2); f.box(0.07, 0.1, 0.01, x + Math.cos(a) * 0.11, y, z + Math.sin(a) * 0.11, c, false, 0, -a); }
}
/** La voile gonflée, deux faces, une étoile peinte ; `n` × 3 pans */
function sail(f: Lean, x: number, y: number, z: number, ry: number, w: number, h: number, c: number, n: number) {
  const g = f.sub(x, z, ry), P = (i: number, j: number): V3 => { const u = i / n, v = j / 3; return g.w((u - 0.5) * w * (1 - v * 0.14), y + v * h, Math.sin(u * PI) * Math.sin((0.2 + v * 0.7) * PI) * 0.13); };
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) quad(f.p, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), i % 2 ? c : dk(c, 1.1), false, true);
}
/** L'arche entière dans son repère : coque, cabane, mât et voile, fusées d'appoint, hublots allumés */
function ark(f: Lean, c: number, fine: boolean) {
  const g = f.sub(ARK.x, ARK.z, PI); hull(g, fine ? 12 : 6, fine ? 4 : 2, fine); for (const x of [-0.42, 0.5]) for (const s of [-1, 1]) booster(g, x, s * 0.42, c, fine);
  const y = ARK.y + 0.37; g.shell('b', 0.62, 0.25, 0.36, 0.3, y, 0, 0xc08850); const r = up(g, y + 0.25); r.gable(0.74, 0.2, 0.52, 0.3, 0, 0, fine ? 0xb8503a : 0xa84a36);
  if (!fine) { g.add(new THREE.PlaneGeometry(0.5, 0.1), 0.3, y + 0.14, 0.185, WARM, true); g.wall(0.014, 0.02, 1.0, 4, -0.3, y - 0.02, 0, 0x7a4a26); sail(g, -0.3, y + 0.32, 0.03, 0.62 - PI, 0.62, 0.52, GOLD, 2); return; }
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const q = g.sub(0.09 + k * 0.14, s * 0.181, s < 0 ? PI : 0); q.add(new THREE.CircleGeometry(0.05, 8), 0, y + 0.13, 0.002, 0x7a4a26); q.add(new THREE.CircleGeometry(0.037, 8), 0, y + 0.13, 0.005, WARM, true); }
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) r.add(new THREE.PlaneGeometry(0.73, 0.008).rotateX(-PI / 2), 0.3, 0.02 + k * 0.038, s * (0.252 - k * 0.0495), 0x8a3a2c, false, 0, s * 0.655);
  g.box(0.07, 0.12, 0.07, 0.5, y + 0.33, 0.06, 0x8a5a34);
  // les hublots de la coque, le mât, la vergue, la voile dorée et son étoile
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const u = -0.62 + k * 0.25, q = skin(u, 0.8, s), e = g.sub(q[0], q[2] + s * 0.006, s < 0 ? PI : 0); e.add(new THREE.CircleGeometry(0.034, 8), 0, q[1], 0, 0x6a4020); e.add(new THREE.CircleGeometry(0.024, 8), 0, q[1], 0.003, WARM, true); }
  g.wall(0.014, 0.022, 1.12, 6, -0.3, y - 0.02, 0, 0x7a4a26); { const a = 0.62 - PI, q = g.sub(-0.3, 0.03, a), t = y + 0.88; q.tube([-0.35, t, 0], [0.35, t, 0], 0.012, 0x7a4a26, false, 4); q.tube([-0.33, y + 0.32, 0], [0.33, y + 0.32, 0], 0.01, 0x7a4a26, false, 4); sail(g, -0.3, y + 0.33, 0.03, a, 0.64, 0.54, GOLD, 5); q.add(starShape(0.13), 0, y + 0.61, 0.142, c); q.add(starShape(0.13).rotateY(PI), 0, y + 0.61, 0.08, c); }
  g.box(0.2, 0.11, 0.004, -0.198, y + 0.99, 0, TEAM_FLAG); for (const u of [-0.95, 0.72]) for (const s of [-1, 1]) { const q = skin(u, 1, s * 0.9); g.tube([-0.3, y + 1.02, 0], [q[0], q[1], q[2]], 0.0035, 0x6a5238, false, 3); }
}
function starShape(r: number) { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k * PI) / 5 + PI / 2, q = k % 2 ? r * 0.45 : r; if (k) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ShapeGeometry(s); }

// ---------- Les bêtes ----------

/** Bocal de verre : on n'en dessine que le fond, vu de l'intérieur (la face avant laisse voir la tête), son reflet et son col lumineux */
function bowl(f: Lean, x: number, y: number, z: number, r: number, hue: number, sy = 1) {
  const g = new THREE.SphereGeometry(r, 9, 6).scale(1, sy, 1), ix = Array.from(g.index!.array); for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.deleteAttribute('normal'); g.computeVertexNormals();
  f.add(g, x, y, z, GLASS, 'neon'); f.wall(r * 0.62, r * 0.66, r * 0.16, 8, x, y - r * sy * 0.84, z, hue, 'neon'); f.add(new THREE.PlaneGeometry(r * 0.16, r * 0.6 * sy).rotateY(0.65), x + r * 0.5, y + r * 0.35 * sy, z + r * 0.68, 0xffffff, 'neon', 0.3);
}
type Beast = 'elephant' | 'giraffe' | 'lion' | 'lioness' | 'pig' | 'penguin' | 'rabbit' | 'zebra' | 'croc' | 'sheep' | 'snail';
/** Quatre pattes, le corps, tourné vers +x : longueur, hauteur du ventre, épaisseur, largeur */
function trunk(g: Lean, l: number, leg: number, h: number, w: number, c: number, lw: number, foot = dk(c, 0.7)) {
  g.box(l, h, w, 0, leg, 0, c); for (const a of [-1, 1]) for (const b of [-1, 1]) g.shell('tb', lw, leg, lw, a * (l / 2 - lw * 0.6) + (b > 0 ? 0.008 : -0.008), 0, b * (w / 2 - lw * 0.55), foot);
}
/** Une bête et son bocal, au pied en (x, y, z), tournée vers +x local */
function beast(f0: Lean, x: number, y: number, z: number, ry: number, kind: Beast, hue: number, k = 1) {
  tilted(f0, x, y, z, ry, 0, (q) => {
    const g = q.sub(0, 0, 0, k), eye = (u: number, h: number, d: number) => { for (const s of [-1, 1]) g.box(0.008, 0.01, 0.004, u, h, s * d, INK); };
    if (kind === 'elephant') {
      trunk(g, 0.21, 0.075, 0.13, 0.14, 0x8e97a8, 0.05); g.box(0.09, 0.1, 0.1, 0.135, 0.14, 0, 0x99a2b2); for (const s of [-1, 1]) { g.box(0.05, 0.095, 0.012, 0.1, 0.15, s * 0.062, 0x7e8798, false, 0, s * 0.5); g.tube([0.175, 0.15, s * 0.03], [0.215, 0.14, s * 0.034], 0.006, WHITE, false, 4); }
      limb(g, [0.175, 0.185, 0], [0.205, 0.12, 0], 0.022, 0.017, 0x8e97a8, 5); limb(g, [0.205, 0.125, 0], [0.225, 0.085, 0], 0.017, 0.013, 0x8e97a8, 5); g.tube([-0.105, 0.17, 0], [-0.13, 0.1, 0], 0.006, 0x7e8798, false, 3); eye(0.16, 0.2, 0.05); bowl(g, 0.148, 0.175, 0, 0.115, hue);
    } else if (kind === 'giraffe') {
      trunk(g, 0.15, 0.15, 0.08, 0.075, 0xe8b454, 0.022, 0xd8a444); for (let j = 0; j < 5; j++) for (const s of [-1, 1]) g.box(0.026, 0.024, 0.003, -0.055 + (j % 3) * 0.05 + (j > 2 ? 0.025 : 0), 0.163 + (j > 2 ? 0.034 : 0), s * 0.0385, 0x9a5c28);
      limb(g, [0.055, 0.2, 0], [0.105, 0.47, 0], 0.028, 0.017, 0xe8b454, 5); for (let j = 0; j < 4; j++) for (const s of [-1, 1]) g.box(0.017, 0.022, 0.003, 0.067 + j * 0.0105, 0.255 + j * 0.052, s * (0.024 - j * 0.0018), 0x9a5c28);
      g.box(0.07, 0.032, 0.034, 0.128, 0.455, 0, 0xe8b454); g.box(0.022, 0.02, 0.03, 0.17, 0.455, 0, 0xf4dca8); for (const s of [-1, 1]) { g.box(0.006, 0.026, 0.006, 0.105, 0.485, s * 0.01, 0x7a4a26); g.box(0.006, 0.012, 0.024, 0.098, 0.472, s * 0.026, 0xd8a444); } eye(0.135, 0.47, 0.018); g.tube([-0.075, 0.21, 0], [-0.092, 0.13, 0], 0.005, 0x7a4a26, false, 3);
      bowl(g, 0.105, 0.39, 0, 0.078, hue, 1.9);
    } else if (kind === 'lion' || kind === 'lioness') {
      trunk(g, 0.15, 0.05, 0.06, 0.062, 0xe0a850, 0.024); if (kind === 'lion') { g.ball(0.05, 0.075, 0.115, 0, 0x9a5426, false, 0.8, 1.05, 1, 0); g.box(0.04, 0.042, 0.045, 0.112, 0.094, 0, 0xe8b862); } else { g.box(0.055, 0.048, 0.05, 0.095, 0.09, 0, 0xe8b862); for (const s of [-1, 1]) g.box(0.01, 0.014, 0.014, 0.08, 0.136, s * 0.018, 0xc88a3c); }
      g.box(0.012, 0.014, 0.018, 0.133, 0.1, 0, INK); eye(0.122, 0.12, 0.024); g.tube([-0.075, 0.1, 0], [-0.115, 0.13, 0], 0.005, 0xe0a850, false, 3); g.ball(0.011, -0.118, 0.134, 0, 0x9a5426); bowl(g, 0.095, 0.115, 0, 0.078, hue);
    } else if (kind === 'pig' || kind === 'sheep') {
      const p = kind === 'pig', c = p ? 0xf0a4a8 : 0xf4f0e4; if (p) trunk(g, 0.11, 0.028, 0.06, 0.062, c, 0.02); else { trunk(g, 0.07, 0.04, 0.03, 0.04, c, 0.016, 0x4a4038); g.ball(0.055, 0, 0.082, 0, c, false, 1.15, 0.85, 0.9, 0); }
      g.box(0.045, 0.045, 0.045, 0.07, 0.05, 0, p ? c : 0x5a4a3e); if (p) g.box(0.012, 0.02, 0.026, 0.097, 0.056, 0, 0xd87a84); for (const s of [-1, 1]) g.box(0.012, 0.014, 0.014, 0.062, 0.094, s * 0.018, p ? 0xd87a84 : 0x5a4a3e); eye(0.08, 0.075, 0.022); bowl(g, 0.072, 0.075, 0, 0.056, hue);
    } else if (kind === 'penguin') {
      g.wall(0.02, 0.032, 0.075, 6, 0, 0.008, 0, INK); g.ball(0.024, 0, 0.092, 0, INK); g.box(0.006, 0.055, 0.034, 0.026, 0.014, 0, WHITE); g.box(0.018, 0.008, 0.012, 0.03, 0.09, 0, 0xf2a030); for (const s of [-1, 1]) { g.box(0.03, 0.008, 0.018, 0.012, 0, s * 0.015, 0xf2a030); g.box(0.014, 0.05, 0.006, 0, 0.028, s * 0.034, INK, false, 0, s * 0.2); g.box(0.004, 0.008, 0.008, 0.02, 0.098, s * 0.009, WHITE); } bowl(g, 0, 0.1, 0, 0.044, hue);
    } else if (kind === 'rabbit') {
      g.ball(0.028, -0.008, 0.028, 0, 0xf6f2ea, false, 1.2, 0.95, 0.9, 0); g.ball(0.02, 0.022, 0.056, 0, 0xf6f2ea); for (const s of [-1, 1]) g.box(0.008, 0.042, 0.012, 0.016, 0.068, s * 0.01, 0xf6f2ea, false, 0.15); g.box(0.004, 0.006, 0.026, 0.038, 0.058, 0, INK); g.ball(0.01, -0.042, 0.03, 0, WHITE); bowl(g, 0.02, 0.075, 0, 0.044, hue, 1.15);
    } else if (kind === 'zebra') {
      horse(g, 0xf4f2ee, INK); for (const u of [-0.05, -0.02, 0.01, 0.04]) for (const s of [-1, 1]) g.box(0.011, 0.05, 0.004, u, 0.075, s * 0.031, INK, false, 0.12); bowl(g, 0.115, 0.17, 0, 0.066, hue, 1.1);
    } else if (kind === 'croc') {
      trunk(g, 0.2, 0.016, 0.034, 0.06, 0x5a9a4a, 0.018); g.box(0.08, 0.016, 0.044, 0.14, 0.02, 0, 0x5a9a4a); g.box(0.08, 0.012, 0.04, 0.142, 0.04, 0, 0x6aaa56, false, 0.18); g.box(0.07, 0.006, 0.044, 0.14, 0.036, 0, WHITE); for (const s of [-1, 1]) g.box(0.014, 0.014, 0.012, 0.1, 0.05, s * 0.016, 0xf2e46a); limb(g, [-0.1, 0.034, 0], [-0.23, 0.014, 0.03], 0.026, 0.005, 0x5a9a4a, 5); for (let j = 0; j < 5; j++) g.box(0.014, 0.012, 0.012, -0.08 + j * 0.036, 0.05, 0, 0x3f7a36); bowl(g, 0.14, 0.05, 0, 0.066, hue, 0.8);
    } else {
      g.box(0.1, 0.014, 0.03, 0.006, 0, 0, 0xd8c08a); g.ball(0.036, -0.01, 0.044, 0, 0xc86a3c, false, 1, 1, 0.65, 1); g.add(new THREE.TorusGeometry(0.018, 0.005, 3, 8), -0.01, 0.044, 0.02, 0x8a4022); limb(g, [0.045, 0.01, 0], [0.058, 0.046, 0], 0.012, 0.01, 0xd8c08a, 5); for (const s of [-1, 1]) { g.tube([0.058, 0.046, s * 0.004], [0.066, 0.07, s * 0.012], 0.0025, 0xd8c08a, false, 3); g.ball(0.005, 0.066, 0.072, s * 0.012, INK); } bowl(g, 0.06, 0.056, 0, 0.032, hue);
    }
  });
}

// ---------- Le reste de la base ----------

/** Tour rouge en treillis, `n` étages */
function pylon(f: Lean, x: number, z: number, s: number, h: number, n: number, c: number) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) f.shell('tb', 0.026, h, 0.026, x + (a * s) / 2, 0.118, z + (b * s) / 2, c);
  for (let k = 0; k < n; k++) { const y = 0.118 + (k * h) / n, t = y + h / n, u = k % 2 ? 1 : -1; for (let r = 0; r < 4; r++) { const g = f.sub(x, z, (r * PI) / 2); g.tube([(-u * s) / 2, y, s / 2], [(u * s) / 2, t, s / 2], 0.007, 0xe8e4de, false, 3); g.shell('rlbd', s, 0.014, 0.014, 0, t - 0.01, s / 2, c); } }
}
/** La coupole de l'antenne, creuse, tournée vers le ciel */
function dish(g: Lean, r: number, seg: number) {
  for (const s of [1, -1]) { const q = new THREE.SphereGeometry(r * 1.25, seg, 3, 0, PI * 2, PI * 0.71, PI * 0.29); if (s < 0) { const ix = Array.from(q.index!.array); for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; q.setIndex(ix); q.deleteAttribute('normal'); q.computeVertexNormals(); } g.add(q.translate(0, r * 1.25, 0).rotateX(0.75), 0, 0.02, 0, s < 0 ? 0xe2e8ee : WHITE); }
}
/** Le grand hall blanc, sa porte haute ouverte sur l'atelier allumé */
function hall(f: Lean, hue: number, fine: boolean) {
  const x = 1.24, z = -1.18, w = 1.3, d = 1.3, h = 1.86, t = z + d / 2; f.shell('b', w, h, d, x, 0, z, WHITE); f.shell('b', w + 0.05, 0.06, d + 0.05, x, h, z, 0xc4ccd4);
  f.add(new THREE.PlaneGeometry(0.54, 1.5), x - 0.24, 0.75, t + 0.004, 0xffe0a8, true); f.shell('b', w + 0.012, 0.05, d + 0.012, x, 0.3, z, hue, 'neon'); f.plate(0.44, 0.44, 0.006, x + 0.32, 1.2, t, TEAM_EMBLEM); if (!fine) { f.shell('b', 0.25, 1.1, 0.02, x - 0.24, 0, t, WHITE); f.wall(0, 0.13, 0.26, 4, x - 0.24, 1.1, t - 0.06, hue); return; }
  for (const u of [-0.62, 0.06, 0.62]) f.shell('bd', 0.04, h, 0.03, x + u, 0, t + 0.012, 0xc4ccd4); for (let k = 0; k <= 5; k++) f.shell('b', 0.03, h, 0.04, x + w / 2 + 0.012, 0, z - d / 2 + 0.04 + (k * (d - 0.08)) / 5, 0xc4ccd4); f.shell('bd', 0.68, 0.05, 0.05, x - 0.24, 1.5, t + 0.02, 0xc4ccd4);
  // dedans, l'étage d'une fusée sur ses passerelles jaunes ; les vantaux tirés sur les côtés
  for (const [y, r, c] of [[0, 0.13, WHITE], [0.42, 0.133, INK], [0.5, 0.13, WHITE], [0.86, 0.133, hue], [0.92, 0.13, WHITE]] as [number, number, number][]) f.add(new THREE.CylinderGeometry(r, r, y === 0 || y === 0.5 ? 0.42 : y === 0.92 ? 0.16 : 0.08, 8, 1, true, -PI / 2, PI), x - 0.24, y + (y === 0 || y === 0.5 ? 0.21 : y === 0.92 ? 0.08 : 0.04), t + 0.004, c); f.add(new THREE.ConeGeometry(0.13, 0.26, 8, 1, true, -PI / 2, PI), x - 0.24, 1.21, t + 0.004, hue);
  for (const y of [0.34, 0.8]) for (const s of [-1, 1]) { f.box(0.13, 0.016, 0.1, x - 0.24 + s * 0.2, y, t + 0.05, GOLD); f.shell('b', 0.13, 0.008, 0.006, x - 0.24 + s * 0.2, y + 0.06, t + 0.1, GOLD); } for (let k = 0; k < 3; k++) f.plate(0.4, 0.09, 0.006, x + 0.34, 0.5 + k * 0.2, t, 0xbfe6f4, true);
  for (const [u, v] of [[-0.3, -0.3], [0.25, -0.2]]) { f.shell('b', 0.26, 0.1, 0.2, x + u, h + 0.06, z + v, 0xaab4be); f.add(new THREE.CircleGeometry(0.07, 8).rotateX(-PI / 2), x + u, h + 0.163, z + v, 0x5a646e); } f.tube([x + 0.55, h, z - 0.5], [x + 0.55, h + 0.36, z - 0.5], 0.008, STEEL, false, 4); f.ball(0.02, x + 0.55, h + 0.37, z - 0.5, 0xff4a3a, 'neon');
}
/** La salle de contrôle ronde et vitrée, le compte à rebours ; `fine` : l'antenne est dessinée à part, elle tourne */
function control(f: Lean, hue: number, fine: boolean) {
  const x = -1.42, z = 0.62, n = fine ? 14 : 8; f.wall(0.44, 0.47, 0.2, n, x, 0, z, WHITE); f.wall(0.47, 0.44, 0.17, n, x, 0.2, z, 0xbfe6f4, true); f.cup(0.5, 0.5, 0.05, n, x, 0.37, z, WHITE); if (!fine) return;
  f.wall(0.505, 0.505, 0.014, n, x, 0.385, z, hue, 'neon'); for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * PI * 2; if (Math.sin(a) > -0.5) f.tube([x + Math.sin(a) * 0.445, 0.2, z + Math.cos(a) * 0.445], [x + Math.sin(a) * 0.475, 0.37, z + Math.cos(a) * 0.475], 0.008, WHITE, false, 3); }
  f.cyl(0.13, 0.16, 0.12, 8, x, 0.42, z, STEEL); { const g = f.sub(x + 0.24, z + 0.43, 0.5); g.box(0.34, 0.2, 0.03, 0, 0.44, -0.08, INK); g.shell('', 0.37, 0.018, 0.045, 0, 0.64, -0.08, WHITE); neonWord(g, '10', 0, 0.468, -0.06, 1.8, 0xff7a3a, 0xff7a3a); for (const s of [-1, 1]) g.box(0.014, 0.05, 0.014, s * 0.12, 0.4, -0.08, STEEL); }
  f.shell('bd', 0.12, 0.17, 0.02, x + 0.1, 0, z + 0.45, 0x3a4456); 
}
/** Le pas de tir et sa tour, à leur place d'avant : la dalle à 0,13 du sol, le ciel libre */
function pad(f: Lean, fine: boolean) {
  const y = 0.118, R = PI / 8, oct = (rt: number, rb: number, h: number, y0: number, c: number, cap = false) => f.add(new THREE.CylinderGeometry(rt, rb, h, 8, 1, !cap).rotateY(R).translate(0, h / 2, 0), PX, y0, PZ, c);
  oct(0.68, 0.78, y, 0, CONC, true); if (!fine) return; f.add(new THREE.RingGeometry(0.54, 0.6, 8, 1, PI / 8).rotateX(-PI / 2), PX, y + 0.004, PZ, GOLD); f.add(new THREE.RingGeometry(0.635, 0.655, 16).rotateX(-PI / 2), PX, y + 0.005, PZ, 0xffd060, 'neon'); f.add(new THREE.CircleGeometry(0.22, 12).rotateX(-PI / 2), PX, y + 0.003, PZ, 0x4a4c52);
  for (let k = 0; k < 4; k++) { const a = (k * PI) / 2 + PI / 4; f.shell('b', 0.06, 0.05, 0.06, PX + Math.cos(a) * 0.24, y, PZ + Math.sin(a) * 0.24, 0x5a5e64, false, 0, -a); f.box(0.12, 0.02, 0.05, PX + Math.cos(a) * 0.71, y * 0.5, PZ + Math.sin(a) * 0.71, GOLD, false, 0, -a); }
  // la tranchée des flammes, à gauche
  f.shell('b', 0.5, 0.1, 0.36, PX - 0.76, 0, PZ, 0x5a5e66); f.add(new THREE.PlaneGeometry(0.44, 0.28).rotateX(-PI / 2), PX - 0.78, 0.104, PZ, 0x2a2a30);
}

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), hue = [0x5ae0f0, 0xf07ac0, 0x7af0b0][v], c = [0xd8443a, 0x3a6ad0, 0xf08a2a][v];
  // le sol : la piste des chenilles, du hall à l'arche puis au pas de tir, l'esplanade d'embarquement devant
  ground(f, 0.35, 0.3, 1.5, 0.52, TRACK, 3, -0.006, 22, 5); mark(f, 1.0, -0.35, 0.62, 0.6, TRACK, -0.007); mark(f, PX, -0.05, 0.6, 0.72, TRACK, -0.0075); for (const d of [-0.2, 0.2]) { mark(f, 0.3, 0.3 + d, 2.7, 0.1, 0xa29680, -0.003); mark(f, PX + d, 0.0, 0.1, 0.5, 0xa29680, -0.0035); }
  ground(f, 0.05, 1.62, 1.92, 0.33, CONC, 9, -0.004, 24, 7); for (let k = 0; k < 13; k++) mark(f, -1.72 + k * 0.29, 1.9, 0.17, 0.018, hue, 0, 0, 'neon');
  pad(f, true);
  { const z = PZ - 0.44; pylon(f, PX, z, 0.22, 2.36, 8, c === 0x3a6ad0 ? 0xc8443a : 0xd0483c); for (const [y, l] of [[0.72, 0.24], [1.2, 0.22], [1.68, 0.18]]) { f.box(0.3, 0.014, 0.3, PX, y - 0.03, z, 0x9aa4ae); f.box(0.06, 0.05, l, PX, y, z + 0.12 + l / 2, 0xe4e8ec); f.box(0.064, 0.008, l, PX, y + 0.05, z + 0.12 + l / 2, GOLD); } f.box(0.32, 0.05, 0.32, PX, 2.478, z, WHITE); f.box(0.7, 0.04, 0.04, PX - 0.18, 2.56, z, GOLD); f.box(0.1, 0.08, 0.08, PX + 0.14, 2.53, z, 0x5a5e64); f.tube([PX - 0.48, 2.56, z], [PX - 0.48, 2.3, z], 0.004, INK, false, 3); f.ball(0.026, PX, 2.63, z, 0xff4a3a, 'neon'); }
  for (const [x, z] of [[-1.5, -1.45], [-0.2, -1.45]]) { f.wall(0.008, 0.024, 2.3, 5, x, 0, z, WHITE); f.ball(0.018, x, 2.32, z, 0xff4a3a, 'neon'); }
  // les réservoirs ronds et leurs tuyaux
  for (const [x, b] of [[0.06, 0x3a6ab8], [0.4, c]]) { for (let k = 0; k < 4; k++) { const a = (k * PI) / 2 + PI / 4; f.tube([x + Math.cos(a) * 0.13, 0, -1.72 + Math.sin(a) * 0.13], [x + Math.cos(a) * 0.1, 0.16, -1.72 + Math.sin(a) * 0.1], 0.01, STEEL, false, 4); } f.ball(0.165, x, 0.25, -1.72, WHITE, false, 1, 1, 1, 1); f.wall(0.166, 0.166, 0.026, 12, x, 0.237, -1.72, b); f.tube([x, 0.05, -1.56], [x, 0.05, -1.36 + (b === c ? 0.08 : 0)], 0.016, b, false, 5); f.tube([x, 0.05, -1.36 + (b === c ? 0.08 : 0)], [PX + 0.56, 0.05, -1.36 + (b === c ? 0.08 : 0)], 0.016, b, false, 5); }
  hall(f, hue, true); control(f, hue, true);
  { const piv = f.w(-1.42, 0.54, 0.62), g = f.on(K.turn(piv, [0, 1, 0], 0.02), piv).sub(-1.42, 0.62, 0.4); for (const s of [-1, 1]) g.box(0.03, 0.14, 0.07, s * 0.1, 0.54, 0, STEEL); const q = up(g, 0.64); dish(q, 0.36, 12); for (let k = 0; k < 3; k++) { const a = (k * PI * 2) / 3; q.tube([Math.sin(a) * 0.26, 0.17 + Math.cos(a) * -0.19 + 0.06, 0.05 + Math.cos(a) * 0.19], [0, 0.32, 0.3], 0.007, STEEL, false, 3); } q.ball(0.028, 0, 0.32, 0.3, hue, 'neon'); }
  // le transbordeur : quatre chenilles, le plateau, ses vérins ; dessus, l'arche
  for (const x of [-0.62, 0.62]) for (const s of [-1, 1]) { const g = f.sub(ARK.x + x, ARK.z + s * 0.2); g.shell('b', 0.4, 0.1, 0.14, 0, 0.012, 0, 0x4a4e56); g.box(0.28, 0.135, 0.13, 0, 0, 0, 0x4a4e56); for (const u of [-0.12, 0, 0.12]) g.plate(0.07, 0.07, 0.004, u, 0.03, s * 0.0705, GOLD, false, 0, s < 0 ? PI : 0); }
  f.box(1.62, 0.06, 0.56, ARK.x, 0.135, ARK.z, 0xe4e8ec); for (const s of [-1, 1]) f.shell('bt', 1.63, 0.03, 0.01, ARK.x, 0.15, ARK.z + s * 0.28, c); for (const x of [-0.56, -0.2, 0.2, 0.56]) f.shell('b', 0.09, x * x > 0.1 ? 0.13 : 0.09, x * x > 0.1 ? 0.2 : 0.3, ARK.x + x, 0.195, ARK.z, 0x7a4a26);
  ark(f, c, true); for (const x of [-0.42, 0.5]) K.smoke(...f.w(ARK.x + x, 0.12, ARK.z + 0.44), 1);
  // la passerelle longue du flanc, du quai au pont ; les bêtes deux par deux
  const A: V3 = [1.42, 0.0, 1.12], B: V3 = [0.42, 0.62, 0.72], at = (t: number, s: number): V3 => { const l = Math.hypot(B[0] - A[0], B[2] - A[2]), nx = (B[2] - A[2]) / l, nz = -(B[0] - A[0]) / l; return [A[0] + (B[0] - A[0]) * t + nx * s, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t + nz * s]; }, yaw = -Math.atan2(B[2] - A[2], B[0] - A[0]);
  { const L = Math.hypot(B[0] - A[0], B[2] - A[2]); for (let k = 0; k < 12; k++) { const [x, y, z] = at((k + 0.5) / 12, 0); f.box((L / 12) * 1.08, 0.014, 0.25, x, y - 0.014, z, WOOD[k % 3], false, 0.555, yaw); } for (const s of [-1, 1]) { f.tube(at(0, s * 0.13), at(1, s * 0.13), 0.013, 0x7a4a26, false, 4); for (const t of [0.45, 0.8]) { const q = at(t, s * 0.12); f.tube([q[0], 0, q[2]], q, 0.013, 0x7a4a26, false, 4); } } f.box(0.2, 0.014, 0.4, 0.32, 0.61, 0.62, WOOD[0], false, 0, yaw); }
  const go = (t: number, s: number, kind: Beast, k = 1) => { const q = at(t, s); beast(f, q[0], q[1], q[2], yaw, kind, hue, k); };
  go(0.86, 0.055, 'giraffe', 1.1); go(0.62, -0.05, 'giraffe', 1.15); go(0.36, 0.055, 'pig', 1.25); go(0.24, -0.055, 'pig', 1.25);
  const q = (x: number, z: number, ry: number, kind: Beast, k = 1) => beast(f, x, 0, z, ry, kind, hue, k); q(1.66, 1.3, 2.3, 'elephant', 1.3); q(1.42, 1.62, 0.9, 'elephant', 1.3); q(1.02, 1.5, 0.12, 'lion', 1.4); q(1.0, 1.74, 0.05, 'lioness', 1.35); q(0.66, 1.5, 0.1, 'zebra', 1.15); q(0.6, 1.74, 0, 'zebra', 1.15); q(0.24, 1.52, 0.1, 'croc', 1.3); q(0.18, 1.74, -0.05, 'croc', 1.3); q(-0.18, 1.52, 0, 'penguin', 1.4); q(-0.2, 1.7, 0.1, 'penguin', 1.4); q(-0.4, 1.53, 0, 'sheep', 1.4); q(-0.42, 1.73, 0, 'sheep', 1.4); q(-0.7, 1.54, 0.1, 'rabbit', 1.6); q(-0.72, 1.7, -0.1, 'rabbit', 1.6);
  // encore loin, les deux escargots, leur traînée luisante, une toute petite valise
  q(-1.42, 1.56, 0.05, 'snail', 1.7); q(-1.5, 1.74, -0.04, 'snail', 1.7); mark(f, -1.68, 1.57, 0.36, 0.035, 0xe4f4f8, 0.001); mark(f, -1.74, 1.735, 0.32, 0.035, 0xe4f4f8, 0.001); f.shell('b', 0.05, 0.034, 0.02, -1.515, 0.128, 1.56, 0xd8443a);
  // le vieux capitaine coche sa liste au pied de la passerelle ; derrière les éléphants, quelqu'un tient la pelle ; l'équipage du hall
  { const g = folk(S, f, 0.86, 1.22, 0.9, 0x8a5a3a, { skirt: 0x7a4c30, hair: 0xf4f2ee, beard: [0xf4f2ee, 0.075, 0.036], long: true, L: [-0.02, 0.13, 0.055], R: [0.03, 0.15, 0.06] }); bowl(g, 0, 0.17, 0, 0.055, hue); g.box(0.05, 0.12, 0.004, -0.014, 0.04, 0.068, WHITE); for (let k = 0; k < 4; k++) g.box(0.032, 0.006, 0.002, -0.014, 0.06 + k * 0.022, 0.072, INK); }
  { const g = folk(S, f, 1.74, 1.74, -2.4, 0xf0a030, { hat: 'cap', hatColor: 0xf0a030, L: [-0.03, 0.12, 0.05], R: [0.03, 0.09, 0.06] }); g.tube([-0.04, 0.17, 0.045], [0.05, 0.02, 0.1], 0.005, C_WOOD, false, 4); g.box(0.05, 0.03, 0.008, 0.055, 0.0, 0.106, STEEL, false, 0, 0.3); pebble(f, 1.6, 0.016, 1.66, 0.026, 0x6a4a2a); pebble(f, 1.63, 0.012, 1.69, 0.018, 0x7a5632); }
  for (const [x, z, a] of [[0.72, -0.44, 0.4], [1.52, -0.42, -0.5]]) { const g = folk(S, f, x, z, a, WHITE, { legs: WHITE, hat: 'helmet', hatColor: GOLD, L: [-0.05, 0.1, 0.04], R: [0.05, 0.2, 0.03] }); g.shell('b', 0.036, 0.05, 0.022, 0, 0.085, -0.03, c); }
  // la colombe tourne autour du mât, son rameau au bec, son bocal sur la tête
  { const o: V3 = [ARK.x + 0.3, 1.36, ARK.z], piv = f.w(...o), g = f.on(K.turn(piv, [0, 1, 0], 0.07), piv).sub(o[0], o[2], 0.8), d = up(g.sub(0, 0.56), 1.3); d.box(0.09, 0.034, 0.034, 0, 0, 0, WHITE); d.ball(0.024, 0.055, 0.03, 0, WHITE); d.box(0.016, 0.006, 0.008, 0.082, 0.026, 0, GOLD); d.box(0.05, 0.006, 0.03, -0.06, 0.02, 0, WHITE); for (const s of [-1, 1]) d.add(new THREE.BoxGeometry(0.055, 0.006, 0.12).translate(0, 0, s * 0.06), 0, 0.03, s * 0.012, 0xffffff, false, 0, -s * 0.45); d.tube([0.09, 0.027, -0.025], [0.09, 0.025, 0.03], 0.003, 0x5a9a3a, false, 3); for (const s of [-1, 0, 1]) d.box(0.018, 0.004, 0.012, 0.096, 0.024, s * 0.022, 0x6ab04a); bowl(d, 0.058, 0.035, 0, 0.044, hue); }
}

function far5(p: Parts, v: number) {
  const q = new Lean(p), hue = [0x5ae0f0, 0xf07ac0, 0x7af0b0][v], c = [0xd8443a, 0x3a6ad0, 0xf08a2a][v];
  ground(q, 0.35, 0.3, 1.5, 0.52, TRACK, 3, -0.006, 12, 5); ground(q, 0.05, 1.62, 1.92, 0.33, CONC, 9, -0.004, 12, 7); pad(q, false); { const z = PZ - 0.44; for (const a of [-1, 1]) for (const b of [-1, 1]) q.shell('b', 0.04, 2.36, 0.04, PX + a * 0.11, 0.118, z + b * 0.11, 0xd0483c); for (let k = 1; k < 8; k++) q.shell('tb', 0.26, 0.05, 0.26, PX, 0.118 + k * 0.295, z, k % 2 ? 0xe8e4de : 0xd0483c); q.box(0.7, 0.05, 0.05, PX - 0.18, 2.52, z, GOLD); }
  hall(q, hue, false); control(q, hue, false); for (const x of [0.06, 0.4]) q.ball(0.165, x, 0.25, -1.72, WHITE); q.box(1.62, 0.2, 0.5, ARK.x, 0, ARK.z, 0x5a5e66); ark(q, c, false);
  const A: V3 = [1.42, 0, 1.12], B: V3 = [0.42, 0.62, 0.72]; for (const s of [-1, 1]) q.tube([A[0], A[1], A[2] + s * 0.07], [B[0], B[1], B[2] + s * 0.07], 0.06, WOOD[0], false, 4); for (const t of [0.86, 0.62]) q.box(0.07, 0.42, 0.07, A[0] + (B[0] - A[0]) * t, 0.62 * t, A[2] + (B[2] - A[2]) * t, 0xe8b454);
  for (const [x, z] of [[1.66, 1.3], [1.42, 1.62]]) { q.shell('b', 0.24, 0.24, 0.2, x, 0.04, z, 0x8e97a8); q.ball(0.13, x + 0.1, 0.25, z, GLASS); } ([[1.0, 1.5, 0xe0a850], [1.0, 1.74, 0xe0a850], [0.62, 1.5, WHITE], [0.6, 1.74, WHITE], [0.2, 1.52, 0x5a9a4a], [0.2, 1.74, 0x5a9a4a], [-0.2, 1.6, INK], [-0.42, 1.62, WHITE]] as V3[]).forEach(([x, z, k]) => blob(q, x, z, 0.05, k));
}

export function spaceportModel(p: Parts, K: ModelKit, v: number) { const w = v % 3, q = K.far?.(); age5(p, K, w); if (q) far5(q, w); }
