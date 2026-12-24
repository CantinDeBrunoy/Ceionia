import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk } from '../../../barber';
import { P0, P5, cloth, dark } from '../kit';
import { cocotier, facet, fern, hen, pod, soil, soup, starRing, tapaRing, up } from '../pieces';
import { BLACK, NIGHT, disc, half, kid, lamp5, rope, still } from './frontForge';
import { pool, spout } from './well';

/**
 * Le centre de recherche des Mahina (2 × 2) façon maquette (lot 12f, 24 déc. 2026), âge 5 : les deux anneaux.
 * Deux grands anneaux violets sur leurs orgues de basalte : ce qui entre dans l'un sort de l'autre. Une pirogue est engagée,
 * l'avant est déjà là-bas, l'arrière encore ici (deux `sway` au même pas) ; l'équipage se fait signe d'un bout à l'autre du
 * bateau. Dans deux petits anneaux d'atelier, un savant se tape lui-même sur l'épaule. Un cochon ne s'est aperçu de rien
 */
const PI = Math.PI, VIOLET = 0x9a8cff, DEEP = 0x4a3ea8, COAT = 0xf6f4f0;

/** Colonnes de basalte, serrées, de hauteurs inégales : [x, z, hauteur] ; `r` : leur rayon */
function basalt(f: Lean, cols: [number, number, number][], r: number, far = false) { cols.forEach(([x, z, h], i) => { const c = [0x4a4744, 0x5a5652, 0x413e44][i % 3], a = (i % 2) * 0.2; const g = f.sub(x, z, a); g.wall(r, r * 1.02, h, far ? 4 : 6, 0, 0, 0, c); g.add(new THREE.CircleGeometry(r, far ? 4 : 6).rotateX(-PI / 2).rotateY(far ? 0 : PI / 6), 0, h, 0, dark(c, 1.35)); }); }

/**
 * Anneau dressé, face à +z tourné de `ry`, le centre à la hauteur `y` : la jante de nacre et ses segments, deux lisérés de néon, la
 * surface qui tourbillonne. `R` : son rayon
 */
function gate(f: Lean, x: number, y: number, z: number, ry: number, R: number, far = false) {
  const g = up(f, y).sub(x, z, ry), n = far ? 10 : 18;
  if (far) { g.add(new THREE.TorusGeometry(R, R * 0.13, 3, n), 0, 0, 0, P5.shell); for (const s of [-1, 1]) disc(g, 0, 0, s * 0.012, R * 0.93, 10, VIOLET, 'neon', s < 0); return g; }
  // la jante, en segments un sur trois plus sombres, des griffes de lamellé
  const prof: [number, number][] = [[R * 0.93, 0.03], [R * 1.1, 0.045], [R * 1.17, 0], [R * 1.1, -0.045], [R * 0.93, -0.03]], A: number[] = [], B: number[] = [], at = (k: number, [r, d]: [number, number]): V3 => { const a = (k / n) * PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, d]; };
  for (let k = 0; k < n; k++) for (let i = 0; i < 5; i++) { const q = prof[i], w = prof[(i + 1) % 5], a = at(k, q), b = at(k + 1, q), c = at(k, w), d = at(k + 1, w); (k % 3 ? A : B).push(...a, ...c, ...b, ...b, ...c, ...d); }
  soup(g, A, 0, 0, 0, P5.shell); soup(g, B, 0, 0, 0, 0xc8bcd8);
  for (const s of [-1, 1]) { g.add(new THREE.RingGeometry(R * 0.93, R * 0.975, 20).rotateY(s < 0 ? PI : 0), 0, 0, s * 0.036, 0xd8d0ff, 'neon'); disc(g, 0, 0, s * 0.006, R * 0.94, 18, DEEP, 'neon', s < 0);
    // le tourbillon : quatre bras clairs en spirale
    for (let q = 0; q < 4; q++) { const P = (t: number, o: number): V3 => { const a = q * PI / 2 + t * 2.3 * s + o * s, r = R * (0.1 + 0.8 * t); return [Math.cos(a) * r, Math.sin(a) * r, s * 0.012]; }; for (let i = 0; i < 5; i++) { const t0 = i / 5, t1 = (i + 1) / 5, w = (t: number) => 0.42 * (1 - t * 0.7); facet(g, [P(t0, 0), P(t1, 0), P(t1, w(t1)), P(t0, w(t0))], i % 2 ? VIOLET : 0x8274ea, true, 'neon'); } } }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2 + PI / 6; g.add(new THREE.BoxGeometry(R * 0.24, R * 0.13, 0.115).translate(R * 1.1, 0, 0).rotateZ(a), 0, 0, 0, P5.glulam); g.add(new THREE.BoxGeometry(R * 0.06, R * 0.06, 0.13).translate(R * 1.13, 0, 0).rotateZ(a), 0, 0, 0, P5.neon2, 'neon'); }
  return g;
}

function twoRings(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), leaf = [0x5f9440, 0x548a4a, 0x6f9a3c][v], hull = [0xd8643a, 0x3a7a8a, 0xd8a03a][v], GR = 0xd2cad0;
  soil(f, [[0, 0.2, 0.66], [-0.5, -0.3, 0.42], [0.5, -0.3, 0.42]], GR, 2101);
  // les deux orgues de basalte, un anneau sur chacun : à gauche on entre, à droite on sort
  const R = 0.3, AX = -0.5, BX = 0.46, AZ = -0.36, BZ = -0.4, AY = 0.68, BY = 0.74, ra = 0.5, rb = 0.34;
  basalt(f, [[AX, AZ, 0.3], [AX - 0.14, AZ + 0.02, 0.38], [AX + 0.14, AZ - 0.03, 0.36], [AX - 0.07, AZ - 0.13, 0.3], [AX + 0.07, AZ - 0.15, 0.24], [AX - 0.09, AZ + 0.14, 0.17], [AX + 0.06, AZ + 0.13, 0.12], [AX - 0.24, AZ - 0.09, 0.22], [AX - 0.24, AZ + 0.12, 0.1]], 0.08);
  basalt(f, [[BX, BZ, 0.36], [BX - 0.14, BZ, 0.43], [BX + 0.14, BZ - 0.02, 0.44], [BX - 0.07, BZ - 0.13, 0.34], [BX + 0.07, BZ - 0.14, 0.4], [BX + 0.08, BZ + 0.13, 0.2], [BX - 0.07, BZ + 0.14, 0.14], [BX + 0.24, BZ + 0.08, 0.24], [BX + 0.23, BZ - 0.12, 0.3]], 0.08);
  gate(f, AX, AY, AZ, ra, R); gate(f, BX, BY, BZ, rb, R);
  // la pirogue : la poupe devant l'anneau de gauche, la proue devant celui de droite, au même pas
  const half1 = (x: number, y: number, z: number, ry: number, draw: (g: Lean) => void) => { const pv = f.w(x, y, z), S = f.on(K.sway(pv, [Math.sin(ry), 0, Math.cos(ry)], 0.09, 0.8), pv); draw(up(S, y).sub(x, z, ry - PI / 2)); };
  /** une demi-coque, de la coupe (u = 0) à la pointe (u = L), vers +x */
  const hullHalf = (g: Lean, L: number, tail: boolean) => { const w = 0.068, d = 0.085, st = [0, 0.35, 0.7, 1], side: number[] = [], keel: number[] = [], bed: number[] = [], S = st.map((s): V3[] => { const q = Math.pow(1 - s * s * 0.998, 0.6), u = s * L, r = d * 0.6 * s * s, t = d + d * (tail ? 0.9 : 0.6) * s * s * s; return [[u, t, -w * q], [u * 0.96, r + (t - r) * 0.34, -w * 0.72 * q], [u * 0.9, r, 0], [u * 0.96, r + (t - r) * 0.34, w * 0.72 * q], [u, t, w * q]]; }); for (let k = 0; k < 3; k++) { const a = S[k], b = S[k + 1]; for (let i = 0; i < 4; i++) (i === 0 || i === 3 ? side : keel).push(...a[i], ...a[i + 1], ...b[i], ...a[i + 1], ...b[i + 1], ...b[i]); const lo = (q: V3): V3 => [q[0], q[1] - 0.016, q[2] * 0.86]; bed.push(...lo(a[0]), ...lo(a[4]), ...lo(b[0]), ...lo(a[4]), ...lo(b[4]), ...lo(b[0])); for (const e of [0, 4]) g.tube(a[e], b[e], 0.0045, dark(hull, 1.3), false, 3); } soup(g, side, 0, 0, 0, hull); soup(g, keel, 0, 0, 0, dark(hull, 0.76)); soup(g, bed, 0, 0, 0, 0x6a4a34);
    g.tube([0.0, 0.02, 0.18], [L * 0.62, 0.02, 0.18], 0.014, P0.bamboo, false, 5); g.tube([L * 0.3, d + 0.004, -0.07], [L * 0.3, d + 0.008, 0.11], 0.006, P0.postD, false, 4); g.tube([L * 0.3, d + 0.008, 0.11], [L * 0.3, 0.028, 0.18], 0.006, P0.postD, false, 4); };
  half1(AX, AY - 0.13, AZ, ra, (g) => { hullHalf(g, 0.42, true); folk(still(K), g, 0.2, 0, -PI / 2, cloth(5, 0), { sit: true, y: 0.05, L: [-0.05, 0.13, 0.05], R: [0.05, 0.235, 0.03] }); g.tube([0.3, 0.1, 0.02], [0.44, 0.0, 0.1], 0.0055, P0.bamboo, false, 4); g.box(0.07, 0.03, 0.006, 0.46, -0.02, 0.112, P0.bamboo, false, -0.6); });
  half1(BX, BY - 0.13, BZ, rb, (g) => { hullHalf(g, 0.42, false); folk(still(K), g, 0.17, 0, -PI / 2, cloth(5, 3), { sit: true, y: 0.05, long: true, L: [-0.05, 0.235, 0.03], R: [0.05, 0.13, 0.05] }); g.box(0.034, 0.04, 0.034, 0.32, 0.085, 0, 0xffe0a0, 'neon'); g.add(new THREE.OctahedronGeometry(0.02), 0.425, 0.15, 0, P0.tapa); });
  // l'eau est passée aussi : elle tombe de l'anneau de droite dans une bassine, et personne ne sait d'où elle vient
  { const g = f.sub(BX, BZ, rb), a = g.w(0.12, BY - 0.2, 0.03), e = g.w(0.13, 0.04, 0.3); spout(f, [a[0], a[1] - f.base, a[2]], [e[0], 0.05, e[2]], 0.0, 0.013, 6, 5); f.cyl(0.085, 0.07, 0.05, 10, e[0], 0, e[2], P5.glulam); pool(f, e[0], 0.052, e[2], 0.078, 9); }

  // les bureaux creusés dans le basalte : la porte, son perron, les fenêtres allumées ; un hublot où quelqu'un regarde passer la pirogue
  for (const [x, z, ry, y, w, h, door] of [[AX - 0.09, AZ + 0.215, 0, 0, 0.055, 0.115, 1], [AX + 0.012, AZ + 0.076, 0, 0.17, 0.05, 0.06, 0], [AX + 0.14, AZ + 0.044, 0, 0.2, 0.05, 0.06, 0], [AX + 0.14, AZ + 0.044, 0, 0.06, 0.05, 0.06, 0], [AX - 0.14, AZ + 0.094, 0, 0.24, 0.05, 0.06, 0], [BX - 0.14, BZ + 0.074, 0, 0.27, 0.05, 0.06, 0], [BX - 0.14, BZ + 0.074, 0, 0.16, 0.05, 0.05, 0], [BX + 0.14, BZ + 0.054, 0, 0.29, 0.05, 0.06, 0], [BX + 0.08, BZ + 0.204, 0, 0, 0.055, 0.115, 1], [BX + 0.23, BZ + 0.154, 0, 0.11, 0.05, 0.06, 0]] as [number, number, number, number, number, number, number][]) { const g = up(f, y).sub(x, z, ry); g.box(w + 0.018, h + 0.012, 0.02, 0, 0, 0, P5.shell); g.plate(w, h, 0.004, 0, door ? 0 : 0.006, 0.011, door ? P5.glulam : 0xffd08a, !door); if (door) { g.box(0.1, 0.012, 0.05, 0, 0, 0.03, P5.shellD); g.box(0.02, 0.02, 0.004, 0, 0.076, 0.0135, 0xffd08a, true); } else g.plate(0.005, h, 0.002, 0, 0.006, 0.0145, P5.shellD); }
  // les câbles, d'un anneau à l'autre, et la grande machine au milieu : le cœur d'étoile dans sa coque ouverte
  const MX = -0.02, MZ = -0.6; pod(f, MX, 0, MZ, 0.06, [[0.15, 0], [0.19, 0.08], [0.17, 0.2], [0.1, 0.25]], P5.shell, { segs: 6, cap: true }); pod(f, MX, 0.1, MZ, 0.06, [[0.196, 0], [0.194, 0.035]], P5.pearlGlass, { segs: 6, glow: true }); pod(f, MX, 0.17, MZ, 0.06, [[0.186, 0], [0.182, 0.01]], P5.neon, { segs: 6, glow: 'neon' }); tapaRing(f, MX, 0.035, MZ, 0.06, 0.176, 0.03, { segs: 5 });
  f.ball(0.075, MX, 0.36, MZ, 0xe8e0ff, 'neon'); starRing(f, MX, 0.36, MZ, 0.125, { stand: true, ry: 0.5, ticks: false, t: 0.007 }); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4; f.tube([MX + Math.sin(a) * 0.12, 0.24, MZ + Math.cos(a) * 0.1], [MX + Math.sin(a) * 0.055, 0.31, MZ + Math.cos(a) * 0.05], 0.009, P5.glulam, false, 4); }
  for (const [x, z, y] of [[AX + 0.2, AZ - 0.08, 0.5], [BX - 0.21, BZ - 0.06, 0.55]]) for (const o of [0, 0.045]) rope(f, [MX + Math.sign(x) * 0.16, 0.15 + o, MZ + 0.05], [x, y + o, z], 0.09, 0.009, o ? NIGHT : 0x6a5ac0);

  // l'atelier devant : deux petits anneaux sur leur table, le savant qui se tape sur l'épaule
  { const g = f.sub(-0.02, 0.26, 0.12); for (const s of [-1, 1]) { g.cyl(0.05, 0.065, 0.02, 8, s * 0.19, 0, 0, P5.shellD); g.tube([s * 0.19, 0.02, 0], [s * 0.19, 0.065, 0], 0.011, P5.glulam, false, 5); }
    const ringS = (x: number, y: number, ry: number) => { const h = up(g, y).sub(x, 0, ry); h.add(new THREE.TorusGeometry(0.062, 0.011, 5, 14), 0, 0, 0, P5.shell); for (const s of [-1, 1]) { disc(h, 0, 0, s * 0.002, 0.058, 12, VIOLET, 'neon', s < 0); h.add(new THREE.RingGeometry(0.022, 0.032, 8).rotateY(s < 0 ? PI : 0), 0, 0, s * 0.004, 0xd8d0ff, 'neon'); } return h; };
    ringS(-0.19, 0.137, PI / 2); ringS(0.19, 0.137, PI / 2);
    // il est debout entre les deux, dos à l'anneau de gauche ; sa main droite entre à droite et ressort à gauche, sur son épaule
    folk(K, g, -0.02, 0, PI / 2 - 0.15, COAT, { hair: 0x3a2a22, L: [-0.05, 0.1, 0.03], R: [0.0, 0.142, 0.19] }); g.tube([-0.188, 0.137, 0], [-0.075, 0.15, 0], 0.0115, COAT, false, 5); g.box(0.026, 0.018, 0.02, -0.062, 0.142, 0, 0xb07a50);
    folk(K, g, 0.05, 0.22, PI, COAT, { long: true, L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05], work: { s: 1, amp: 0.14, freq: 3.4 } }); g.box(0.056, 0.07, 0.005, 0.05, 0.1, 0.165, P5.neon2, 'neon', 0, 0); }
  // le cochon coupé en deux, qui broute aux deux bouts de la cour
  { const small = (x: number, z: number, ry: number) => { const h = up(f, 0.075).sub(x, z, ry); h.add(new THREE.TorusGeometry(0.082, 0.012, 5, 14), 0, 0, 0, P5.shell); for (const s of [-1, 1]) disc(h, 0, 0, s * 0.002, 0.077, 12, VIOLET, 'neon', s < 0); return h; };
    small(-0.72, 0.36, 0.6); small(0.66, 0.42, 0.5); const C = 0x5a4640, front = f.sub(0.66, 0.42, 0.5 - PI / 2), back = f.sub(-0.72, 0.36, 0.6 - PI / 2), k = 1.5;
    front.box(0.055 * k, 0.042 * k, 0.044 * k, 0.03 * k, 0.022 * k, 0, C); front.box(0.036 * k, 0.034 * k, 0.034 * k, 0.074 * k, 0.018 * k, 0, C); front.box(0.012 * k, 0.016 * k, 0.018 * k, 0.096 * k, 0.018 * k, 0, 0xc08a7a); for (const s of [-1, 1]) { front.box(0.008 * k, 0.014 * k, 0.012 * k, 0.066 * k, 0.05 * k, s * 0.012 * k, dark(C, 0.75)); front.box(0.012 * k, 0.024 * k, 0.012 * k, 0.045 * k, 0, s * 0.014 * k, dark(C, 0.8)); back.box(0.012 * k, 0.024 * k, 0.012 * k, 0.045 * k, 0, s * 0.014 * k, dark(C, 0.8)); }
    back.box(0.06 * k, 0.042 * k, 0.044 * k, 0.032 * k, 0.022 * k, 0, C); back.tube([0.062 * k, 0.054 * k, 0], [0.078 * k, 0.066 * k, 0.006 * k], 0.004, C, false, 3); back.tube([0.078 * k, 0.066 * k, 0.006 * k], [0.07 * k, 0.076 * k, 0.0], 0.0035, C, false, 3); half(f, 0.78, 0, 0.5, 1.3); half(f, 0.74, 0, 0.6, 1.2);
    // la petite qui cherche l'autre bout du cochon
    kid(K, f, -0.56, 0.5, -2.2, cloth(5, 2), { L: [-0.02, 0.15, 0.05], R: [0.045, 0.2, 0.03] }); }

  // le pupitre de commande et son équipe : l'une compte, l'un pousse le levier, l'un se cache sous la table
  { const g = f.sub(0.36, 0.72, -0.45); g.box(0.36, 0.09, 0.09, 0, 0, 0, P5.shell); g.add(new THREE.BoxGeometry(0.37, 0.012, 0.11).rotateX(0.35), 0, 0.105, 0, P5.shellD); for (let i = 0; i < 6; i++) g.add(new THREE.BoxGeometry(0.028, 0.006, 0.03).rotateX(0.35), -0.14 + i * 0.05, 0.114, 0.0, [0xffb060, VIOLET, 0x9ade7a, 0xff6a5a, VIOLET, 0xffe0a0][i], 'neon'); g.tube([0.155, 0.11, 0], [0.165, 0.175, -0.02], 0.005, BLACK, false, 4); g.ball(0.013, 0.165, 0.18, -0.02, 0xd8382a); g.plate(0.34, 0.012, 0.004, 0, 0.03, 0.046, P5.neon, 'neon'); folk(K, g, 0.1, 0.13, PI, COAT, { hat: 'none', L: [-0.05, 0.1, 0.05], R: [-0.055, 0.17, 0.12] }); folk(K, g, -0.08, 0.135, PI + 0.2, COAT, { long: true, hair: 0x8a4a2a, L: [-0.034, 0.125, 0.07], R: [0.055, 0.225, 0.02] }); { const h = g.sub(-0.24, 0.06, -0.9); h.box(0.055, 0.05, 0.045, 0, 0, 0, COAT); h.box(0.032, 0.03, 0.032, 0, 0.035, 0.03, 0xa8744e); h.box(0.036, 0.012, 0.036, 0, 0.062, 0.028, 0x2a221e); for (const s of [-1, 1]) h.tube([s * 0.028, 0.03, 0], [s * 0.014, 0.075, 0.03], 0.0105, COAT, false, 4); } }
  // la ligne à ne pas franchir, ses plots allumés ; un poisson passé avec l'eau dans la bassine
  for (let k = 0; k < 7; k++) { const a = -0.9 + k * 0.3, x = BX + Math.sin(a + rb) * 0.4, z = BZ + 0.12 + Math.cos(a + rb) * 0.4; if (k === 3) continue; f.cyl(0.012, 0.018, 0.03, 6, x, 0, z, k % 2 ? 0xf0c040 : BLACK); f.add(new THREE.OctahedronGeometry(0.009), x, 0.037, z, P5.neon2, 'neon'); }
  { const g = f.sub(BX + Math.cos(rb) * 0.13 + Math.sin(rb) * 0.3 + 0.03, BZ - Math.sin(rb) * 0.13 + Math.cos(rb) * 0.3 + 0.02, 0.6); g.add(new THREE.OctahedronGeometry(0.02).scale(1.5, 0.9, 0.6), 0, 0.075, 0, 0xe88a3a, false, 0.7); facet(g, [[-0.018, 0.06, 0], [-0.04, 0.066, 0.01], [-0.034, 0.042, -0.01]], 0xc86a2a, true); }
  // ce qui est déjà revenu : une poule, sur la caisse où l'on attendait un cochon ; le tableau et ses deux cercles
  { const g = f.sub(-0.42, 0.78, 0.35); for (const s of [-1, 1]) g.tube([s * 0.1, 0, 0.02], [s * 0.085, 0.27, -0.01], 0.007, P5.glulam, false, 4); g.box(0.24, 0.15, 0.01, 0, 0.1, 0, NIGHT); for (const [x, r] of [[-0.06, 0.036], [0.06, 0.036]]) g.add(new THREE.RingGeometry(r - 0.005, r, 12), x, 0.18, 0.0062, 0xf4f0ff, 'neon'); g.plate(0.05, 0.004, 0.001, 0, 0.178, 0.0058, 0xf4f0ff, 'neon'); for (const s of [-1, 1]) g.plate(0.02, 0.004, 0.001, 0.02, 0.178 + s * 0.006, 0.0058, 0xf4f0ff, 'neon', -s * 0.7); for (let i = 0; i < 3; i++) g.plate(0.15 - i * 0.03, 0.004, 0.001, -0.02, 0.128 - i * 0.011, 0.0058, 0xb8b0e8); }
  { const g = f.sub(-0.82, 0.72, 0.3); g.box(0.14, 0.09, 0.1, 0, 0, 0, P5.glulam); g.plate(0.13, 0.008, 0.002, 0, 0.04, 0.051, P5.glulamD); hen(up(g, 0.09), 0.0, 0, 0.5, 0xe8dcc8); }

  cocotier(f, -0.86, 0.02, 0.76, 2105, { lean: 0.06, ry: 2.4, leaf, crown: 0.21 }); cocotier(f, 0.88, -0.78, 0.86, 2107, { lean: 0.08, ry: 2.5, leaf }); fern(f, -0.88, -0.7, 0.1, 2109, leaf); fern(f, 0.2, -0.86, 0.09, 2111, leaf); fern(f, -0.3, -0.84, 0.09, 2113, leaf); fern(f, 0.9, 0.84, 0.08, 2115, leaf); fern(f, 0.12, -0.18, 0.07, 2117, leaf);
  lamp5(f, -0.92, 0.5, 0.34); lamp5(f, 0.9, 0.3, 0.34); lamp5(f, 0.02, 0.88, 0.34);

  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0, 0.05, 0.76]], GR, 2101);
  basalt(Q, [[AX, AZ, 0.34], [AX - 0.17, AZ, 0.36], [AX + 0.15, AZ - 0.04, 0.34], [AX - 0.02, AZ + 0.15, 0.14]], 0.12, true); basalt(Q, [[BX, BZ, 0.4], [BX - 0.16, BZ, 0.42], [BX + 0.17, BZ - 0.02, 0.42], [BX, BZ + 0.15, 0.17]], 0.12, true);
  gate(Q, AX, AY, AZ, ra, R, true); gate(Q, BX, BY, BZ, rb, R, true); pod(Q, MX, 0, MZ, 0.06, [[0.17, 0], [0.18, 0.18], [0.1, 0.25]], P5.shell, { segs: 3, cap: true }); Q.add(new THREE.OctahedronGeometry(0.09), MX, 0.36, MZ, 0xe8e0ff, 'neon');
  { const g = Q.sub(-0.02, 0.26, 0.12); for (const s of [-1, 1]) { const h = up(g, 0.137).sub(s * 0.19, 0, PI / 2); h.box(0.13, 0.13, 0.02, 0, -0.065, 0, P5.shell); for (const t of [-1, 1]) disc(h, 0, 0, t * 0.012, 0.055, 6, VIOLET, 'neon', t < 0); } g.shell('b', 0.06, 0.19, 0.045, -0.02, 0, 0, COAT); g.shell('b', 0.06, 0.19, 0.045, 0.05, 0, 0.22, COAT); }
  for (const [x, z, r] of [[-0.72, 0.36, 0.6], [0.66, 0.42, 0.5]]) { const h = up(Q, 0.085).sub(x, z, r); for (const t of [-1, 1]) disc(h, 0, 0, t * 0.004, 0.09, 6, VIOLET, 'neon', t < 0); h.box(0.066, 0.063, 0.1, 0, -0.055, 0.05, 0x5a4640); }
  { const g = Q.sub(0.36, 0.72, -0.45); g.box(0.36, 0.1, 0.09, 0, 0, 0, P5.shell); g.plate(0.3, 0.05, 0.004, 0, 0.03, 0.046, P5.neon, 'neon'); for (const x of [0.1, -0.08]) g.shell('b', 0.06, 0.19, 0.045, x, 0, 0.13, COAT); } { const g = Q.sub(-0.42, 0.78, 0.35); g.box(0.24, 0.16, 0.012, 0, 0.1, 0, NIGHT); } Q.shell('b', 0.14, 0.13, 0.1, -0.82, 0, 0.72, P5.glulam, false, 0, 0.3); Q.shell('b', 0.05, 0.14, 0.04, -0.56, 0, 0.5, cloth(5, 2));
  cocotier(Q, -0.8, 0.02, 0.76, 2105, { lean: 0.03, ry: 2.4, leaf, crown: 0.16, far: true }); cocotier(Q, 0.84, -0.78, 0.86, 2107, { lean: 0.05, ry: 2.5, leaf, crown: 0.17, far: true });
}

export const MODELS: MahinaMaquettes = { research: { size: 2, ages: { 5: twoRings } } };
