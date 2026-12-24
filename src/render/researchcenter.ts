import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import type { V3 } from './frame';
import { Lean, H, IRON, dk, garland } from './maquette';
import { folk } from './barber';
import { cobbles, hound, mark } from './police';
import { ground, tilted, tufts } from './stable';
import { still } from './health';
import { up } from './fire';
import { facet, hen } from './models/mahina/pieces';
import { ally, bob, dress, farWing, pupil } from './commonschool';
import { allyWing, lamp, ourTree, ours, ourWing, pal, tree, twoFlags, type ConcessionKit } from './models/concession';
import type { People } from '../world/archipelago';

/**
 * Le centre de recherche commun (2 × 2) façon maquette (lot 9c, 24 déc. 2026), âges 4 et 5, de -1 à 1, façade vers +z. Les savants
 * de trois peuples (les nôtres, l'allié et le troisième des îles) mettent leurs grands moyens au service de petites questions :
 * la tartine tombe-t-elle toujours du côté de la confiture ? Et combien faut-il de savants pour changer une ampoule ?
 */
const PI = Math.PI, WHITE = 0xf6f4ee, COAT = 0xf2f4f6, WOOD = 0xa9744a, STEEL = 0xb8bec6, LIT = 0xffe2a0, BRASS = 0xd9b24a;
/** Le troisième peuple : celui des îles qui n'est pas l'allié */
const other = (people: People): People => people === 'orient' ? 'asie' : 'orient';
const OURS = 0x3a5a9a;

// ---------- Âge 4 : la tartine ----------

/** Le contour d'une tranche de pain de mie, côté 1 */
const EDGE: [number, number][] = [[-0.42, -0.5], [0.42, -0.5], [0.48, -0.44], [0.45, 0.06], [0.55, 0.2], [0.53, 0.38], [0.36, 0.5], [0, 0.53], [-0.36, 0.5], [-0.53, 0.38], [-0.55, 0.2], [-0.45, 0.06], [-0.48, -0.44]];
const edge = (s: number, k = 1) => new THREE.Shape(EDGE.map(([x, y], i) => { const w = k < 0.8 ? k * (0.94 + 0.1 * H(i, 5)) : k; return new THREE.Vector2(x * s * w, y * s * w); }));
/** Une tranche, la face beurrée vers +z, puis couchée (`rx`) et tournée (`ry`) ; `n` : 2 = la géante, 1 = une petite, 0 = le pain sec */
function slice(f: Lean, x: number, y: number, z: number, s: number, rx: number, ry: number, jam: number, n = 1, glow: Glow = false, rz = 0) {
  const T = s * 0.13, put = (g: THREE.BufferGeometry, dz: number, c: number, gl: Glow = false) => f.add(g.translate(0, 0, dz).rotateZ(rz).rotateX(rx).rotateY(ry), x, y, z, c, gl);
  put(new THREE.ExtrudeGeometry(edge(s), { depth: T, bevelEnabled: false }), 0, 0xb06a30); put(new THREE.ShapeGeometry(edge(s, 0.9)), T + 0.001, 0xf2dca4); put(new THREE.ShapeGeometry(edge(s, 0.9)).rotateY(PI), -0.001, 0xf2dca4);
  if (n > 1) { put(new THREE.ShapeGeometry(edge(s, 0.84)), T + 0.003, 0xf8e27a); put(new THREE.ExtrudeGeometry(edge(s, 0.72), { depth: s * 0.035, bevelEnabled: false }), T + 0.004, jam, glow); } else if (n) put(new THREE.ShapeGeometry(edge(s, 0.76)), T + 0.003, jam);
}
/** Une tache de confiture, en étoile molle */
function splat(f: Lean, x: number, z: number, r: number, c: number, seed: number, y = 0.006) { const P: V3[] = []; for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2, q = r * (k % 2 ? 0.62 + 0.2 * H(k, seed) : 0.95 + 0.35 * H(k, seed)); P.push([x + Math.sin(a) * q, y, z + Math.cos(a) * q]); } facet(f, P, c, true); }
/** Le chat à la tartine : il retombe toujours sur ses pattes, elle toujours sur la confiture, alors il tourne en l'air */
function toastedCat(g: Lean, c: number, jam: number) {
  g.ball(0.042, 0, 0, 0, c, false, 1.7, 0.8, 0.85); g.ball(0.03, 0.085, 0.014, 0, c); g.ball(0.014, 0.11, 0.008, 0, 0xf6ead8); for (const s of [-1, 1]) { g.cone(0.009, 0.02, 3, 0.086, 0.04, s * 0.015, c); g.box(0.005, 0.007, 0.006, 0.111, 0.022, s * 0.01, 0x1e2a1e); for (const u of [-0.045, 0.045]) g.tube([u, -0.02, s * 0.02], [u * 1.5, -0.072, s * 0.03], 0.008, c, false, 4); }
  g.tube([-0.065, 0.006, 0], [-0.13, 0.036, 0.02], 0.007, dk(c, 0.85), false, 4); slice(g, -0.005, 0.034, 0, 0.125, -PI / 2, PI / 2, jam, 1); for (const u of [-0.03, 0.03]) g.shell('tb', 0.006, 0.075, 0.08, u, -0.036, 0, 0xe8e0d0);
}

function buttered(p: Parts, a: number, people: People, K: ConcessionKit, v: number) {
  const f = new Lean(p), c = pal(people, a), S = still(K), o3 = other(people), JAM = [0xb01c2a, 0x48205e, 0xd06a1c][v], CHECK = [0xd86a6a, 0x9a80c0, 0xe8b070][v], GX = 0.08, GZ = -0.02, TOP = 1.1, GR = 0x3e6a8a;
  ground(f, 0, 0.26, 0.97, 0.7, c.ground, 9091, -0.006, 24, 8); cobbles(f, -0.92, 0.92, -0.36, 0.92, 8, 6, c.ground2, 9092, 0.35);
  // les laboratoires : le nôtre, le leur, la verrière entre les deux
  const ot = ourWing(p, K, a, -0.63, -0.66, 0.66, 0.48, { floors: 2, fh: 0.25, door: 0.12 }); allyWing(p, people, a, 0.63, -0.66, 0.66, 0.48, { floors: 2, fh: 0.25, door: -0.12, back: true });
  { const o = ours(a), r = 0.285; f.shell('b', r * 2, 0.24, 0.4, 0, 0, -0.68, c.glass, true); f.add(new THREE.CylinderGeometry(r, r, 0.4, 10, 1, false, 0, PI).rotateZ(PI / 2).rotateY(PI / 2), 0, 0.24, -0.68, c.glass, true); f.shell('b', r * 2 + 0.02, 0.02, 0.43, 0, 0.235, -0.68, o.trim); f.add(new THREE.TorusGeometry(r, 0.012, 4, 10, PI), 0, 0.24, -0.478, o.trim); for (const u of [-0.19, -0.065, 0.065, 0.19]) f.plate(0.012, 0.24 + Math.sqrt(r * r - u * u), 0.004, u, 0, -0.477, o.trim); for (const z of [-0.6, -0.76]) f.add(new THREE.TorusGeometry(r + 0.003, 0.008, 3, 8, PI), 0, 0.24, z, o.trim); f.plate(0.11, 0.17, 0.006, 0, 0, -0.474, 0x2e4a5a); }
  // l'antenne du toit : le bol du petit déjeuner et sa cuillère
  { f.tube([-0.7, ot, -0.7], [-0.7, ot + 0.13, -0.7], 0.02, STEEL, false, 6); tilted(f, -0.7, ot + 0.13, -0.7, -0.75, -0.75, (g) => { g.cup(0.2, 0.07, 0.11, 12, 0, 0, 0, WHITE); g.wall(0.2, 0.196, 0.018, 12, 0, 0.1, 0, OURS); g.add(new THREE.CircleGeometry(0.18, 12).rotateX(-PI / 2), 0, 0.112, 0, 0xfbf8f0); for (let k = 0; k < 7; k++) g.add(new THREE.RingGeometry(0.012, 0.03, 6).rotateX(-PI / 2), Math.sin(k * 2.4) * (0.04 + k * 0.016), 0.116, Math.cos(k * 2.4) * (0.04 + k * 0.016), [0xe8a030, 0xd8602a, 0x5a9a5a][k % 3]); g.tube([0.02, 0.1, 0], [0.1, 0.3, 0.02], 0.008, STEEL, false, 4); g.ball(0.03, 0.11, 0.32, 0.02, STEEL, false, 0.8, 1.3, 0.5); g.ball(0.014, 0.11, 0.37, 0.02, 0xff4a3a); }); f.box(0.12, 0.06, 0.1, -0.43, ot, -0.78, 0xc8ccd0); }
  // la nappe des essais : ses carreaux, les taches, les tartines d'avant (toutes du même côté), et le savant qui était dessous
  f.box(0.84, 0.004, 0.62, GX, -0.004, GZ + 0.14, WHITE); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2 === 0) mark(f, GX - 0.36 + i * 0.12, GZ + 0.14 - 0.248 + j * 0.124, 0.12, 0.124, CHECK, 0.0015);
  splat(f, GX, GZ + 0.03, 0.2, JAM, 3); ([[-0.24, 0.2, 0.16, 0.3], [0.26, 0.31, 0.24, -0.4], [0.02, 0.37, 0.13, 1.1], [0.34, -0.04, 0.12, 2.0]] as const).forEach(([x, z, s, r], k) => { splat(f, GX + x, GZ + z, s * 0.75, JAM, 11 + k, 0.004 + k * 0.0004); slice(f, GX + x, 0.012 + s * 0.13, GZ + z, s, PI / 2, r, JAM, 0); });
  { const g = f.sub(GX + 0.33, GZ + 0.42, 0.3); for (const s of [-1, 1]) { g.tube([s * 0.022, 0.014, 0], [s * 0.034, 0.014, 0.1], 0.012, 0x4a5a78, false, 4); g.box(0.022, 0.034, 0.018, s * 0.035, 0.002, 0.1, 0x2a2420); } g.box(0.03, 0.012, 0.03, -0.12, 0.004, -0.04, 0xf0c8a4); }
  // le portique et la tartine géante : elle hésite, elle tourne au bout de son câble
  for (const s of [-1, 1]) { for (const t of [-1, 1]) f.tube([GX + s * 0.48, 0, GZ + t * 0.15], [GX + s * 0.42, TOP, GZ], 0.014, GR, false, 5); f.tube([GX + s * 0.455, 0.42, GZ - 0.09], [GX + s * 0.455, 0.42, GZ + 0.09], 0.009, GR, false, 4); f.box(0.06, 0.03, 0.36, GX + s * 0.48, 0, GZ, dk(GR, 0.7)); }
  f.box(0.96, 0.045, 0.05, GX, TOP - 0.01, GZ, GR); for (let k = 0; k < 6; k++) f.plate(0.05, 0.046, 0.004, GX - 0.4 + k * 0.16, TOP - 0.01, GZ + 0.026, 0xf2c23a); f.box(0.12, 0.07, 0.09, GX, TOP - 0.03, GZ, dk(GR, 0.7));
  { const t = new Lean(K.turn(f.w(GX, TOP - 0.03, GZ), [0, 1, 0], 0.16), 0, 0, 0.55, 1, 0), Y = -0.37, s = 0.5; t.tube([0, 0, 0], [0, Y + 0.27, 0], 0.006, 0x3a3a40, false, 4); t.box(0.1, 0.05, 0.09, 0, Y + 0.235, 0.03, 0xf2c23a); slice(t, 0, Y, -0.005, s, -0.1, 0, JAM, 2, 'neon'); for (const [x, y, r] of [[-0.09, 0.06, 0.036], [0.07, 0.11, 0.04], [0.1, -0.07, 0.034], [-0.05, -0.1, 0.038]] as const) t.ball(r, x, Y + y, 0.085, dk(JAM, 1.15), false, 1, 1, 0.5); for (const [x, L] of [[-0.12, 0.09], [0.03, 0.15], [0.14, 0.06]] as const) { t.tube([x, Y - 0.17, 0.074], [x * 1.02, Y - 0.24 - L * 0.4, 0.094], 0.012, JAM, false, 4); t.ball(0.017, x * 1.02, Y - 0.25 - L * 0.45, 0.094, JAM, false, 1, 1.5, 1); } }
  f.ball(0.014, GX + 0.06, 0.3, GZ + 0.09, JAM, false, 1, 1.7, 1);
  // la règle, l'homme aux grands ciseaux, assis sur la poutre, les projecteurs
  f.box(0.05, 1.0, 0.012, GX + 0.53, 0, GZ - 0.02, 0xf2d060); for (let k = 1; k < 14; k++) f.plate(k % 4 ? 0.02 : 0.034, 0.006, 0.004, GX + 0.52, k * 0.07, GZ - 0.013, 0x2a2a2e);
  { const g = up(f, TOP + 0.035).sub(GX - 0.13, GZ); folk(K, g, 0, 0, 0.5, COAT, { sit: true, legs: OURS, hair: 0xe8e4dc, bald: true, L: [-0.02, 0.06, 0.08], R: [0.05, 0.05, 0.08], work: { s: 1, amp: 0.1, freq: 1.3 } }); for (const s of [-1, 1]) { g.tube([0.06 + s * 0.025, 0.05, 0.07], [0.135 - s * 0.02, -0.11, 0.03], 0.008, STEEL, false, 4); g.ball(0.02, 0.055 + s * 0.028, 0.062, 0.073, 0xe83a2a, false, 1, 1, 0.5); } }
  for (const s of [-1, 1]) { const g = f.sub(GX + s * 0.4, GZ + 0.5, -s * 0.6 + PI); g.box(0.07, 0.055, 0.05, 0, 0.02, 0, 0x3a3a42); g.plate(0.055, 0.04, 0.004, 0, 0.028, 0.026, LIT, true); g.box(0.05, 0.02, 0.03, 0, 0, 0, IRON); }
  // les trois savants parient, chacun sa pancarte ; le tableau des résultats : une fois d'un côté, toutes les autres de l'autre
  ([[-0.74, -0.03, 0], [-0.61, 0.09, 1], [-0.47, 0.21, 2]] as const).forEach(([x, z, k]) => { const ry = 1.3 + k * 0.18, L: V3 = [-0.03, 0.09, 0.05], R: V3 = [0.03, 0.2, 0.03]; if (k === 0) folk(S, f, x, z, ry, COAT, { legs: OURS, hair: 0x8a5a30, L, R, beard: [0x8a5a30, 0.03] }); else ally(S, f, x, z, ry, k === 1 ? people : o3, a, { L, R, apron: COAT }); const h = f.sub(x, z, ry).w(R[0], R[1], R[2]), b = f.w(0, 0, 0), q: V3 = [h[0] - b[0], h[1] - b[1], h[2] - b[2]]; f.tube(q, [q[0], q[1] + 0.09, q[2]], 0.004, WOOD, false, 3); slice(f, q[0], q[1] + 0.135, q[2], 0.1, 0, 0.62, JAM, k === 1 ? 0 : 1); });
  { const g = f.sub(-0.88, 0.3, 0.95); for (const s of [-1, 1]) g.box(0.014, 0.44, 0.014, s * 0.15, 0, -0.01, WOOD); g.box(0.36, 0.26, 0.012, 0, 0.16, 0, 0x2e4a40); g.box(0.38, 0.014, 0.02, 0, 0.42, 0, WOOD); g.box(0.38, 0.014, 0.03, 0, 0.148, 0.004, WOOD); g.plate(0.004, 0.23, 0.003, -0.07, 0.172, 0.007, WHITE);
    for (const [x, d] of [[-0.12, 1], [0.05, 0]] as const) { g.plate(0.06, 0.013, 0.003, x, 0.374 + (d ? 0 : 0.011), 0.007, 0xe8b868); g.plate(0.06, 0.011, 0.003, x, 0.374 + (d ? 0.013 : 0), 0.007, dk(JAM, 1.3)); } g.plate(0.006, 0.04, 0.003, -0.12, 0.31, 0.007, WHITE); for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) { for (let k = 0; k < 4; k++) g.plate(0.004, 0.03, 0.003, -0.045 + q * 0.066 + k * 0.011, 0.325 - r * 0.045, 0.007, WHITE); g.add(new THREE.PlaneGeometry(0.052, 0.004), -0.028 + q * 0.066, 0.34 - r * 0.045, 0.012, WHITE, false, 0.45); } }
  // le pain des uns : deux des nôtres scient la miche ; une poule suit de près
  { const g = f.sub(-0.38, 0.72, 0.1); g.add(new THREE.ExtrudeGeometry(edge(0.24), { depth: 0.36, bevelEnabled: false }).rotateY(PI / 2), -0.2, 0.16, 0, 0xb06a30); g.add(new THREE.ShapeGeometry(edge(0.24, 0.9)).rotateY(PI / 2), 0.162, 0.16, 0, 0xf2dca4); for (const u of [-0.16, 0.08]) g.box(0.03, 0.036, 0.24, u, 0, 0, WOOD);
    g.box(0.004, 0.05, 0.36, 0.1, 0.2, 0, STEEL); for (const s of [-1, 1]) { g.box(0.014, 0.075, 0.014, 0.1, 0.19, s * 0.185, WOOD); folk(K, g, 0.1, s * 0.26, s > 0 ? PI : 0, COAT, { legs: OURS, hat: 'cap', hatColor: WHITE, step: 0.03, L: [-0.02, 0.2, 0.07], R: [0.02, 0.21, 0.07], work: { s: 1, amp: 0.12, freq: 1.8, phase: s > 0 ? 0.5 : 0 } }); } slice(g, 0.225, 0.05, 0.05, 0.2, -PI / 2 + 0.2, 0.3, JAM, 0); for (let k = 0; k < 5; k++) g.box(0.012, 0.008, 0.012, 0.06 + H(k, 3) * 0.16, 0, -0.12 + H(k, 4) * 0.28, 0xf2dca4); }
  hen(f, -0.08, 0.86, -0.6, 0xe8dcc8);
  // le beurre des autres : une motte, et l'un des leurs qui l'étale en patins ; la confiture des troisièmes, à la louche
  { const g = f.sub(0.76, 0.0, -0.15); g.box(0.36, 0.02, 0.26, 0, 0, 0, WOOD); g.shell('b', 0.31, 0.1, 0.21, 0, 0.02, 0, 0xf8e27a); g.shell('b', 0.09, 0.05, 0.21, -0.11, 0.12, 0, 0xf8e27a); for (const z of [-0.05, 0.0, 0.05]) g.box(0.17, 0.003, 0.012, 0.05, 0.12, z, 0xe0c04a); bob(K, g, 0.05, 0.12, 0, 0, 0.5, 0, (h, k) => { const q = ally(k, h, 0.05, 0, 0.7, people, a, { y: 0.13, step: 0.045, apron: COAT, L: [-0.085, 0.14, 0.0], R: [0.085, 0.13, 0.02] }); for (const s of [-1, 1]) q.box(0.006, 0.012, 0.07, s * 0.014, 0.12, s * 0.03, STEEL); }, 0.16, [0, 0, 1]); }
  { const g = f.sub(0.77, 0.4, 0.6); g.cup(0.11, 0.11, 0.2, 12, 0, 0, 0, JAM); g.wall(0.113, 0.113, 0.03, 12, 0, 0.18, 0, 0xe8f0f2); g.add(new THREE.CircleGeometry(0.1, 12).rotateX(-PI / 2), 0, 0.202, 0, dk(JAM, 1.25)); g.plate(0.11, 0.09, 0.004, 0, 0.055, 0.109, WHITE); g.ball(0.022, 0, 0.098, 0.115, dk(JAM, 1.2), false, 1, 1.1, 0.4); g.cone(0.014, 0.014, 4, 0, 0.12, 0.116, 0x5a9a3a); g.cup(0.12, 0.12, 0.022, 10, 0.04, 0, 0.2, WHITE); for (let k = 0; k < 4; k++) mark(g, 0.04 + (k % 2 ? 0.035 : -0.035), 0.2 + (k < 2 ? 0.035 : -0.035), 0.05, 0.05, k === 0 || k === 3 ? CHECK : WHITE, 0.0235);
    g.box(0.1, 0.09, 0.09, -0.17, 0, 0, WOOD); ally(K, g, -0.17, 0, PI / 2, o3, a, { y: 0.09, apron: COAT, L: [-0.03, 0.13, 0.06], R: [0.02, 0.17, 0.08], work: { s: 1, amp: 0.2, freq: 1.0, tool: (h, m) => { h.tube([m[0], m[1] + 0.05, m[2] - 0.01], [m[0] - 0.01, m[1] - 0.08, m[2] + 0.08], 0.006, WOOD, false, 4); } } }); }
  // le chat à la tartine, sous bonne garde ; le chien mange les preuves
  { const x = 0.46, z = 0.76; const g = new Lean(K.turn(f.w(x, 0.17, z), [1, 0, 0], 1.3), 0, 0, 0, 1, 0); toastedCat(g, 0xe08a3a, JAM); f.shell('b', 0.2, 0.035, 0.15, x, 0, z, CHECK); f.shell('tb', 0.206, 0.008, 0.156, x, 0.014, z, WHITE); folk(K, f, x - 0.23, z + 0.05, 1.5, COAT, { legs: 0x4a4a52, hair: 0x4a3426, long: true, L: [-0.03, 0.12, 0.06], R: [0.03, 0.13, 0.06], work: { s: 1, amp: 0.18, freq: 2.2, tool: (h, m) => h.tube(m, [m[0], m[1] + 0.05, m[2] - 0.02], 0.003, 0x3a3a40, false, 3) } }).box(0.05, 0.004, 0.06, -0.02, 0.125, 0.07, WHITE); }
  hound(f, GX - 0.16, GZ + 0.48, 0.65, 0x8a5a34);
  garland(f, [GX - 0.42, TOP - 0.02, GZ + 0.03], [-0.36, 0.52, -0.44], 5, 9093, 0.1); garland(f, [GX + 0.42, TOP - 0.02, GZ + 0.03], [0.36, 0.52, -0.42], 5, 9094, 0.1);
  twoFlags(p, K, people, -0.86, 0.84, 0.6, 0.15, c.metal, 0.95); tree(p, people, 0.93, -0.28, 0.5, 2); ourTree(p, -0.9, -0.2, 0.46); lamp(p, people, a, -0.02, 0.95, 0.32); lamp(p, people, a, 0.9, 0.84, 0.32); tufts(f, [[0.95, 0.92], [-0.95, 0.5], [-0.95, -0.36]]);
}

// ---------- Âge 5 : l'ampoule ----------

const TR = 0.34, TH = 0.44, BY = 0.95, BR = 0.27;
/** L'ampoule, le culot en bas : on ne dessine du verre que l'intérieur, donc on voit dedans de partout ; le col, les fers de la verrière, le filament */
function bulb(f: Lean, y: number, r: number, c: number, near: boolean) {
  f.add(new THREE.IcosahedronGeometry(r, near ? 2 : 1).scale(-1, 1, 1), 0, y, 0, c, 'neon'); f.wall(r * 0.8, r * 0.5, r * 0.5, near ? 12 : 7, 0, y - r * 1.12, 0, BRASS); f.add(new THREE.CircleGeometry(r * 0.78, near ? 12 : 7).rotateX(-PI / 2), 0, y - r * 0.62, 0, 0x6a9a4a);
  const n = near ? 4 : 2, zig: V3[] = [[-0.3, 0.1, 0], [-0.2, 0.42, 0], [-0.07, 0.12, 0], [0.07, 0.46, 0], [0.2, 0.12, 0], [0.3, 0.42, 0]]; for (let k = 0; k < n; k++) f.add(new THREE.TorusGeometry(r * 1.005, r * 0.022, 3, near ? 14 : 8).rotateY((k / n) * PI + 0.35), 0, y, 0, BRASS);
  const g = up(f, y).sub(0, 0, 0.62), q = (v: V3): V3 => [v[0] * r * 1.5, v[1] * r * 1.1, 0]; for (let k = 0; k < 5; k++) g.tube(q(zig[k]), q(zig[k + 1]), r * 0.045, 0xe06a10, 'neon', near ? 5 : 3); for (const s of [0, 5]) g.tube([zig[s][0] * r * 0.8, -r * 0.62, 0], q(zig[s]), r * 0.03, 0x5a5a62, false, 4);
  if (near) for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2 + 0.5; f.ball(r * (0.13 + 0.05 * (k % 2)), Math.sin(a) * r * 0.5, y - r * 0.52, Math.cos(a) * r * 0.5, [0x5a9a3a, 0x7ab04a, 0x4a8a4a][k % 3]); }
}
/** Des étoiles qui tournent autour d'une tête qui tourne */
const stars = (g: Lean, x: number, y: number, z: number, r = 0.05) => { for (let k = 0; k < 4; k++) { const a = (k / 4) * PI * 2 + 0.4; g.box(0.013, 0.013, 0.013, x + Math.sin(a) * r, y + 0.006 * (k % 2), z + Math.cos(a) * r, 0xf6d020, false, 0.78); } };
/** Une petite parabole sur son pied, tournée de `ry` */
const dish = (f: Lean, x: number, y: number, z: number, ry: number, r: number, c: number) => { f.tube([x, y, z], [x, y + r * 0.9, z], r * 0.12, STEEL, false, 5); tilted(f, x, y + r * 0.9, z, ry, -0.8, (g) => { g.cup(r, r * 0.3, r * 0.42, 10, 0, 0, 0, c); g.add(new THREE.CircleGeometry(r * 0.92, 10).rotateX(-PI / 2), 0, r * 0.425, 0, dk(c, 0.86)); g.tube([0, r * 0.42, 0], [0, r * 1.05, 0], r * 0.05, STEEL, false, 3); g.ball(r * 0.13, 0, r * 1.05, 0, 0xe83a2a); }); };

function changing(p: Parts, a: number, people: People, K: ConcessionKit, v: number) {
  const f = new Lean(p), c = pal(people, a), o = ours(a), S = still(K), o3 = other(people), c3 = pal(o3, a), d = dress(people, a), d3 = dress(o3, a), GLASS = [0xf6e4a8, 0xf8d4b4, 0xd8eac0][v], BAR = [0xe08a3a, 0x4a9a8a, 0xc85a6a][v];
  ground(f, 0, 0.1, 0.97, 0.86, c.ground, 9101, -0.006, 26, 8); cobbles(f, -0.92, 0.92, -0.56, 0.92, 8, 7, c.ground2, 9102, 0.35);
  f.add(new THREE.RingGeometry(0.44, 0.7, 28).rotateX(-PI / 2), 0, 0.001, 0, dk(c.ground2, 0.92)); f.add(new THREE.RingGeometry(0.71, 0.725, 28).rotateX(-PI / 2), 0, 0.002, 0, c.neon, 'neon'); f.cup(0.4, 0.4, 0.012, 18, 0, -0.004, 0, 0x6a7078);
  // les deux laboratoires, chacun son antenne
  const ot = ourWing(p, K, a, -0.71, -0.79, 0.48, 0.32, { floors: 1, fh: 0.34, door: 0.08 }), at = allyWing(p, people, a, 0.71, -0.79, 0.48, 0.32, { floors: 1, fh: 0.34, door: -0.08, back: true }); dish(f, -0.78, ot, -0.8, -0.7, 0.13, WHITE); f.tube([0.86, at - 0.02, -0.86], [0.86, at + 0.42, -0.86], 0.008, STEEL, false, 4); for (let k = 0; k < 3; k++) f.box(0.12 - k * 0.03, 0.008, 0.008, 0.86, at + 0.2 + k * 0.08, -0.86, STEEL); f.ball(0.016, 0.86, at + 0.43, -0.86, 0xd02a1a, 'neon');
  // le bâtiment tourne : trois façades, une par peuple, le culot sur le toit, six savants aux barres
  for (let k = 0; k < 9; k++) { const q = (k / 9) * PI * 2; f.ball(0.02, Math.sin(q) * 0.36, 0.022, Math.cos(q) * 0.36, STEEL); }
  { const t = new Lean(K.turn(f.w(0, 0, 0), [0, 1, 0], 0.13), 0, 0, 0, 1, 0), y0 = 0.036, SEC = (PI * 2) / 3, LOOK = [[o.wall, OURS, o.win], [c.wall, d.flag, c.glass], [c3.wall, d3.flag, c3.glass]] as const;
    LOOK.forEach(([w, band, win], k) => { const q0 = k * SEC - 0.35; t.add(new THREE.CylinderGeometry(TR, TR, TH, 5, 1, true, q0, SEC), 0, y0 + TH / 2, 0, w); t.add(new THREE.CylinderGeometry(TR + 0.012, TR + 0.012, 0.055, 5, 1, true, q0, SEC), 0, y0 + TH - 0.045, 0, band); for (let i = 0; i < 3; i++) { const q = t.sub(0, 0, q0 + ((i + 0.5) / 3) * SEC); if (i === 1) { q.plate(0.12, 0.2, 0.008, 0, y0, TR - 0.006, dk(band, 0.7)); q.plate(0.16, 0.012, 0.05, 0, y0 + 0.21, TR - 0.02, band); } else q.plate(0.11, 0.13, 0.008, 0, y0 + 0.06, TR - 0.004, win, true); q.plate(0.11, 0.1, 0.008, 0, y0 + 0.26, TR - 0.004, win, true); } });
    t.add(new THREE.CircleGeometry(TR + 0.012, 15).rotateX(-PI / 2), 0, y0 + TH + 0.01, 0, 0xd8dce0); for (let k = 0; k < 4; k++) t.wall(0.165 - k * 0.006, 0.185 - k * 0.006, 0.038, 10, 0, y0 + TH + 0.01 + k * 0.038, 0, k % 2 ? 0x9aa2aa : 0xc8ced4);
    // à la fenêtre, le comptable a le mal de mer
    { const g = up(t, y0 + 0.27).sub(0, 0, 0.35); g.box(0.05, 0.05, 0.05, 0, 0, TR, 0x8aa05a); g.box(0.034, 0.034, 0.034, 0, 0.045, TR + 0.03, 0xb8d090); g.box(0.038, 0.014, 0.038, 0, 0.076, TR + 0.027, 0x4a3426); for (const s of [-1, 1]) g.tube([s * 0.03, 0.03, TR + 0.01], [s * 0.04, -0.02, TR + 0.02], 0.009, 0x8aa05a, false, 3); stars(g, 0, 0.1, TR + 0.03, 0.042); }
    for (let k = 0; k < 6; k++) { const g = t.sub(0, 0, (k / 6) * PI * 2 + 0.2); g.tube([0, 0.13, TR - 0.02], [0, 0.13, 0.66], 0.011, BAR, false, 4); const o1 = { step: 0.055, L: [-0.045, 0.13, 0.07] as V3, R: [0.045, 0.13, 0.07] as V3 }; if (k % 3 === 0) folk(S, g, -0.075, 0.55, PI / 2, COAT, { legs: OURS, hair: k ? 0xe8e4dc : 0x8a5a30, ...o1 }); else ally(S, g, -0.075, 0.55, PI / 2, k % 3 === 1 ? people : o3, a, { apron: k % 3 === 1 ? COAT : undefined, ...o1 }); }
  }
  // l'ampoule ne bouge pas : c'est la verrière. Un des nôtres la tient, sur sa plateforme, un des leurs dirige au porte-voix
  bulb(f, BY, BR, GLASS, true); f.add(new THREE.TorusGeometry(BR * 1.005, 0.006, 3, 16).rotateX(PI / 2), 0, BY, 0, BRASS);
  { const g = up(f, 0.8).sub(-0.35, 0.18, 2.06); g.cup(0.15, 0.1, 0.03, 12, 0, -0.03, 0, WHITE); g.wall(0.152, 0.152, 0.01, 12, 0, -0.012, 0, c.neon, 'neon'); g.wall(0.05, 0.03, 0.03, 8, 0, -0.06, 0, c.neon, 'neon'); folk(S, g, 0.03, 0.055, 0, COAT, { legs: OURS, hair: 0x4a3426, step: 0.02, L: [-0.075, 0.17, 0.06], R: [0.075, 0.17, 0.06] }); ally(K, g, -0.08, -0.06, -1.2, people, a, { apron: COAT, L: [-0.05, 0.08, 0.02], R: [0.012, 0.135, 0.05], work: { s: 1, amp: 0.1, freq: 1.7, tool: (h, m) => { h.add(new THREE.ConeGeometry(0.026, 0.06, 7, 1, true).rotateX(-PI / 2), m[0] - 0.008, m[1] + 0.01, m[2] + 0.03, 0xe83a2a); h.add(new THREE.CircleGeometry(0.024, 7), m[0] - 0.008, m[1] + 0.01, m[2] + 0.052, 0x7a1a12); } } }); }
  // et l'interrupteur ? Il était éteint : le petit l'a vu, personne ne l'écoute
  { const g = f.sub(-0.62, 0.72, 0.55); g.box(0.26, 0.36, 0.03, 0, 0.0, -0.02, WHITE); g.plate(0.22, 0.32, 0.004, 0, 0.02, -0.004, 0xdfe4e8); g.box(0.09, 0.16, 0.02, 0, 0.1, 0, 0xc0c6cc); g.add(new THREE.BoxGeometry(0.06, 0.1, 0.05), 0, 0.15, 0.022, 0xf8f8f6, false, 0, 0.5); g.ball(0.016, 0, 0.3, 0.0, 0xc02018, 'neon'); for (const s of [-1, 1]) g.box(0.012, 0.012, 0.006, s * 0.1, 0.03, 0, STEEL); pupil(K, g, 0.09, 0.12, PI - 0.3, true, people, { L: [-0.04, 0.09, 0.03], R: [0.03, 0.24, 0.06], work: { s: 1, amp: 0.3, freq: 2.6 } }); }
  // l'ancienne ampoule, grillée, qu'on roule dehors ; le robot, lui, a changé la sienne tout seul
  { const g = f.sub(0.66, 0.76, 0.35); const r = 0.125; g.ball(r, 0, r, 0, 0x5a5a62, false, 1, 1, 1, 1); g.add(new THREE.CylinderGeometry(r * 0.46, r * 0.86, r * 0.62, 9, 1, true).rotateZ(-PI / 2), r * 0.85, r, 0, 0x4a4a52); g.add(new THREE.CylinderGeometry(r * 0.42, r * 0.46, 0.08, 9).rotateZ(-PI / 2), r * 1.44, r, 0, 0x8a9098); K.smoke(0.62, 0.3, 0.76, 0.5); folk(K, g, -0.02, -0.19, 0, COAT, { legs: OURS, step: 0.05, hair: 0x2a2420, L: [-0.03, 0.15, 0.08], R: [0.03, 0.15, 0.08] }); ally(K, g, 0.12, -0.2, -0.1, o3, a, { step: 0.05, L: [-0.03, 0.15, 0.08], R: [0.03, 0.15, 0.08] }); }
  { const g = f.sub(0.22, 0.86, 0.45); g.cup(0.036, 0.046, 0.09, 8, 0, 0.012, 0, 0xe8ecf0); g.wall(0.05, 0.05, 0.012, 8, 0, 0, 0, c.neon, 'neon'); g.box(0.075, 0.05, 0.055, 0, 0.108, 0, WHITE); g.plate(0.055, 0.026, 0.004, 0, 0.12, 0.028, 0x1e2a34); for (const s of [-1, 1]) g.ball(0.007, s * 0.014, 0.133, 0.032, 0x2aa8b8, 'neon'); g.cup(0.012, 0.012, 0.016, 6, 0, 0.158, 0, STEEL); g.ball(0.024, 0, 0.194, 0, 0xe8b850, 'neon'); g.tube([-0.045, 0.08, 0], [-0.075, 0.05, 0.02], 0.007, STEEL, false, 4); g.tube([0.045, 0.08, 0], [0.085, 0.13, 0.03], 0.007, STEEL, false, 4); g.ball(0.017, 0.088, 0.15, 0.032, 0x5a5a62); }
  // le facteur court après la porte ; celui qui a trop poussé s'est assis ; le tableau du calcul : une ampoule, et combien de savants
  { const g = folk(S, f, 0.82, 0.2, 2.9, 0x2a4a8a, { step: 0.075, hat: 'cap', hatColor: 0x2a4a8a, L: [-0.05, 0.12, 0.03], R: [0.03, 0.19, 0.09] }); g.box(0.045, 0.03, 0.004, 0.03, 0.18, 0.105, WHITE); g.shell('', 0.03, 0.05, 0.06, -0.045, 0.07, -0.01, 0xa06a3a); for (const [x, z] of [[0.84, 0.36], [0.83, 0.44]] as const) mark(f, x, z, 0.02, 0.05, WHITE, 0.004); }
  { const g = f.sub(-0.14, 0.88, 0.5); ally(S, g, 0, 0, 0, people, a, { y: 0.0, sit: true, L: [-0.045, 0.02, 0.0], R: [0.03, 0.13, 0.01] }); stars(g, 0, 0.16, 0, 0.05); }
  { const g = f.sub(-0.86, 0.22, 1.05); for (const s of [-1, 1]) g.box(0.012, 0.42, 0.012, s * 0.15, 0, -0.01, STEEL); g.box(0.36, 0.25, 0.012, 0, 0.16, 0, 0x24343e); g.shell('tb', 0.37, 0.26, 0.008, 0, 0.155, 0, c.neon, 'neon'); g.add(new THREE.CircleGeometry(0.03, 9), -0.12, 0.315, 0.008, 0xe8c050, 'neon'); g.plate(0.024, 0.026, 0.003, -0.12, 0.265, 0.007, STEEL); for (const y of [0.29, 0.31]) g.plate(0.035, 0.007, 0.003, -0.055, y, 0.007, WHITE); for (let k = 0; k < 11; k++) { const x = k < 3 ? k * 0.05 : -0.14 + ((k - 3) % 4) * 0.05, y = k < 3 ? 0.285 : k < 7 ? 0.215 : 0.17; g.plate(0.014, 0.022, 0.003, x, y - 0.004, 0.007, WHITE); g.plate(0.011, 0.011, 0.003, x, y + 0.021, 0.007, WHITE); } folk(K, g, 0.12, 0.13, PI - 0.4, COAT, { legs: OURS, hair: 0xe8e4dc, long: true, L: [-0.04, 0.09, 0.02], R: [0.02, 0.22, 0.06], work: { s: 1, amp: 0.15, freq: 2.4, tool: (h, m) => h.box(0.006, 0.02, 0.006, m[0], m[1] + 0.045, m[2], WHITE) } }); }
  twoFlags(p, K, people, -0.86, 0.9, 0.58, 0.15, c.metal, 0.95); tree(p, people, 0.92, -0.42, 0.44, 2); ourTree(p, -0.92, -0.4, 0.42); lamp(p, people, a, 0.42, 0.94, 0.32); lamp(p, people, a, 0.92, 0.56, 0.32); tufts(f, [[0.95, 0.92], [-0.95, 0.5], [-0.95, -0.2]]);
}

// ---------- De loin ----------

function far(p: Parts, a: number, people: People, v: number) {
  const f = new Lean(p), c = pal(people, a), flag = dress(people, a).flag, or = people === 'orient', guy = (x: number, z: number, y: number, col: number) => { f.shell('b', 0.055, 0.13, 0.04, x, y, z, col); f.shell('b', 0.034, 0.045, 0.034, x, y + 0.13, z, 0x3a2a24); };
  if (a === 4) {
    const JAM = [0xb01c2a, 0x48205e, 0xd06a1c][v], CHECK = [0xd86a6a, 0x9a80c0, 0xe8b070][v], GR = 0x3e6a8a, GX = 0.08, GZ = -0.02;
    ground(f, 0, 0.26, 0.96, 0.68, c.ground, 9091, 0.002, 12, 7); farWing(f, null, a, -0.63, -0.66, 0.66, 0.48, 0.54); farWing(f, people, a, or ? 0.63 : 0.61, -0.66, or ? 0.66 : 0.6, 0.48, 0.54); f.shell('b', 0.56, 0.24, 0.4, 0, 0, -0.68, c.glass, true); f.add(new THREE.CylinderGeometry(0.28, 0.28, 0.4, 6, 1, false, 0, PI).rotateZ(PI / 2).rotateY(PI / 2), 0, 0.24, -0.68, c.glass, true); tilted(f, -0.7, 0.67, -0.7, -0.75, -0.75, (g) => { g.cup(0.2, 0.07, 0.11, 7, 0, 0, 0, WHITE); });
    f.shell('b', 0.84, 0.006, 0.62, GX, 0, GZ + 0.14, CHECK); splat(f, GX, GZ + 0.05, 0.2, JAM, 3, 0.009); for (const s of [-1, 1]) for (const t of [-1, 1]) f.tube([GX + s * 0.48, 0, GZ + t * 0.15], [GX + s * 0.42, 1.1, GZ], 0.014, GR, false, 3); f.shell('', 0.96, 0.05, 0.05, GX, 1.09, GZ, GR); f.shell('b', 0.05, 1.0, 0.012, GX + 0.53, 0, GZ, 0xf2d060);
    f.shell('b', 0.36, 0.25, 0.22, -0.38, 0.03, 0.72, 0xb06a30); f.plate(0.2, 0.21, 0.004, -0.198, 0.05, 0.72, 0xf2dca4, false, 0, PI / 2); f.shell('b', 0.31, 0.12, 0.21, 0.76, 0, 0, 0xf8e27a, false, 0, -0.15); f.cup(0.11, 0.11, 0.2, 7, 0.77, 0, 0.4, JAM); f.add(new THREE.BoxGeometry(0.36, 0.26, 0.012), -0.88, 0.29, 0.3, 0x2e4a40, false, 0, 0, 0.95);
    for (const [x, z, k] of [[-0.74, -0.03, 0], [-0.61, 0.09, 1], [-0.47, 0.21, 2], [-0.28, 0.46, 0], [-0.26, 0.96, 0], [0.23, 0.81, 0]]) guy(x, z, 0, k ? k === 1 ? flag : 0xd8c8a0 : COAT); guy(0.78, 0, 0.12, flag); for (const [x, z] of [[-0.16, 0.18], [0.34, 0.29]]) f.shell('b', 0.2, 0.035, 0.2, x, 0.006, z, 0xe0b878, false, 0, 0.3);
  } else {
    const GLASS = [0xf6e4a8, 0xf8d4b4, 0xd8eac0][v]; ground(f, 0, 0.1, 0.96, 0.84, c.ground, 9101, 0.002, 12, 8); f.add(new THREE.RingGeometry(0.42, 0.72, 14).rotateX(-PI / 2), 0, 0.006, 0, dk(c.ground2, 0.92)); farWing(f, null, a, -0.71, -0.79, 0.48, 0.32, 0.38); farWing(f, or ? people : 'orient', a, 0.71, -0.79, 0.48, 0.32, 0.38);
    bulb(f, BY, BR, GLASS, false); up(f, 0.77).cup(0.15, 0.1, 0.03, 7, -0.38, 0, 0.2, WHITE); guy(-0.38, 0.2, 0.8, COAT); f.shell('b', 0.26, 0.36, 0.03, -0.62, 0, 0.72, WHITE, false, 0, 0.55); f.ball(0.125, 0.66, 0.125, 0.76, 0x5a5a62); f.add(new THREE.BoxGeometry(0.36, 0.25, 0.012), -0.86, 0.285, 0.22, 0x24343e, false, 0, 0, 1.05);
    for (const [x, z, k] of [[-0.53, 0.8, 1], [0.6, 0.58, 0], [0.74, 0.54, 1], [0.82, 0.2, 2], [-0.74, 0.2, 0], [0.22, 0.86, 0]]) guy(x, z, 0, k === 1 ? flag : k ? 0x2a4a8a : COAT); tilted(f, -0.78, 0.5, -0.8, -0.7, -0.8, (g) => { g.cup(0.13, 0.04, 0.055, 6, 0, 0, 0, WHITE); });
  }
}

// ---------- L'aiguillage ----------

/** Le centre de recherche commun, âges 4 et 5, au style de l'allié ; `v` : le parfum de la confiture, la teinte de l'ampoule */
export function researchCenterModel(p: Parts, age: number, people: People, K: ConcessionKit, v = 0) {
  const a = Math.min(5, Math.max(4, age)), w = v % 3;
  (a === 4 ? buttered : changing)(p, a, people, K, w); const q = K.far?.(); if (q) far(q, a, people, w);
}
