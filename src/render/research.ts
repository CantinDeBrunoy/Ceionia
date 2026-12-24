import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, quad } from './frame';
import { Lean, C, H, dk, blob } from './maquette';
import { mark, tree } from './police';
import { limb, up } from './fire';
import { folk, type FolkO } from './barber';
import { tilted } from './stable';
import { still } from './health';

/**
 * Le laboratoire quantique (2 × 2), âge futuriste, façon maquette (chantier des bâtiments détaillés, lot 4, 24 déc. 2026), de -1
 * à 1, façade vers +z. Une petite planète posée sur sa tour : la sphère de verre où pend l'ordinateur quantique, un lustre d'or,
 * et tout autour l'anneau blanc penché comme celui de Saturne, où les chercheurs vivent (arbres, piste de course, hamac).
 * Dessous, on essaie sur soi le matériel des grandes expéditions : le blizzard de poche, le crocodile robot, la pesée des
 * bagages, la centrifugeuse, le parachute, les scaphandres au portemanteau.
 */
const WHITE = 0xf4f6f8, PEARL = 0xdfe4ea, DARK = 0x2a3038, STEEL = 0xaab4c0, GLASS = 0xc4e8f0, LIT = 0xffe2a0, GOLD = 0xe8b23a, COAT = 0xf2f4f6, KHAKI = 0xc8a868, SNOW = 0xffffff, NEON = 0x36e0f0;
const TINTS = [0xff8a3a, 0x9a72f0, 0x2ec4a0];
/** Sphère : centre et rayon ; anneau : rayons, pente et sens de la pente (le bord de devant, à droite, est le plus bas) */
const SY = 1.24, SR = 0.37, R0 = 0.47, R1 = 0.73, TILT = 0.17, HEAD = 2.0;

/** Explorateur : casque colonial, short et sac à dos */
const explorer = (K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO = {}, pack = 0xb8622e): Lean => {
  const g = folk(K, f, x, z, ry, KHAKI, { legs: 0x9a7a4a, hat: 'brim', hatColor: 0xe8dcc0, ...o }), t = (o.y ?? 0) + (o.sit ? 0.012 : 0.07); if (pack) g.shell('f', 0.044, 0.056, 0.026, 0, t + 0.004, -0.03, pack); return g;
};
/** Chercheur en blouse blanche */
const savant = (K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO = {}): Lean => {
  const g = folk(K, f, x, z, ry, COAT, { legs: 0x4a5464, ...o }), t = (o.y ?? 0) + (o.sit ? 0.012 : 0.07); if (!o.sit) g.shell('tb', 0.06, 0.04, 0.041, 0, t - 0.03, 0, COAT); return g;
};
/** Chat assis : le corps, la tête, les oreilles, la queue */
function cat(f: Lean, x: number, y: number, z: number, ry: number, c: number, glow: 'neon' | false = false) {
  const g = up(f, y).sub(x, z, ry); g.shell('b', 0.034, 0.05, 0.042, 0, 0, 0, c, glow, 0); g.box(0.034, 0.03, 0.03, 0, 0.046, 0.016, c, glow); for (const s of [-1, 1]) { g.wall(0, 0.008, 0.016, 3, s * 0.011, 0.074, 0.014, c, glow); if (!glow) g.plate(0.005, 0.006, 0.004, s * 0.008, 0.06, 0.03, 0x8af0a0, 'neon'); } g.tube([0, 0.006, -0.02], [0.034, 0.012, -0.034], 0.006, c, glow, 3); g.tube([0.034, 0.012, -0.034], [0.044, 0.04, -0.03], 0.005, c, glow, 3);
}
/** Vitre courbe vue du dedans : seule la moitié du fond se dessine, et l'on voit à travers celle de devant */
const inside = (g: THREE.BufferGeometry) => g.scale(-1, 1, 1);

/** L'ordinateur quantique : des plateaux d'or de plus en plus petits, pendus les uns sous les autres, et leurs cuivres */
function lustre(f: Lean, y: number, seg: number, full: boolean) {
  const T: [number, number][] = [[0.17, 0], [0.13, 0.125], [0.092, 0.24], [0.056, 0.34]];
  T.forEach(([r, d], i) => {
    f.cyl(r, r, 0.012, seg, 0, y - d, 0, i % 2 ? 0xfff0c4 : 0xffc84a, true); if (!i) return; const [pr, pd] = T[i - 1], n = full ? 6 : 3;
    for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2 + i * 0.6; f.tube([Math.sin(a) * pr * 0.86, y - pd, Math.cos(a) * pr * 0.86], [Math.sin(a + (full ? 0.5 : 0)) * r * 0.85, y - d + 0.012, Math.cos(a + (full ? 0.5 : 0)) * r * 0.85], 0.0055, [0xe8743a, 0xffe08a, 0xc8d4e0][k % 3], false, 3); }
  });
  f.wall(0.03, 0.02, 0.055, 6, 0, y - 0.4, 0, NEON, 'neon'); f.wall(0.012, 0.012, 0.075, 5, 0, y + 0.012, 0, 0xffc84a);
}
/** L'anneau habité, dans son repère penché : pont, bandeau vitré, dessous ; `n` pans */
function ring(g: Lean, n: number, tint: number, full: boolean) {
  const D = 0.05; g.add(new THREE.RingGeometry(R0, R1 + 0.013, n).rotateX(-PI / 2), 0, D + 0.001, 0, WHITE); g.wall(R1 + 0.012, R1 + 0.012, 0.018, n, 0, D - 0.016, 0, tint); g.wall(R1, R1, 0.045, n, 0, D - 0.06, 0, LIT, true); g.wall(R1, R1, 0.046, n / 2, 0, D - 0.061, 0, DARK); g.wall(R1 + 0.008, R1 - 0.1, 0.055, n, 0, D - 0.115, 0, WHITE);
  g.add(inside(new THREE.CylinderGeometry(R0, R0 + 0.06, 0.11, n, 1, true)), 0, D - 0.055, 0, PEARL); g.add(new THREE.RingGeometry(R0 + 0.06, R1 - 0.1, n).rotateX(PI / 2), 0, D - 0.112, 0, dk(PEARL, 0.8));
  g.add(new THREE.RingGeometry(R0 + 0.004, R0 + 0.016, n).rotateX(-PI / 2), 0, D + 0.002, 0, NEON, 'neon'); g.add(new THREE.RingGeometry(R1 - 0.075, R1 - 0.025, n).rotateX(-PI / 2), 0, D + 0.002, 0, tint);
  for (const [a, l] of [[0.35, 0.9], [2.45, 1.15], [4.3, 0.95]]) g.add(new THREE.RingGeometry(R0 + 0.035, R1 - 0.09, full ? 6 : 3, 1, a, l).rotateX(-PI / 2), 0, D + 0.003, 0, 0x86c266);
  if (full) for (let k = 0; k < 12; k++) { const a = (k * PI) / 6, h = g.sub(Math.sin(a) * R1, Math.cos(a) * R1, a); h.plate(0.018, 0.045, 0.012, 0, D - 0.06, 0.002, WHITE); }
}
/** Point du pont, en coordonnées du modèle, pour l'angle `a` (repère de l'anneau) et le rayon `r` */
function deck(a: number, r: number, y = 0): V3 {
  const v = new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r).applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, HEAD, TILT, 'YXZ'))); return [v.x, v.y + SY - 0.02, v.z];
}

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), tint = TINTS[v], S = still(K);
  // la dalle, les pistes d'essai cernées de lumière, l'allée
  f.box(1.92, 0.006, 1.92, 0, -0.008, 0, 0xa8b6ca); for (let k = 0; k < 6; k++) f.box(0.004, 0.003, 1.9, -0.8 + k * 0.32, -0.003, 0, 0x90a0b6); mark(f, 0, 0.68, 0.2, 0.54, 0xe8ecf0, 0.0);
  for (const s of [-1, 1]) f.box(0.006, 0.004, 0.52, s * 0.104, 0, 0.68, tint, 'neon');
  // la tour, son ascenseur, la coupe qui porte la sphère, les bras qui tiennent l'anneau
  f.wall(0.12, 0.27, 0.36, 12, 0, 0, 0, WHITE); f.wall(0.12, 0.12, 0.34, 12, 0, 0.36, 0, WHITE); f.wall(0.27, 0.12, 0.17, 12, 0, 0.7, 0, WHITE); f.wall(0.278, 0.278, 0.014, 12, 0, 0.866, 0, tint, 'neon'); for (const y of [0.36, 0.53, 0.7]) f.wall(0.125, 0.125, 0.012, 12, 0, y, 0, NEON, 'neon');
  for (const [a, w] of [[0, 0.075], [2.1, 0.05], [-2.1, 0.05]]) { const g = f.sub(Math.sin(a) * 0.113, Math.cos(a) * 0.113, a); g.plate(w, 0.3, 0.012, 0, 0.38, 0, GLASS, true); g.plate(w * 0.7, 0.07, 0.02, 0, 0.44 + (a ? 0.12 : 0), 0, DARK); }
  for (const a of [0, PI]) { const g = f.sub(Math.sin(a) * 0.235, Math.cos(a) * 0.235, a); g.box(0.15, 0.15, 0.05, 0, 0, 0.01, WHITE); g.plate(0.1, 0.12, 0.004, 0, 0, 0.036, LIT, true); g.plate(0.004, 0.12, 0.006, 0, 0, 0.036, DARK); g.box(0.18, 0.014, 0.1, 0, 0.15, 0.03, tint); }
  for (let k = 0; k < 4; k++) { const a = k * (PI / 2) + 0.4, b = deck(a, R0 + 0.12, -0.05); limb(f, [b[0] * 0.27, 0.73, b[2] * 0.27], b, 0.03, 0.018, WHITE, 5); }
  // la sphère : le fond de verre (éteint la nuit, pour que seul le lustre brille), les méridiens, les reflets ; dedans, le lustre d'or et ceux qui le soignent
  f.add(inside(new THREE.SphereGeometry(SR, 14, 8)), 0, SY, 0, GLASS); f.add(new THREE.CircleGeometry(0.262, 12).rotateX(-PI / 2), 0, SY - 0.262, 0, PEARL);
  for (const a of [0.45, 0.45 + PI / 2]) f.add(new THREE.TorusGeometry(SR + 0.004, 0.0055, 3, 16), 0, SY, 0, WHITE, false, 0, 0, a); f.add(new THREE.TorusGeometry(SR + 0.004, 0.0055, 3, 16).rotateX(PI / 2), 0, SY, 0, WHITE);
  for (const [a, w, t, h] of [[1.05, 0.34, 0.75, 0.42], [1.5, 0.1, 0.78, 0.34]]) f.add(new THREE.SphereGeometry(SR + 0.003, 3, 3, a, w, t, h), 0, SY, 0, 0xffffff);
  f.cup(0.05, 0.085, 0.05, 8, 0, SY + SR - 0.02, 0, WHITE); f.cyl(0.006, 0.01, 0.2, 5, 0, SY + SR + 0.03, 0, STEEL); f.ball(0.018, 0, SY + SR + 0.24, 0, tint, 'neon'); lustre(f, SY + 0.25, 9, true);
  { const h = up(f, SY - 0.262), k = 0.86; for (const s of [-1, 1]) { const g = h.sub(0.13, 0.1, 0.5); g.tube([s * 0.024, 0, 0.03], [s * 0.012, 0.2, 0], 0.005, tint, false, 3); g.tube([s * 0.024, 0, -0.03], [s * 0.012, 0.2, 0], 0.005, tint, false, 3); } const q = up(h, 0.115); savant(K, q.sub(0.13, 0.1, 0, k), 0, 0, -2.2, { R: [0.03, 0.17, 0.06], hair: 0xc8743a, work: { s: 1, amp: 0.3, freq: 2.2, axis: [0, 0, 1], tool: (t, a) => { t.tube(a, [a[0], a[1] + 0.05, a[2] + 0.02], 0.003, C.wood, false, 3); t.ball(0.017, a[0], a[1] + 0.06, a[2] + 0.024, 0xf28ac0); } } });
    savant(K, h.sub(-0.14, 0.13, 0, k), 0, 0, 2.0, { L: [-0.03, 0.11, 0.05], R: [0.02, 0.17, 0.05], hair: 0xe8e4dc, bald: true, beard: [0xe8e4dc, 0.03] }); savant(K, h.sub(0.0, 0.2, 0, k), 0, 0, 2.9, { L: [-0.05, 0.19, 0.02], R: [0.05, 0.19, 0.02], hair: 0x2a2a2e }); }
  // l'anneau : la piste, les pelouses et leurs arbres, le hamac, la course contre le robot, le balcon des saluts
  tilted(f, 0, SY - 0.02, 0, HEAD, TILT, (g) => {
    ring(g, 24, tint, true); const D = 0.05, at = (a: number, r: number): [number, number] => [Math.sin(a) * r, Math.cos(a) * r], m = up(g, D);
    for (const [a, r, s] of [[-2.05, 0.56, 0.8], [-1.55, 0.55, 0.62], [0.62, 0.56, 0.85], [1.0, 0.55, 0.65], [2.6, 0.56, 0.8]]) tree(m, ...at(a, r), s, [0x5ea050, 0x7ab458, 0x4f9468][Math.round(a * 10 + 40) % 3]);
    { const [ax, az] = at(-2.05, 0.56), [bx, bz] = at(-1.55, 0.55), mx = (ax + bx) / 2, mz = (az + bz) / 2, y = D + 0.045; g.tube([ax, D + 0.1, az], [ax + (mx - ax) * 0.45, y, az + (mz - az) * 0.45], 0.003, WHITE, false, 3); g.tube([bx, D + 0.1, bz], [bx + (mx - bx) * 0.45, y, bz + (mz - bz) * 0.45], 0.003, WHITE, false, 3); const h = g.sub(mx, mz, Math.atan2(-(bz - az), bx - ax)); h.box(0.15, 0.012, 0.06, 0, y - 0.006, 0, tint); h.shell('b', 0.09, 0.024, 0.045, 0.02, y + 0.006, 0, COAT); h.shell('b', 0.03, 0.03, 0.03, -0.045, y + 0.008, 0, 0xe8b894); h.shell('b', 0.024, 0.01, 0.034, -0.045, y + 0.038, 0, 0xe8dcc0); }
    { const r = R1 - 0.05, a = -1.0, b = a - 0.24; const j = folk(S, m, ...at(a, r), a + PI / 2, tint, { legs: 0xe8b894, step: 0.05, L: [-0.045, 0.12, 0.05], R: [0.045, 0.11, -0.03], hair: 0xd8b060 }); j.box(0.038, 0.008, 0.036, 0, 0.155, 0, WHITE); const [x, z] = at(b, r), w = m.sub(x, z, b + PI / 2); w.ball(0.03, 0, 0.032, 0, WHITE); w.box(0.05, 0.05, 0.036, 0, 0.064, 0, PEARL); w.box(0.036, 0.016, 0.004, 0, 0.086, 0.019, NEON, 'neon'); w.tube([0.02, 0.09, 0], [0.03, 0.12, 0.05], 0.004, STEEL, false, 3); w.cyl(0.012, 0.012, 0.006, 6, 0.03, 0.12, 0.055, GOLD); }
    { const [x, z] = at(-0.35, R1 - 0.03), w = m.sub(x, z, -0.35); w.box(0.2, 0.05, 0.006, 0, 0, 0.026, GLASS); w.box(0.21, 0.006, 0.012, 0, 0.05, 0.026, WHITE); folk(S, w, -0.05, -0.01, 0.1, 0x8a5ac8, { L: [-0.05, 0.2, 0.0], R: [0.02, 0.1, 0.04], hair: 0x2a2a2e }); savant(S, w, 0.05, -0.01, -0.2, { R: [0.06, 0.2, 0.0], L: [-0.02, 0.1, 0.04], hair: 0xc8743a }); }
    { const [x, z] = at(-2.75, 0.62), w = m.sub(x, z, -2.75); for (const s of [-1, 0, 1]) w.tube([0, 0.075, 0], [s * 0.026, 0, s ? 0.018 : -0.026], 0.004, DARK, false, 3); limb(w, [0, 0.07, -0.04], [0, 0.12, 0.05], 0.012, 0.018, WHITE, 6); savant(S, w, 0, -0.085, 0, { L: [-0.02, 0.1, 0.045], R: [0.02, 0.1, 0.045], bald: true }); }
    { const [x, z] = at(1.75, 0.6), w = m.sub(x, z, 1.75); w.cyl(0.075, 0.075, 0.008, 9, 0, 0, 0, 0x4ab8d8); w.add(new THREE.TorusGeometry(0.078, 0.008, 3, 9).rotateX(PI / 2), 0, 0.006, 0, WHITE); w.ball(0.018, 0.0, 0.018, 0.01, 0xe8b894); w.box(0.03, 0.012, 0.03, 0, 0.03, 0.008, tint); }
  });
  // le blizzard de poche : la soufflerie, l'explorateur penché contre le vent, le chercheur accroché au mât, le manchot blasé
  { const x = -0.6, z = 0.56; f.add(new THREE.CircleGeometry(0.33, 9).rotateX(-PI / 2).scale(1, 1, 0.92), x + 0.02, 0.002, z, SNOW); for (const [dx, dz, r] of [[0.2, -0.2, 0.075], [0.28, -0.05, 0.055], [-0.1, 0.27, 0.05], [0.07, -0.26, 0.05]]) f.ball(r, x + dx, 0.004, z + dz, SNOW, false, 1.4, 0.5, 1);
    const fx = -0.9; f.add(new THREE.TorusGeometry(0.135, 0.018, 4, 12).rotateY(PI / 2), fx, 0.175, z, tint); f.add(new THREE.CircleGeometry(0.125, 10).rotateY(PI / 2), fx - 0.024, 0.175, z, DARK); f.box(0.06, 0.05, 0.2, fx, 0, z, DARK); f.box(0.006, 0.006, 0.25, fx + 0.02, 0.17, z, STEEL); { const pv = f.w(fx, 0.175, z), q = f.on(K.turn(pv, [1, 0, 0], 0.9), pv); for (let k = 0; k < 4; k++) q.add(new THREE.BoxGeometry(0.008, 0.1, 0.045).translate(0, 0.06, 0).rotateX((k * PI) / 2), fx, 0.175, z, k % 2 ? WHITE : STEEL); }
    for (let k = 0; k < 12; k++) { const u = H(k, 31), w = H(k, 32) * 2 - 1; f.box(0.026 + H(k, 34) * 0.03, 0.005, 0.005, -0.82 + u * 0.52, 0.05 + H(k, 33) * 0.27, z + w * (0.1 + u * 0.14), 0xffffff); }
    const lean = (q: Parts) => tilted(f.on(q, [0, 0, 0]), x - 0.06, 0, z + 0.02, 0, 0.5, (g) => { const e = folk(S, g, 0, 0, -PI / 2, tint, { legs: DARK, step: 0.04, L: [-0.04, 0.13, 0.06], R: [0.04, 0.1, 0.05] }); e.shell('b', 0.07, 0.066, 0.052, 0, 0.066, 0, tint); e.shell('b', 0.05, 0.05, 0.03, 0, 0.13, -0.012, tint); for (const s of [-1, 1]) e.box(0.01, 0.046, 0.012, s * 0.024, 0.13, 0.008, 0xf0e4d0); }); if (K.fan) K.fan(lean, f.w(x - 0.06, 0, z + 0.02), [0, 0, 1], 0.07, 1.5, 0); else lean(p);
    const mx = -0.52, mz = 0.8; f.cyl(0.008, 0.01, 0.3, 5, mx, 0, mz, 0xd8483a); f.wall(0.0095, 0.0095, 0.05, 5, mx, 0.12, mz, WHITE);
    const flag = (q: Parts) => { const g = f.on(q, [0, 0, 0]), y = 0.235; g.tube([mx, y, mz], [mx + 0.055, y + 0.01, mz], 0.011, COAT, false, 4); g.box(0.034, 0.034, 0.034, mx + 0.062, y + 0.004, mz, 0xe8b894, false, -0.1); g.box(0.034, 0.014, 0.038, mx + 0.066, y + 0.034, mz, 0x8a5a30, false, -0.1); g.box(0.075, 0.038, 0.052, mx + 0.115, y - 0.004, mz, COAT, false, 0.06); for (const s of [-1, 1]) g.tube([mx + 0.15, y + 0.014, mz + s * 0.014], [mx + 0.23, y + 0.03 + s * 0.012, mz + s * 0.02], 0.01, 0x4a5464, false, 4); }; if (K.fan) K.fan(flag, f.w(mx, 0.24, mz), [0, 0, 1], 0.12, 2.6, 0); else flag(p);
    { const g = f.sub(-0.32, 0.66, 0.5); g.ball(0.046, 0, 0.056, 0, 0x2a3038, false, 0.85, 1.25, 0.8); g.ball(0.036, 0, 0.05, 0.016, WHITE, false, 0.8, 1.2, 0.75); g.ball(0.027, 0, 0.118, 0.002, 0x2a3038); g.wall(0, 0.009, 0.026, 4, 0, 0.108, 0.03, 0xf2a03a); for (const s of [-1, 1]) g.box(0.024, 0.008, 0.034, s * 0.016, 0, 0.018, 0xf2a03a); g.box(0.058, 0.014, 0.05, 0, 0.092, 0, tint); g.box(0.05, 0.036, 0.018, 0.07, 0.0, 0.01, 0x9a5a34); g.box(0.02, 0.01, 0.006, 0.07, 0.036, 0.01, DARK); } }
  // le crocodile robot dans son bassin, l'explorateur suspendu à la corde, le technicien aux commandes
  { const x = 0.6, z = 0.5, W = 0.6, D = 0.38; for (const s of [-1, 1]) { f.box(W + 0.05, 0.03, 0.03, x, 0, z + s * (D / 2 + 0.01), 0x9a8a68); f.box(0.03, 0.03, D, x + s * (W / 2 + 0.01), 0, z, 0x9a8a68); } f.box(W, 0.008, D, x, 0.002, z, 0x3f9a86); for (const [dx, dz, s] of [[-0.29, -0.2, 1], [0.3, -0.21, 1.2], [0.31, 0.17, 0.8], [-0.1, -0.21, 0.7]]) for (let k = 0; k < 5; k++) { const a = k * 1.26 + dx * 9; f.tube([x + dx, 0.02, z + dz], [x + dx + Math.sin(a) * 0.05 * s, 0.1 * s + H(k, 9) * 0.05, z + dz + Math.cos(a) * 0.04 * s], 0.0075 * s, k % 2 ? 0x5a9a48 : 0x7ab85a, false, 3); }
    const GR = 0x5a9a5a, croc = (q: Parts) => { const g = f.on(q, [0, 0, 0]).sub(x - 0.02, z + 0.02, 0.18); g.box(0.2, 0.055, 0.09, 0, 0.006, 0, GR); g.box(0.1, 0.04, 0.06, 0.14, 0.004, 0, dk(GR, 0.94)); g.box(0.08, 0.026, 0.034, 0.22, 0.004, 0, dk(GR, 0.88)); for (let k = 0; k < 5; k++) g.wall(0, 0.014, 0.026, 3, -0.07 + k * 0.045, 0.06 - (k > 3 ? 0.018 : 0), 0, dk(GR, 0.75)); g.box(0.15, 0.022, 0.066, -0.165, 0.02, 0, GR, false, 0.0); g.box(0.15, 0.024, 0.066, -0.155, 0.075, 0, GR, false, -0.5); for (const s of [-1, 1]) { g.ball(0.015, -0.1, 0.092, s * 0.03, 0xff5a4a, 'neon'); for (let k = 0; k < 3; k++) { g.wall(0, 0.006, 0.018, 3, -0.225 + k * 0.034, 0.042, s * 0.028, WHITE); } } g.box(0.1, 0.004, 0.055, -0.17, 0.0425, 0, 0xe87a7a); g.box(0.05, 0.004, 0.05, 0.03, 0.062, 0.012, DARK); g.tube([0.02, 0.062, 0.01], [0.05, 0.1, 0.03], 0.003, 0xf2c23a, false, 3); g.tube([0.04, 0.062, 0.0], [0.02, 0.1, 0.03], 0.003, 0xd8483a, false, 3); }; if (K.fan) K.fan(croc, f.w(x + 0.1, 0.01, z), [0, 0, 1], 0.05, 1.1, 0); else croc(p);
    for (const s of [-1, 1]) { f.cyl(0.009, 0.012, 0.42, 5, x + s * 0.3, 0, z + 0.0, C.wood); } f.tube([x - 0.3, 0.41, z], [x - 0.08, 0.37, z], 0.004, 0xe8d8b0, false, 3); f.tube([x - 0.08, 0.37, z], [x + 0.3, 0.41, z], 0.004, 0xe8d8b0, false, 3); const hang = (q: Parts) => { const u = up(f.on(q, [0, 0, 0]), 0.165); explorer(S, u, x - 0.08, z, -PI / 2 + 0.4, { sit: true, L: [-0.014, 0.205, 0.0], R: [0.014, 0.205, 0.0], hair: 0x8a5a30 }); }; if (K.fan) K.fan(hang, f.w(x - 0.08, 0.37, z), [0, 0, 1], 0.22, 0.8, 0); else hang(p);
    const t = savant(K, f, 0.38, 0.84, 1.2, { L: [-0.02, 0.1, 0.05], R: [0.02, 0.1, 0.05], hair: 0x2a2a2e, look: { amp: 0.4, freq: 0.5 } }); t.box(0.05, 0.03, 0.012, 0, 0.095, 0.058, DARK); t.box(0.008, 0.008, 0.004, 0.012, 0.125, 0.056, 0xff5a4a, 'neon'); t.tube([-0.02, 0.12, 0.058], [-0.024, 0.18, 0.058], 0.002, STEEL, false, 3); f.box(0.07, 0.035, 0.04, 0.5, 0, 0.86, 0xd8483a); f.box(0.03, 0.01, 0.008, 0.5, 0.035, 0.86, DARK); }
  // la pesée : tout ce que l'explorateur juge indispensable, l'aiguille dans le rouge, le préposé qui fait non
  { const x = -0.01, z = 0.62; f.box(0.17, 0.022, 0.15, x, 0, z, STEEL); f.box(0.16, 0.006, 0.14, x, 0.022, z, DARK); f.box(0.022, 0.2, 0.022, x - 0.1, 0, z - 0.05, STEEL); { const g = f.sub(x - 0.1, z - 0.036, 0.25); g.add(new THREE.CylinderGeometry(0.046, 0.046, 0.016, 10).rotateX(PI / 2), 0, 0.235, 0, WHITE); g.add(new THREE.RingGeometry(0.026, 0.038, 4, 1, -0.4, 1.1), 0, 0.235, 0.009, 0xff4a3a, 'neon'); g.plate(0.005, 0.036, 0.02, 0.01, 0.228, 0, DARK, false, -1.0); }
    let y = 0.028; for (const [w, h, d, c, r, dx] of [[0.15, 0.06, 0.1, 0x8a5030, 0, 0], [0.12, 0.045, 0.085, 0x4a7ab8, 0.2, 0.01], [0.13, 0.05, 0.07, 0xd8a03a, -0.15, -0.012], [0.09, 0.036, 0.07, 0xb8483a, 0.3, 0.012]]) { f.box(w, h, d, x + dx, y, z, c, false, 0, r); f.box(w + 0.003, 0.007, d + 0.003, x + dx, y + h * 0.55, z, dk(c, 0.65), false, 0, r); y += h; } explorer(K, up(f, y), x, z, 0.35, { sit: true, L: [-0.05, 0.1, 0.03], R: [0.05, 0.1, 0.03], hair: 0xc8743a }, 0); f.box(0.02, 0.09, 0.055, x + 0.085, 0.028, z - 0.02, 0x9a6a3a); f.box(0.004, 0.03, 0.03, x + 0.096, 0.078, z - 0.02, WHITE); f.ball(0.02, x + 0.068, y + 0.02, z + 0.02, 0xf28ac0); f.tube([x + 0.068, y + 0.03, z + 0.02], [x + 0.075, y + 0.09, z + 0.03], 0.004, 0xf28ac0, false, 3); f.box(0.022, 0.01, 0.01, x + 0.08, y + 0.088, z + 0.034, 0xf28ac0);
    const g = savant(K, f, x + 0.17, z + 0.09, -1.5, { L: [-0.02, 0.1, 0.045], R: [0.03, 0.17, 0.05], look: { amp: 0.6, freq: 1.3 }, hair: 0x4a3426 }); g.box(0.034, 0.044, 0.005, -0.02, 0.1, 0.054, 0xf2c23a, false, 0, 0); }
  // le chat de Schrödinger : la boîte ouverte, le chat, et son autre lui-même en lumière
  { const x = -0.24, z = 0.32; f.box(0.1, 0.07, 0.09, x, 0, z, 0xc89a62); f.box(0.09, 0.004, 0.08, x, 0.07, z, DARK); for (const s of [-1, 1]) f.box(0.05, 0.004, 0.09, x + s * 0.07, 0.066, z, 0xd8ac74, false, s * -0.5); cat(f, x, 0.045, z + 0.0, 0.5, 0x3a3a40); cat(f, x - 0.12, 0.0, z + 0.07, 0.3, NEON, 'neon'); }
  // le portemanteau des expéditions : scaphandre de cuivre, combinaison spatiale, fourrure polaire, tenue de lave
  { const g = f.sub(-0.74, -0.12, 0.55); for (const s of [-1, 1]) g.cyl(0.009, 0.012, 0.3, 5, s * 0.25, 0, 0, STEEL); g.box(0.52, 0.012, 0.012, 0, 0.29, 0, STEEL); g.box(0.52, 0.02, 0.14, 0, 0, 0, PEARL); for (const [k, [c, h, r]] of ([[0xb8783a, 0xd89a4a, 0.032], [WHITE, WHITE, 0.034], [0x8a6a4a, 0xf0e4d0, 0.03], [0xd8dce4, 0xb8c0cc, 0.028]] as [number, number, number][]).entries()) { const x = -0.185 + k * 0.123; g.wall(0.024, 0.034, 0.08, 6, x, 0.1, 0, c); for (const s of [-1, 1]) { g.shell('t', 0.024, 0.09, 0.028, x + s * 0.016, 0.02, 0, dk(c, 0.92)); g.tube([x + s * 0.026, 0.17, 0], [x + s * 0.05, 0.1, 0.01], 0.012, c, false, 4); } g.ball(r, x, 0.212, 0, h, false, 1, 1, 1); g.plate(0.03, 0.022, 0.006, x, 0.2, r * 0.86, k === 1 ? GOLD : DARK); if (k < 2) g.box(0.03, 0.03, 0.02, x, 0.12, -0.034, STEEL); } explorer(K, g, 0.02, 0.17, PI + 0.3, { L: [-0.012, 0.13, 0.045], R: [0.012, 0.15, 0.04], hair: 0xd8b060 }); }
  // la centrifugeuse, au fond : la nacelle qui tourne, le pupitre et son café
  { const x = 0.62, z = -0.6; f.cup(0.09, 0.12, 0.05, 9, x, 0, z, DARK); f.add(new THREE.RingGeometry(0.31, 0.322, 16).rotateX(-PI / 2), x, 0.0, z, 0xffb03a, 'neon'); const pv = f.w(x, 0.1, z), q = f.on(K.turn(pv, [0, 1, 0], 0.55), pv); q.cup(0.05, 0.06, 0.07, 8, x, 0.05, z, WHITE); q.box(0.46, 0.03, 0.04, x - 0.01, 0.1, z, tint); q.box(0.08, 0.08, 0.09, x - 0.22, 0.07, z, STEEL); q.box(0.1, 0.03, 0.1, x + 0.22, 0.06, z, WHITE); q.box(0.1, 0.09, 0.012, x + 0.22, 0.08, z - 0.05, WHITE); q.box(0.045, 0.06, 0.05, x + 0.22, 0.09, z, 0xf07a3a); q.box(0.034, 0.036, 0.034, x + 0.22, 0.15, z, 0xb8d89a); q.box(0.034, 0.012, 0.05, x + 0.22, 0.186, z - 0.016, 0x4a3426);
    f.box(0.1, 0.08, 0.045, 0.86, 0, -0.2, PEARL); f.box(0.09, 0.05, 0.006, 0.86, 0.085, -0.21, NEON, 'neon'); f.cyl(0.009, 0.007, 0.018, 5, 0.895, 0.08, -0.195, WHITE); savant(K, f, 0.86, -0.12, PI + 0.3, { L: [-0.03, 0.1, 0.05], R: [0.03, 0.1, 0.05], bald: true }); }
  // le parachute : l'explorateur descend de l'anneau, les yeux fermés, à côté de son chapeau
  { const x = 0.74, z = 0.15, y = 0.42, draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]), n = 8, r = 0.15; for (let k = 0; k < n; k++) { const a = (k * PI * 2) / n, b = a + (PI * 2) / n, P = (t: number, rr: number, h: number): V3 => g.w(x + Math.sin(t) * rr, y + h, z + Math.cos(t) * rr), c = k % 2 ? tint : WHITE; quad(q, P(a, r, 0.27), P(b, r, 0.27), P(b, r * 0.7, 0.35), P(a, r * 0.7, 0.35), c, false, true); quad(q, P(a, r * 0.7, 0.35), P(b, r * 0.7, 0.35), P(b, 0, 0.385), P(a, 0, 0.385), c, false, true); if (k % 2) g.tube([x + Math.sin(a) * r, y + 0.27, z + Math.cos(a) * r], [x, y + 0.13, z], 0.002, 0xe8e4dc, false, 3); } explorer(S, up(g, y), x, z, 0.4, { L: [-0.02, 0.16, 0.034], R: [0.02, 0.16, 0.034], hat: 'none', hair: 0x4a3426 }); const h = up(g, y + 0.02).sub(x - 0.11, z + 0.05, 0); h.cyl(0.036, 0.036, 0.005, 8, 0, 0, 0, 0xe8dcc0); h.cup(0.019, 0.021, 0.022, 7, 0, 0.004, 0, 0xe8dcc0); }; if (K.fan) K.fan(draw, f.w(x, y + 0.38, z), [0, 0, 1], 0.14, 0.45, 0, 0.05); else draw(p); f.add(new THREE.RingGeometry(0.05, 0.062, 10).rotateX(-PI / 2), 0.74, 0.0, 0.15, 0xd8483a); f.add(new THREE.CircleGeometry(0.024, 8).rotateX(-PI / 2), 0.74, 0.0, 0.15, 0xd8483a); }
  // le fond : l'aire peinte des drones livreurs, les caisses des expéditions, les arbres, les bornes de lumière
  f.add(new THREE.RingGeometry(0.145, 0.16, 12).rotateX(-PI / 2), -0.2, 0, -0.66, tint, 'neon'); mark(f, -0.2, -0.66, 0.15, 0.03, WHITE, 0.0); mark(f, -0.2, -0.66, 0.03, 0.15, WHITE, 0.001);
  for (const [x, z, s, c, r] of [[-0.62, -0.72, 0.1, 0xb88a54, 0.1], [-0.5, -0.76, 0.08, 0xa87a48, 0.4], [-0.6, -0.72, 0.075, 0xc89a62, 0.5]] as number[][]) f.box(s * 1.2, s, s, x, s === 0.075 ? 0.1 : 0, z, c, false, 0, r); for (const [x, z, s] of [[-0.86, -0.82, 1.1], [0.05, -0.84, 0.9], [-0.9, 0.12, 0.7]]) { f.cup(0.06 * s, 0.05 * s, 0.03, 7, x, 0, z, WHITE); tree(up(f, 0.02), x, z, s, 0x6aa858); }
  for (const [x, z] of [[-0.14, 0.93], [0.14, 0.93], [0.93, 0.93], [-0.93, 0.93]]) { f.cyl(0.009, 0.012, 0.09, 5, x, 0, z, WHITE); f.cyl(0.016, 0.016, 0.02, 6, x, 0.09, z, tint, 'neon'); }
  if (K.far) far5(K.far(), tint);
}
function far5(q: Parts, tint: number) {
  const f = new Lean(q); f.box(1.92, 0.006, 1.92, 0, -0.008, 0, 0xa8b6ca); mark(f, 0, 0.68, 0.2, 0.54, 0xe8ecf0, 0.0);
  f.wall(0.12, 0.27, 0.36, 8, 0, 0, 0, WHITE); f.wall(0.12, 0.12, 0.34, 8, 0, 0.36, 0, WHITE); f.wall(0.27, 0.12, 0.17, 8, 0, 0.7, 0, WHITE); f.wall(0.278, 0.278, 0.018, 8, 0, 0.864, 0, tint, 'neon'); for (const a of [0, PI]) { const g = f.sub(Math.sin(a) * 0.235, Math.cos(a) * 0.235, a); g.box(0.16, 0.16, 0.05, 0, 0, 0.01, tint); g.plate(0.1, 0.12, 0.004, 0, 0, 0.036, LIT, true); } f.sub(0, 0.113).plate(0.075, 0.3, 0.012, 0, 0.38, 0, GLASS, true);
  for (let k = 0; k < 4; k++) { const b = deck(k * (PI / 2) + 0.4, R0 + 0.12, -0.05); limb(f, [b[0] * 0.27, 0.73, b[2] * 0.27], b, 0.03, 0.018, WHITE, 3); }
  f.add(inside(new THREE.IcosahedronGeometry(SR, 1)), 0, SY, 0, GLASS); f.add(new THREE.TorusGeometry(SR, 0.007, 3, 10), 0, SY, 0, WHITE, false, 0, 0, 0.45); f.add(new THREE.TorusGeometry(SR, 0.007, 3, 10).rotateX(PI / 2), 0, SY, 0, WHITE); f.add(new THREE.CircleGeometry(0.262, 8).rotateX(-PI / 2), 0, SY - 0.262, 0, PEARL); f.wall(0.05, 0.085, 0.05, 6, 0, SY + SR - 0.02, 0, WHITE); f.box(0.016, 0.2, 0.016, 0, SY + SR + 0.03, 0, STEEL); f.ball(0.02, 0, SY + SR + 0.24, 0, tint, 'neon'); lustre(f, SY + 0.25, 6, false);
  tilted(f, 0, SY - 0.02, 0, HEAD, TILT, (g) => { ring(g, 12, tint, false); for (const [a, r, s] of [[-1.8, 0.56, 1], [0.8, 0.56, 1], [2.8, 0.56, 1]]) g.ball(0.09 * s, Math.sin(a) * r, 0.17, Math.cos(a) * r, 0x5ea050); for (const [a, r, c] of [[-1.0, 0.68, tint], [-2.75, 0.6, COAT]]) blob(g, Math.sin(a) * r, Math.cos(a) * r, 0.06, c); });
  f.add(new THREE.CircleGeometry(0.33, 7).rotateX(-PI / 2), -0.58, 0.002, 0.56, SNOW); f.add(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 8, 1, true).rotateZ(PI / 2), -0.9, 0.175, 0.56, tint); f.box(0.06, 0.05, 0.2, -0.9, 0, 0.56, DARK); f.box(0.02, 0.3, 0.02, -0.52, 0, 0.8, 0xd8483a); f.box(0.2, 0.04, 0.05, -0.41, 0.22, 0.8, COAT); blob(f, -0.68, 0.58, 0.03, tint); f.box(0.07, 0.13, 0.06, -0.32, 0, 0.66, DARK);
  f.box(0.65, 0.03, 0.42, 0.6, 0, 0.5, 0x9a8a68); f.box(0.6, 0.006, 0.38, 0.6, 0.028, 0.5, 0x3f9a86); f.box(0.3, 0.06, 0.09, 0.62, 0.02, 0.52, 0x5a9a5a, false, 0, 0.18); f.box(0.15, 0.024, 0.066, 0.44, 0.09, 0.55, 0x5a9a5a, false, -0.5); for (const s of [-1, 1]) f.box(0.02, 0.42, 0.02, 0.6 + s * 0.3, 0, 0.5, C.wood); f.box(0.6, 0.008, 0.008, 0.6, 0.39, 0.5, 0xe8d8b0); blob(f, 0.52, 0.5, 0.18, KHAKI); blob(f, 0.38, 0.84, 0.03, COAT);
  f.box(0.17, 0.025, 0.15, -0.01, 0, 0.62, STEEL); f.box(0.14, 0.11, 0.1, -0.01, 0.025, 0.62, 0x8a5030); f.box(0.12, 0.09, 0.08, 0, 0.13, 0.62, 0xd8a03a); blob(f, -0.01, 0.62, 0.2, KHAKI); blob(f, 0.16, 0.71, 0.03, COAT); f.box(0.022, 0.26, 0.022, -0.11, 0, 0.57, STEEL); f.box(0.1, 0.07, 0.09, -0.24, 0, 0.32, 0xc89a62); f.box(0.04, 0.06, 0.05, -0.24, 0.07, 0.32, 0x3a3a40);
  { const g = f.sub(-0.74, -0.12, 0.55); g.box(0.52, 0.012, 0.012, 0, 0.29, 0, STEEL); for (const [k, c] of [0xb8783a, WHITE, 0x8a6a4a, 0xd8dce4].entries()) { g.box(0.06, 0.23, 0.045, -0.185 + k * 0.123, 0.01, 0, c); } } f.cup(0.09, 0.12, 0.05, 6, 0.62, 0, -0.6, DARK); f.box(0.1, 0.12, 0.045, 0.86, 0, -0.2, PEARL); blob(f, 0.86, -0.12, 0.03, COAT);
  f.ball(0.14, 0.74, 0.72, 0.15, tint, false, 1, 0.55, 1); blob(f, 0.74, 0.15, 0.44, KHAKI); f.box(0.2, 0.11, 0.12, -0.58, 0, -0.73, 0xb88a54); for (const [x, z] of [[-0.86, -0.82], [0.05, -0.84], [-0.9, 0.12]]) { f.box(0.03, 0.15, 0.03, x, 0, z, C.darkwood); f.ball(0.115, x, 0.24, z, 0x6aa858); }
}

/** Le laboratoire quantique (âge futuriste seulement) */
export function researchModel(p: Parts, K: ModelKit, v: number) {
  age5(p, K, v % 3);
}
