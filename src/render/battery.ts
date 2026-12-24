import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, IRON, H, dk, blob, garland, neonWord } from './maquette';
import { folk, type FolkO } from './barber';
import { cobbles, mark } from './police';
import { limb, up } from './fire';
import { dirt, still, tuft } from './health';
import { TEAM_A, TEAM_B, TEAM_FLAG, TEAM_BANNER, TEAM_EMBLEM } from './teamPaint';

/**
 * La batterie côtière de la tête de pont (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 8a, 24 déc. 2026), âges 3
 * à 5, de -1 à 1. Les pièces tirent vers +z, le large ; le parapet est devant, on arrive par derrière. (Celle du quai des
 * pirates est dans `models/lairCamp.ts`.)
 * - Âge industriel, défense de tirer : une mouette couve sur le plus gros canon de la côte, ses petits ont élu domicile dans la
 *   gueule. La batterie entière marche en chaussettes, un artilleur monte la becquée à l'échelle.
 * - Époque moderne, touché, coulé : entre leurs tourelles, les artilleurs jouent à la bataille navale sur un plateau géant, et un
 *   tricheur regarde par-dessus le paravent à la jumelle.
 * - Âge futuriste, la batterie : c'en est une vraie. Un robot à crête y joue, la grosse caisse est la génératrice, les cymbales
 *   sont les radars, et à chaque coup les fûts lancent leurs fusées en feu d'artifice.
 */
const WHITE = 0xf4f2ee, LIT = 0xffe2a0, STEEL = 0xb8bec6, DARK = 0x24262c, WOOD = C.wood, DWOOD = C.darkwood, GRASS = 0x86a45c;
const ARC: [number, number][] = [[-0.93, 0.42], [-0.55, 0.75], [0, 0.86], [0.55, 0.75], [0.93, 0.42]];

/** Parapet en arc face au large : `n` blocs par pan, leur couronnement, le talus d'herbe devant */
function parapet(f: Lean, h: number, d: number, c: number, cap: number, n: number, bank = true) {
  for (let i = 0; i + 1 < ARC.length; i++) {
    const [ax, az] = ARC[i], [bx, bz] = ARC[i + 1], L = Math.hypot(bx - ax, bz - az), g = f.sub((ax + bx) / 2, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax));
    for (let k = 0; k < n; k++) g.shell('b', L / n - 0.006, h, d, -L / 2 + ((k + 0.5) * L) / n, 0, 0, dk(c, 0.9 + H(k + i * n, 61) * 0.18)); g.shell('b', L + 0.03, 0.022, d + 0.025, 0, h, 0, cap);
    if (i) f.cup(d * 0.66, d * 0.66, h + 0.03, 8, ax, 0, az, cap);
    if (bank && i > 0 && i < 3) g.add(new THREE.BoxGeometry(L, 0.012, 0.09).rotateX(0.85), 0, h * 0.4, d / 2 + 0.025, GRASS);
  }
}
/** Le drapeau du joueur, sa hampe et sa boule */
function pennon(f: Lean, x: number, z: number, h: number, c: number, y = 0) { f.cyl(0.008, 0.012, h, 5, x, y, z, c); f.ball(0.016, x, y + h + 0.008, z, C.gold); f.box(0.24, 0.14, 0.005, x + (x > 0 ? -0.128 : 0.128), y + h - 0.16, z, TEAM_FLAG); }

// ---------- Âge industriel : défense de tirer ----------

/** Mouette tournée vers +z local ; `wings` : ailes ouvertes, `fish` : un poisson au bec */
function gull(f: Lean, x: number, y: number, z: number, ry: number, o: { k?: number; wings?: boolean; fish?: boolean; sit?: boolean } = {}) {
  const g = up(f, y).sub(x, z, ry, o.k ?? 1), b = o.sit || o.wings ? 0.02 : 0.045; g.ball(0.034, 0, b + 0.014, 0, WHITE, false, 0.82, 0.76, 1.3); g.ball(0.021, 0, b + 0.05, 0.034, WHITE); g.shell('b', 0.009, 0.009, 0.028, 0, b + 0.043, 0.062, 0xf2b23a); g.shell('b', 0.02, 0.008, 0.034, 0, b + 0.012, -0.055, DARK); for (const s of [-1, 1]) g.box(0.004, 0.006, 0.006, s * 0.018, b + 0.053, 0.044, DARK);
  for (const s of [-1, 1]) if (o.wings) { g.box(0.09, 0.007, 0.046, s * 0.065, b + 0.034, 0, 0xaab4c0, false, s * 0.35); g.box(0.06, 0.006, 0.034, s * 0.132, b + 0.046, -0.006, DARK, false, -s * 0.12); } else { g.box(0.008, 0.03, 0.074, s * 0.028, b, -0.012, 0xaab4c0, false, s * 0.12); if (!o.sit) g.shell('tb', 0.006, 0.03, 0.006, s * 0.012, 0, 0, 0xf2923a); }
  if (o.fish) fish(g, 0, b + 0.034, 0.074, PI / 2);
}
function fish(f: Lean, x: number, y: number, z: number, ry: number) { const g = up(f, y).sub(x, z, ry); g.add(new THREE.OctahedronGeometry(0.02, 0).scale(0.5, 0.8, 1.7), 0, 0, 0, 0x7ab0d8); g.add(new THREE.ConeGeometry(0.014, 0.022, 3).rotateX(PI / 2), 0, 0, -0.038, 0x7ab0d8); }
/** Obus debout : la douille, l'ogive */
function shell(f: Lean, x: number, y: number, z: number, r: number, h: number, c: number) { f.wall(r, r, h * 0.6, 8, x, y, z, 0xd0a23e); f.wall(r * 0.55, r, h * 0.25, 8, x, y + h * 0.6, z, c); f.cone(r * 0.55, h * 0.15, 8, x, y + h * 0.85, z, c); }

/** Artilleur en shako à plumet */
function gunner(K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO): Lean {
  const g = folk(K, f, x, z, ry, TEAM_A, { legs: 0xe8e4da, ...o }), y = (o.y ?? 0) + 0.176; g.cup(0.024, 0.02, 0.042, 7, 0, y, 0, 0x2a2a34); g.shell('b', 0.034, 0.005, 0.02, 0, y, 0.024, DARK); g.shell('b', 0.01, 0.03, 0.01, 0, y + 0.03, 0.02, 0xd8382c); g.box(0.012, 0.012, 0.004, 0, y + 0.012, 0.023, C.gold); return g;
}
const BR: V3 = [0, 0.4, -0.5], MU: V3 = [0, 0.8, 0.68];
/** Point du canon à la part `t` de sa longueur, de la culasse à la gueule */
const gunAt = (t: number, dy = 0): V3 => [0, BR[1] + (MU[1] - BR[1]) * t + dy, BR[2] + (MU[2] - BR[2]) * t];
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ST = [0xc8bca4, 0xdcbc98, 0xb8b4b0][v], SD = dk(ST, 0.78), TRIM = dk(ST, 1.16), GUN = [0x3c4852, 0x46584a, 0x5c423c][v], ROOF = [0x5d6a78, 0x9a5240, 0x4a6a5c][v], LEG = 0xe8e4da, HAT = 0x2a2a34, S = still(K);
  for (const [x, z, r] of [[-0.55, 0.1, 0.2], [0.6, 0.14, 0.2], [0.05, -0.8, 0.2], [-0.3, 0.6, 0.16], [0.35, 0.6, 0.16]]) dirt(f, x, z, r); cobbles(f, -0.12, 0.16, -0.97, -0.6, 3, 4, 0xb0a898, 63);
  parapet(f, 0.17, 0.13, ST, TRIM, 5);
  // la plate-forme tournante, son rail de fer, l'affût et ses roulettes
  f.cup(0.56, 0.58, 0.05, 18, 0, 0, -0.03, ST); f.wall(0.584, 0.584, 0.012, 18, 0, 0.03, -0.03, SD); f.add(new THREE.RingGeometry(0.42, 0.47, 20).rotateX(-PI / 2), 0, 0.053, -0.03, IRON); for (let k = 0; k < 12; k++) { const a = (k * PI) / 6; f.add(new THREE.PlaneGeometry(0.012, 0.4).rotateX(-PI / 2), Math.sin(a) * 0.2, 0.052, -0.03 + Math.cos(a) * 0.2, SD, false, 0, 0, a); }
  for (const s of [-1, 1]) { const q = new THREE.Shape(); q.moveTo(-0.44, 0.09); q.lineTo(0.3, 0.09); q.lineTo(0.3, 0.17); q.lineTo(0.14, 0.62); q.lineTo(-0.06, 0.62); q.lineTo(-0.44, 0.24); f.add(new THREE.ExtrudeGeometry(q, { depth: 0.045, bevelEnabled: false }).rotateY(-PI / 2), s * 0.165 + 0.0225, 0, 0, dk(GUN, 1.35)); for (const [z, y] of [[-0.3, 0.13], [0.04, 0.13], [0.04, 0.36]]) f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 7).rotateZ(PI / 2), s * 0.192, y + 0.03, z, C.gold); for (const z of [-0.36, 0.24]) f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10).rotateZ(PI / 2), s * 0.165, 0.097, z, DARK); }
  for (const [y, z] of [[0.12, -0.36], [0.12, 0.2], [0.24, -0.38]]) f.box(0.3, 0.05, 0.06, 0, y, z, dk(GUN, 1.15)); f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.43, 9).rotateZ(PI / 2), 0, 0.585, 0.045, IRON);
  { const g = f.sub(0.215, -0.2, PI / 2); g.add(new THREE.TorusGeometry(0.075, 0.009, 4, 12), 0, 0.36, 0, C.gold); for (let k = 0; k < 3; k++) g.box(0.14, 0.01, 0.01, 0, 0.355, 0, C.gold, false, (k * PI) / 3); g.tube([0, 0.36, -0.05], [0, 0.36, 0], 0.012, IRON, false, 5); }
  // le canon géant : le fût qui s'affine, les frettes dorées, la gueule, la culasse
  limb(f, gunAt(0), gunAt(0.42), 0.15, 0.135, GUN, 12); limb(f, gunAt(0.42), gunAt(0.95), 0.12, 0.09, GUN, 12); limb(f, gunAt(0.93), gunAt(1), 0.1, 0.122, dk(GUN, 1.12), 12); for (const [t, r] of [[0.02, 0.158], [0.2, 0.152], [0.42, 0.146], [0.7, 0.112]]) limb(f, gunAt(t - 0.013), gunAt(t + 0.013), r, r, C.gold, 12);
  f.add(new THREE.CircleGeometry(0.15, 12).rotateX(PI + 0.33), ...gunAt(-0.001), dk(GUN, 1.2)); limb(f, gunAt(-0.05), gunAt(0), 0.05, 0.07, IRON, 8); f.ball(0.045, ...gunAt(-0.07), C.gold); f.add(new THREE.RingGeometry(0.082, 0.122, 12).rotateX(-0.33), ...gunAt(1.001), dk(GUN, 1.3)); f.add(new THREE.CircleGeometry(0.085, 12).rotateX(-0.33), ...gunAt(0.985), 0x14161a);
  { const g = gunAt(0.56, 0.0); for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.008, 0.11, 0.11).rotateX(-0.33), s * 0.119, g[1], g[2], TEAM_EMBLEM); }
  // la mouette sur son nid, ses trois petits dans la gueule, le père qui rapporte un poisson
  { const [, y, z] = gunAt(0.9, 0.095); f.wall(0.1, 0.075, 0.045, 9, 0, y, z, 0xc8a868); f.wall(0.075, 0.1, 0.012, 9, 0, y + 0.04, z, 0xe0c488); for (let k = 0; k < 9; k++) { const a = k * 0.7; f.box(0.07, 0.007, 0.007, Math.sin(a) * 0.09, y + 0.015 + H(k, 64) * 0.025, z + Math.cos(a) * 0.09, dk(0xd4b478, 0.8 + H(k, 65) * 0.4), false, H(k, 66) * 0.6 - 0.3, a + 0.3); } gull(f, 0, y + 0.03, z, 0.5, { k: 1.9, sit: true });
    for (const [dx, dy] of [[-0.04, -0.02], [0.038, -0.024], [0, 0.026]]) { const m = gunAt(1.012); f.ball(0.026, dx, m[1] + dy, m[2] - 0.004, 0xd8d0c0); f.add(new THREE.ConeGeometry(0.012, 0.026, 4).rotateX(PI / 2 - 0.5), dx, m[1] + dy + 0.006, m[2] + 0.03, 0xf2a03a); for (const s of [-1, 1]) f.box(0.005, 0.006, 0.004, dx + s * 0.011, m[1] + dy + 0.008, m[2] + 0.02, DARK); }
    const pv = f.w(0, 1.18, 0.35), g = f.on(K.turn(pv, [0, 1, 0], 0.16), pv); gull(g, 0.42, 1.14, 0.35, 0, { k: 1.6, wings: true, fish: true }); }
  // l'artilleur qui monte la becquée, l'échelle double posée au bord de la plate-forme
  { const x = 0.26, z = 0.62; for (const s of [-1, 1]) { f.tube([x - 0.035, 0, z + s * 0.09], [x - 0.02, 0.46, z + s * 0.012], 0.008, WOOD, false, 4); f.tube([x + 0.035, 0, z + s * 0.09], [x + 0.02, 0.46, z + s * 0.012], 0.008, WOOD, false, 4); } for (let k = 1; k < 6; k++) for (const s of [-1, 1]) f.shell('d', 0.06, 0.008, 0.012, x, k * 0.08, z + s * (0.09 - k * 0.0135), dk(WOOD, 0.85)); f.shell('b', 0.07, 0.012, 0.06, x, 0.46, z, WOOD); const g = gunner(K, up(f, 0.472), x, z, -1.15, { L: [-0.04, 0.09, 0.02], R: [0.012, 0.22, 0.05], work: { s: 1, amp: 0.25, freq: 0.9, tool: (h, m) => fish(h, m[0], m[1] + 0.012, m[2] + 0.024, 0) } }); g.cup(0.022, 0.016, 0.03, 6, -0.045, 0.055, 0.025, STEEL); }
  // « chut ! » : le sergent un doigt sur la bouche, la pancarte à la mouette
  { const g = folk(S, up(f, 0.05), -0.36, 0.36, 0.5, TEAM_A, { legs: LEG, hat: 'cap', hatColor: HAT, beard: [0x5a3a24, 0.012, 0.034], L: [-0.055, 0.14, 0.03], R: [0.004, 0.148, 0.034] }); g.box(0.006, 0.026, 0.006, 0.004, 0.142, 0.036, 0xe8b894); }
  { const g = f.sub(-0.62, 0.52, 0.3); g.shell('tb', 0.014, 0.26, 0.014, 0, 0, -0.008, WOOD); g.add(new THREE.CylinderGeometry(0.095, 0.095, 0.012, 14).rotateX(PI / 2), 0, 0.33, 0, WHITE); g.add(new THREE.TorusGeometry(0.086, 0.012, 4, 14), 0, 0.33, 0.006, 0xd8382c); g.box(0.075, 0.02, 0.006, -0.004, 0.31, 0.008, DARK); g.box(0.03, 0.03, 0.006, -0.036, 0.296, 0.008, DARK); g.box(0.16, 0.016, 0.006, 0, 0.322, 0.012, 0xd8382c, false, -0.75); }
  // les porteurs d'obus en chaussettes, sur la pointe des pieds ; leurs bottes en rang, celui qui va éternuer
  { const g = f.sub(-0.66, 0.16, 0.35); for (const s of [-1, 1]) { const m = gunner(K, g, 0, s * 0.105, 0, { y: 0.012, L: [-0.045, 0.07, 0.0], R: [0.045, 0.07, 0.0], step: 0.022 }); for (const t of [-1, 1]) m.shell('b', 0.018, 0.012, 0.03, t * 0.014, 0.0, t * 0.022 + 0.004, 0xd8382c); g.tube([s * 0.045, 0.082, -0.14], [s * 0.045, 0.082, 0.14], 0.005, WOOD, false, 3); } g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8, 1, true).rotateX(PI / 2), 0, 0.105, -0.01, 0xd0a23e); g.add(new THREE.ConeGeometry(0.03, 0.07, 8).rotateX(PI / 2), 0, 0.105, 0.085, 0xd8382c); }
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const x = -0.9 + (s > 0 ? 0.022 : 0), z = 0.0 + k * 0.05; f.shell('b', 0.014, 0.036, 0.016, x, 0, z, DARK, false, 0, PI / 2); f.shell('b', 0.026, 0.012, 0.016, x + 0.0, 0, z, DARK); }
  { gunner(S, f, 0.66, 0.36, -0.5, { L: [-0.012, 0.155, 0.045], R: [0.014, 0.15, 0.045] }); gunner(K, f, 0.76, 0.3, -1.1, { L: [-0.03, 0.17, 0.075], R: [0.03, 0.17, 0.075], step: 0.026 }); }
  // la tour du guetteur (à gauche au fond), sa lanterne ; la poudrière sous sa butte (à droite), sa lampe
  { const g = f.sub(-0.68, -0.62); g.shell('b', 0.4, 0.05, 0.38, 0, 0, 0, SD); g.shell('tb', 0.34, 0.42, 0.32, 0, 0.05, 0, ST); g.shell('b', 0.38, 0.024, 0.36, 0, 0.46, 0, TRIM); for (const s of [-1, 1]) for (const t of [-1, 1]) g.shell('tb', 0.024, 0.2, 0.024, s * 0.15, 0.484, t * 0.14, DWOOD); for (let k = 0; k < 4; k++) { const q = g.sub(0, 0, (k * PI) / 2); q.shell('', 0.32, 0.012, 0.012, 0, 0.56, k % 2 ? 0.15 : 0.14, DWOOD); }
    for (let k = 0; k < 4; k++) { const r0 = 0.24 * (1 - k / 4), r1 = 0.24 * (1 - (k + 1) / 4); g.add(new THREE.CylinderGeometry((r1 + 0.004) * 1.414, (r0 + 0.012) * 1.414, 0.05, 4, 1, true).rotateY(PI / 4), 0, 0.705 + k * 0.045, 0, dk(ROOF, 0.9 + (k % 2) * 0.14)); }
    g.plate(0.11, 0.2, 0.008, 0.06, 0.05, 0.16, 0x4a3426); g.plate(0.14, 0.02, 0.016, 0.06, 0.25, 0.16, TRIM); g.plate(0.07, 0.09, 0.006, -0.09, 0.2, 0.16, LIT, true); g.plate(0.09, 0.012, 0.014, -0.09, 0.19, 0.16, TRIM); { const q = g.sub(0.17, 0, PI / 2); q.plate(0.07, 0.09, 0.006, 0, 0.2, 0, LIT, true); q.plate(0.09, 0.012, 0.014, 0, 0.19, 0, TRIM); } g.box(0.1, 0.17, 0.005, -0.09, 0.3, 0.163, TEAM_BANNER);
    g.box(0.04, 0.05, 0.04, 0, 0.62, 0, 0xffd890, true); const m = folk(K, up(g, 0.484), 0.05, 0.06, 0.5, TEAM_A, { legs: LEG, hat: 'cap', hatColor: HAT, L: [-0.014, 0.16, 0.06], R: [0.016, 0.16, 0.045] }); limb(m, [0, 0.162, 0.03], [0, 0.175, 0.13], 0.008, 0.013, C.gold, 6); }
  { const g = f.sub(0.62, -0.66); g.add(new THREE.SphereGeometry(0.33, 10, 4, 0, PI * 2, 0, PI / 2).scale(1, 0.85, 0.86), 0, 0, -0.02, GRASS); g.add(new THREE.SphereGeometry(0.2, 7, 3, 0, PI * 2, 0, PI / 2), -0.14, 0.02, -0.08, dk(GRASS, 1.1)); g.shell('b', 0.34, 0.24, 0.06, 0, 0, 0.24, ST); g.shell('b', 0.38, 0.026, 0.08, 0, 0.24, 0.24, TRIM); for (const s of [-1, 1]) g.shell('b', 0.05, 0.16, 0.14, s * 0.19, 0, 0.26, SD); g.plate(0.14, 0.18, 0.008, 0, 0, 0.27, 0x3a4048); for (const y of [0.04, 0.13]) g.plate(0.14, 0.012, 0.014, 0, y, 0.27, 0x6a7078); g.box(0.034, 0.045, 0.03, 0, 0.255, 0.28, LIT, true); g.cyl(0.018, 0.018, 0.09, 6, 0.1, 0.24, 0, IRON); g.cone(0.03, 0.02, 6, 0.1, 0.33, 0, IRON); for (let k = 0; k < 6; k++) tuft(up(g, 0.2 + H(k, 68) * 0.07), -0.12 + k * 0.05, -0.05 - H(k, 67) * 0.08, k); }
  // les obus en rang, leurs mouettes ; l'écouvillon ; le trompette et son bouchon
  for (let k = 0; k < 6; k++) shell(f, 0.68 + (k % 3) * 0.085, 0, -0.14 + Math.floor(k / 3) * 0.085, 0.036, 0.19, k % 2 ? 0xd8382c : 0x3a4a5a); gull(f, 0.765, 0.19, -0.055, -0.6, { k: 1.4 }); gull(f, 0.56, 0.19, 0.775, 0.4, { k: 1.4 }); gull(f, -0.24, 0.19, 0.85, -0.5, { k: 1.4 });
  { const m = gunner(S, f, 0.36, -0.42, 0.8, { L: [-0.02, 0.13, 0.06], R: [0.016, 0.14, 0.05] }); limb(m, [0, 0.14, 0.03], [0, 0.145, 0.11], 0.006, 0.01, C.gold, 5); limb(m, [0, 0.145, 0.11], [0, 0.147, 0.145], 0.012, 0.03, C.gold, 7); m.ball(0.026, 0, 0.147, 0.15, 0xc89a68); }
  pennon(f, 0.92, 0.2, 0.96, IRON); for (const x of [-0.42, 0.42]) { const z = x < 0 ? -0.86 : -0.95; f.cyl(0.008, 0.012, 0.3, 5, x, 0, z, IRON); f.box(0.036, 0.046, 0.036, x, 0.3, z, LIT, true); f.cone(0.03, 0.028, 4, x, 0.346, z, IRON); }
  f.tube([-0.3, 0.0, -0.62], [-0.44, 0.34, -0.58], 0.006, WOOD, false, 4); f.add(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 7).rotateZ(0.39), -0.45, 0.36, -0.578, 0x8a6a48); for (const [x, z] of [[-0.94, -0.3], [0.93, -0.92], [-0.93, -0.93], [0.93, 0.5]]) tuft(f, x, z, Math.round(x * 8) + 12);
}
function far3(q: Parts, v: number) {
  const f = new Lean(q), ST = [0xc8bca4, 0xdcbc98, 0xb8b4b0][v], TRIM = dk(ST, 1.16), GUN = [0x3c4852, 0x46584a, 0x5c423c][v], ROOF = [0x5d6a78, 0x9a5240, 0x4a6a5c][v];
  parapet(f, 0.17, 0.13, ST, TRIM, 1, false); f.cup(0.56, 0.58, 0.05, 12, 0, 0, -0.03, ST); for (const s of [-1, 1]) { f.shell('b', 0.045, 0.3, 0.6, s * 0.165, 0.06, -0.06, dk(GUN, 1.35)); f.shell('b', 0.045, 0.28, 0.24, s * 0.165, 0.34, 0.04, dk(GUN, 1.35)); }
  limb(f, gunAt(0), gunAt(0.42), 0.15, 0.135, GUN, 8); limb(f, gunAt(0.42), gunAt(1), 0.12, 0.1, GUN, 8); limb(f, gunAt(0.95), gunAt(1), 0.122, 0.122, dk(GUN, 1.2), 8); for (const [t, r] of [[0.02, 0.158], [0.42, 0.146]]) limb(f, gunAt(t - 0.016), gunAt(t + 0.016), r, r, C.gold, 8); f.add(new THREE.CircleGeometry(0.15, 8).rotateX(PI + 0.33), ...gunAt(-0.001), dk(GUN, 1.2)); f.add(new THREE.CircleGeometry(0.11, 8).rotateX(-0.33), ...gunAt(1.002), 0x14161a);
  { const [, y, z] = gunAt(0.9, 0.095); f.cup(0.1, 0.075, 0.05, 6, 0, y, z, 0xd4b478); f.ball(0.065, 0, y + 0.08, z, WHITE, false, 0.9, 0.9, 1.2, 0); f.box(0.05, 0.05, 0.05, 0.03, y + 0.12, z + 0.06, WHITE); }
  { const g = f.sub(-0.68, -0.62); g.shell('b', 0.36, 0.47, 0.34, 0, 0, 0, ST); g.shell('tb', 0.3, 0.22, 0.28, 0, 0.47, 0, DWOOD); g.add(new THREE.CylinderGeometry(0, 0.355, 0.19, 4, 1, true).rotateY(PI / 4), 0, 0.78, 0, ROOF); g.plate(0.11, 0.2, 0.01, 0.06, 0.03, 0.17, 0x4a3426); g.plate(0.07, 0.09, 0.01, -0.09, 0.2, 0.17, LIT, true); g.box(0.1, 0.17, 0.01, -0.09, 0.3, 0.175, TEAM_BANNER); }
  { const g = f.sub(0.62, -0.66); g.add(new THREE.SphereGeometry(0.33, 7, 3, 0, PI * 2, 0, PI / 2).scale(1, 0.85, 0.86), 0, 0, -0.02, GRASS); g.shell('b', 0.36, 0.26, 0.08, 0, 0, 0.24, ST); g.plate(0.14, 0.18, 0.01, 0, 0, 0.28, 0x3a4048); g.box(0.034, 0.045, 0.03, 0, 0.255, 0.29, LIT, true); }
  f.shell('b', 0.26, 0.17, 0.12, 0.765, 0, -0.1, 0xd0a23e); f.shell('tb', 0.05, 0.46, 0.14, 0.26, 0, 0.62, WOOD); f.box(0.18, 0.18, 0.014, -0.62, 0.24, 0.52, 0xe8b0a8, false, 0, 0.3); f.box(0.018, 0.96, 0.018, 0.92, 0, 0.2, IRON); f.box(0.24, 0.14, 0.006, 0.79, 0.8, 0.2, TEAM_FLAG);
  for (const [x, z, y] of [[0.26, 0.62, 0.53], [-0.36, 0.36, 0.1], [-0.69, 0.06, 0.06], [-0.62, 0.26, 0.06], [0.66, 0.36, 0.06], [0.76, 0.3, 0.06], [0.36, -0.42, 0.06], [-0.63, -0.56, 0.55]]) blob(f, x, z, y, TEAM_A);
}

// ---------- Époque moderne : touché, coulé ----------

const SEA = [0x2f7fb8, 0x2a8f9a, 0x3a6ac0];
/** Navire de jeu : coque pointue, château, tourelles ; long de `n` cases, la proue vers +z local */
function toy(f: Lean, x: number, z: number, ry: number, n: number, c: number) {
  const g = up(f, 0.05).sub(x, z, ry), L = n * 0.083; g.shell('bf', 0.05, 0.026, L * 0.72, 0, 0, -L * 0.12, c); g.add(new THREE.CylinderGeometry(0.0354, 0.0354, 0.026, 4, 1).rotateY(0).scale(0.72, 1, 1.5), 0, 0.013, L * 0.24, c); g.shell('b', 0.032, 0.024, L * 0.26, 0, 0.026, -L * 0.1, dk(c, 1.18)); g.cyl(0.007, 0.007, 0.04, 5, 0, 0.05, -L * 0.1, dk(c, 0.6)); if (n > 2) for (const s of [-1, 1]) { g.cup(0.013, 0.015, 0.014, 6, 0, 0.026, s * L * 0.2 - L * 0.05, dk(c, 0.75)); g.box(0.005, 0.005, 0.03, 0, 0.034, s * L * 0.2 - L * 0.05 + 0.02, dk(c, 0.6)); }
}
/** Tourelle à deux tubes sur sa cuve de béton, tirant vers +z */
function turret(f: Lean, x: number, z: number, ry: number, c: number, conc: number) {
  const g = f.sub(x, z, ry); g.cup(0.25, 0.27, 0.07, 14, 0, 0, 0, conc); g.add(new THREE.RingGeometry(0.17, 0.2, 14).rotateX(-PI / 2), 0, 0.072, 0, DARK);
  const s = new THREE.Shape(); s.moveTo(-0.15, -0.14); s.lineTo(0.15, -0.14); s.lineTo(0.165, 0.02); s.lineTo(0.1, 0.16); s.lineTo(-0.1, 0.16); s.lineTo(-0.165, 0.02); g.add(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }).rotateX(PI / 2).translate(0, 0.12, 0), 0, 0.074, 0, c); g.add(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }).rotateX(PI / 2).scale(0.8, 1, 0.8), 0, 0.214, -0.01, dk(c, 1.14));
  for (const t of [-1, 1]) { g.box(0.06, 0.06, 0.05, t * 0.055, 0.112, 0.15, dk(c, 0.75)); const a: V3 = [t * 0.055, 0.145, 0.16], b: V3 = [t * 0.055, 0.225, 0.44]; limb(g, a, b, 0.024, 0.018, dk(c, 0.85), 8); limb(g, [t * 0.055, 0.2, 0.36], [t * 0.055, 0.236, 0.48], 0.026, 0.026, DARK, 8); g.add(new THREE.CircleGeometry(0.0255, 8).rotateX(-0.28), t * 0.055, 0.2365, 0.482, 0x0c0e10); }
  g.cup(0.04, 0.042, 0.014, 8, 0.06, 0.214, -0.06, dk(c, 0.7)); g.box(0.09, 0.04, 0.03, -0.07, 0.214, 0.03, dk(c, 0.7)); g.box(0.07, 0.02, 0.006, -0.07, 0.224, 0.046, 0x9ad0e8, true); for (const t of [-1, 1]) g.sub(t * 0.158, -0.06, (t * PI) / 2).plate(0.09, 0.09, 0.006, 0, 0.088, 0, TEAM_EMBLEM); for (let k = 0; k < 3; k++) g.box(0.12, 0.012, 0.012, 0, 0.1 + k * 0.03, -0.144, dk(c, 0.65));
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), CONC = 0xc8c6bc, CD = 0x9a9a94, OLIVE = [0x6e7a4c, 0x9a8660, 0x5e7670][v], OD = dk(OLIVE, 0.62), BLUE = SEA[v], RED = [0xd84a3a, 0xe08a2e, 0xc84a7a][v], S = still(K);
  f.box(1.84, 0.004, 1.3, 0, -0.008, -0.24, 0xb8b4a6); for (const [x, z, r] of [[-0.25, 0.62, 0.15], [0.25, 0.62, 0.15]]) dirt(f, x, z, r); parapet(f, 0.13, 0.12, CONC, dk(CONC, 1.1), 3);
  turret(f, -0.62, 0.4, -0.12, OLIVE, CONC); turret(f, 0.62, 0.4, 0.12, OLIVE, CONC);
  // le plateau : deux mers quadrillées, leurs rebords, le paravent du milieu et ses deux grilles de tir
  const bz = -0.24, W = 0.56, D = 0.74, X0 = 0.03, NX = 6, NZ = 8;
  for (const s of [-1, 1]) {
    const cx = s * (X0 + W / 2), c = s < 0 ? TEAM_A : RED; f.shell('b', W + 0.02, 0.05, D + 0.06, cx, 0, bz, c); f.add(new THREE.PlaneGeometry(W - 0.04, D).rotateX(-PI / 2), cx, 0.052, bz, BLUE);
    for (let i = 0; i <= NX; i++) mark(f, cx - (W - 0.04) / 2 + (i * (W - 0.04)) / NX, bz, 0.006, D, 0xcfe8f4, 0.0535); for (let i = 0; i <= NZ; i++) mark(f, cx, bz - D / 2 + (i * D) / NZ, W - 0.04, 0.006, 0xcfe8f4, 0.0535);
    const g = f.sub(s * 0.018, bz, (s * PI) / 2); g.plate(D, 0.36, 0.01, 0, 0.05, 0, c); g.plate(D - 0.05, 0.31, 0.013, 0, 0.075, 0, BLUE); for (let i = 1; i < NZ; i++) g.plate(0.005, 0.31, 0.0145, -D / 2 + 0.025 + (i * (D - 0.05)) / NZ, 0.075, 0, 0xcfe8f4); for (let i = 1; i < 5; i++) g.plate(D - 0.05, 0.005, 0.0145, 0, 0.075 + i * 0.062, 0, 0xcfe8f4);
    for (let k = 0; k < 11; k++) { const i = Math.floor(H(k, 71 + s) * NZ), j = Math.floor(H(k, 73 + s) * 5), hit = k % 3 === 0; g.box(0.034, 0.034, 0.02, -D / 2 + 0.025 + ((i + 0.5) * (D - 0.05)) / NZ, 0.089 + j * 0.062, 0.016, hit ? 0xff4a3a : WHITE, hit ? 'neon' : false); }
  }
  f.shell('b', 0.036, 0.016, D + 0.02, 0, 0.41, bz, WHITE); for (const s of [-1, 1]) f.shell('b', 0.05, 0.42, 0.03, 0, 0, bz + s * (D / 2 + 0.015), WHITE);
  const cell = (s: number, i: number, j: number): [number, number] => [s * (X0 + 0.02) + s * ((i + 0.5) * (W - 0.04)) / NX, bz - D / 2 + ((j + 0.5) * D) / NZ];
  // les flottes, les pions : blanc à l'eau, rouge touché ; un navire qui brûle, un autre retourné
  for (const [s, i, j, ry, n] of [[-1, 4.4, 2, 0, 4], [-1, 1, 5, 0, 3], [-1, 3.4, 6, PI / 2, 3], [1, 1, 2, 0, 4], [1, 4, 5, 0, 3], [1, 2.5, 6.5, PI / 2, 2]]) { const [x, z] = cell(s, i, j); toy(f, x, z, ry, n, s < 0 ? 0xc8d0d8 : 0x8a949e); }
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const hit = k < 3, [x, z] = hit ? cell(s, s < 0 ? 1 : 4, 4 + k) : cell(s, Math.floor(H(k, 75 + s) * NX), Math.floor(H(k, 77 + s) * 4)); f.cyl(0.007, 0.007, 0.05, 5, x, hit ? 0.085 : 0.05, z, hit ? 0xff4a3a : WHITE); f.ball(0.019, x, (hit ? 0.085 : 0.05) + 0.055, z, hit ? 0xff4a3a : WHITE, hit ? 'neon' : false, 1, 1, 1, 0); }
  // les joueurs : l'équipe de gauche et son annonce, le tricheur en haut de l'échelle ; ceux de droite, les bras au ciel
  { const g = folk(K, f, -0.68, -0.18, 1.45, OLIVE, { legs: OD, hat: 'cap', hatColor: TEAM_A, L: [-0.02, 0.2, 0.04], R: [0.03, 0.2, 0.04] }); g.shell('tb', 0.012, 0.16, 0.012, 0.005, 0.15, 0.05, WOOD); const s = up(g, 0.31).sub(0.005, 0.05, -1.0); s.box(0.2, 0.13, 0.012, 0, 0, 0, WHITE); neonWord(s, 'C4', 0, 0.02, 0.008, 1.1, 0x2a3a6a, 0x2a3a6a, false); }
  { const x = -0.1, z = bz + 0.17; for (const s of [-1, 1]) f.tube([x - 0.1, 0.05, z + s * 0.035], [x + 0.055, 0.42, z + s * 0.035], 0.008, WOOD, false, 4); for (let k = 1; k < 6; k++) f.shell('', 0.01, 0.009, 0.07, x - 0.1 + k * 0.026, 0.05 + k * 0.062, z, dk(WOOD, 0.85)); const g = folk(S, up(f, 0.27), x - 0.02, z, PI / 2, OLIVE, { legs: OD, hat: 'cap', hatColor: TEAM_A, L: [-0.018, 0.162, 0.045], R: [0.018, 0.162, 0.045] }); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.014, 0.011, 0.045, 6).rotateX(PI / 2), s * 0.014, 0.162, 0.05, DARK); }
  folk(K, f, -0.68, -0.42, 1.2, OLIVE, { legs: OD, hat: 'helmet', hatColor: OD, L: [-0.03, 0.13, 0.05], R: [0.014, 0.15, 0.04] }); folk(K, f, -0.4, 0.2, 2.7, OLIVE, { legs: OD, hat: 'cap', hatColor: TEAM_A, L: [-0.05, 0.1, 0.01], R: [0.03, 0.12, 0.07], work: { s: 1, amp: 0.4, freq: 1 } });
  folk(K, f, 0.69, -0.12, -1.4, OLIVE, { legs: OD, hat: 'cap', hatColor: RED, L: [-0.05, 0.22, 0.01], R: [0.05, 0.22, 0.01], work: { s: 1, amp: 0.4, freq: 1.7, axis: [0, 0, 1] } }); folk(S, f, 0.69, -0.34, -1.7, OLIVE, { legs: OD, hat: 'cap', hatColor: RED, L: [-0.022, 0.168, 0.03], R: [0.022, 0.168, 0.03] }); folk(K, f, 0.42, 0.2, -2.6, OLIVE, { legs: OD, hat: 'cap', hatColor: RED, L: [-0.045, 0.1, 0.01], R: [0.01, 0.13, 0.09], work: { s: 1, amp: 0.25, freq: 2.1 } });
  // le général, arbitre, en haut de sa chaise
  { const g = f.sub(0, 0.3, PI); for (const s of [-1, 1]) for (const t of [-1, 1]) g.tube([s * 0.075, 0, t * 0.07], [s * 0.045, 0.34, t * 0.04], 0.008, WHITE, false, 4); for (let k = 1; k < 4; k++) g.shell('', 0.13 - k * 0.012, 0.008, 0.01, 0, k * 0.08, 0.065 - k * 0.008, WHITE); g.shell('', 0.11, 0.014, 0.1, 0, 0.34, 0, WHITE); g.shell('b', 0.11, 0.1, 0.012, 0, 0.354, -0.046, TEAM_B); const m = folk(S, up(g, 0.354), 0, 0, 0, 0x5a6a3e, { sit: true, y: 0, legs: OD, hat: 'cap', hatColor: 0x3e4a30, beard: [0xd8d4c8, 0.01, 0.03], L: [-0.055, 0.1, 0.05], R: [0.012, 0.09, 0.06] }); m.box(0.05, 0.036, 0.005, 0.0, 0.06, 0.07, 0xd8b070, false); }
  // au fond : la tour de tir et son radar (à gauche), le magasin sous sa butte (à droite)
  { const g = f.sub(-0.68, -0.79); g.shell('b', 0.42, 0.04, 0.34, 0, 0, 0, CD); g.shell('tb', 0.36, 0.54, 0.28, 0, 0.04, 0, CONC); g.shell('b', 0.42, 0.03, 0.34, 0, 0.56, 0, CD); for (const y of [0.2, 0.38]) g.shell('', 0.365, 0.008, 0.285, 0, y, 0, CD); g.plate(0.32, 0.07, 0.008, 0, 0.44, 0.14, LIT, true); for (const x of [-0.08, 0.08]) g.plate(0.01, 0.07, 0.014, x, 0.44, 0.14, OD); { const q = g.sub(0.18, 0, PI / 2); q.plate(0.24, 0.07, 0.008, 0, 0.44, 0, LIT, true); q.plate(0.01, 0.07, 0.014, 0, 0.44, 0, OD); } g.plate(0.11, 0.2, 0.01, 0.08, 0.04, 0.14, OD); g.plate(0.15, 0.016, 0.05, 0.08, 0.25, 0.14, CD); g.box(0.1, 0.2, 0.005, -0.09, 0.2, 0.146, TEAM_BANNER);
    const pv = g.w(-0.06, 0.72, 0), q = g.on(K.turn(pv, [0, 1, 0], 0.28), pv); g.cyl(0.014, 0.022, 0.12, 6, -0.06, 0.59, 0, OD); q.box(0.26, 0.09, 0.014, -0.06, 0.7, 0.016, 0xd8dcd8); for (let k = 0; k < 4; k++) q.plate(0.24, 0.006, 0.004, -0.06, 0.712 + k * 0.02, 0.023, 0x7a8288); q.box(0.03, 0.05, 0.03, -0.06, 0.71, -0.01, OD); g.cyl(0.005, 0.007, 0.3, 4, 0.14, 0.59, -0.08, OD); g.ball(0.013, 0.14, 0.9, -0.08, 0xff4a4a, 'neon'); }
  { const g = f.sub(0.62, -0.8); g.add(new THREE.CylinderGeometry(0.26, 0.26, 0.56, 9, 1, false, 0, PI).rotateZ(PI / 2).rotateY(0).scale(1, 0.8, 0.62), 0, 0, -0.02, GRASS); g.shell('b', 0.56, 0.2, 0.05, 0, 0, 0.13, CONC); g.shell('b', 0.6, 0.026, 0.08, 0, 0.2, 0.13, CD); g.plate(0.2, 0.16, 0.01, -0.12, 0, 0.155, OD); for (let k = 0; k < 4; k++) g.plate(0.2, 0.008, 0.016, -0.12, 0.02 + k * 0.04, 0.155, dk(OD, 1.4)); for (let k = 0; k < 5; k++) g.box(0.044, 0.022, 0.006, -0.21 + k * 0.045, 0.17, 0.158, k % 2 ? DARK : 0xf2c23a); g.plate(0.1, 0.05, 0.008, 0.14, 0.09, 0.155, LIT, true); for (let k = 0; k < 3; k++) shell(g, 0.06 + k * 0.075, 0, 0.21, 0.028, 0.15, 0xd8382c); }
  // le drapeau, les projecteurs, la guirlande du tournoi, les sacs de sable
  pennon(f, 0.92, -0.42, 0.74, 0xdcdcd4); for (const s of [-1, 1]) { f.cyl(0.009, 0.014, 0.6, 5, s * 0.92, 0, s < 0 ? -0.1 : -0.58, OD); const g = f.sub(s * 0.92, s < 0 ? -0.1 : -0.58, -s * 1.2); g.box(0.1, 0.05, 0.03, 0, 0.6, 0, OD); g.box(0.085, 0.036, 0.008, 0, 0.607, 0.018, 0xfff1c9, true); }
  garland(f, [-0.92, 0.57, -0.1], [0, 0.62, -0.62], 6, 3, 0.05); garland(f, [0, 0.62, -0.62], [0.92, 0.57, -0.58], 6, 4, 0.05); f.shell('tb', 0.014, 0.62, 0.014, 0, 0, -0.64, WHITE);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4 - r; k++) f.shell('b', 0.098, 0.036, 0.055, -0.15 + k * 0.1 + r * 0.05, r * 0.035, 0.7, dk(0xc8b488, 0.86 + H(k + r * 4, 12) * 0.2)); for (const [x, z] of [[-0.94, -0.94], [0.95, -0.95], [-0.94, 0.12], [0.94, 0.1]]) tuft(f, x, z, Math.round(x * 9) + 12);
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), CONC = 0xc8c6bc, CD = 0x9a9a94, OLIVE = [0x6e7a4c, 0x9a8660, 0x5e7670][v], OD = dk(OLIVE, 0.62), BLUE = SEA[v], RED = [0xd84a3a, 0xe08a2e, 0xc84a7a][v], bz = -0.24, W = 0.56, D = 0.74;
  f.box(1.84, 0.004, 1.3, 0, -0.008, -0.24, 0xb8b4a6); parapet(f, 0.13, 0.12, CONC, dk(CONC, 1.1), 1, false);
  for (const s of [-1, 1]) { const g = f.sub(s * 0.62, 0.4, s * 0.12); g.cup(0.25, 0.27, 0.07, 9, 0, 0, 0, CONC); g.shell('b', 0.3, 0.14, 0.28, 0, 0.074, 0, OLIVE); for (const t of [-1, 1]) limb(g, [t * 0.055, 0.145, 0.13], [t * 0.055, 0.236, 0.48], 0.026, 0.024, dk(OLIVE, 0.6), 5);
    const cx = s * (0.03 + W / 2), c = s < 0 ? TEAM_A : RED; f.shell('b', W + 0.02, 0.05, D + 0.06, cx, 0, bz, c); f.add(new THREE.PlaneGeometry(W - 0.04, D).rotateX(-PI / 2), cx, 0.052, bz, BLUE); for (let i = 1; i < 3; i++) mark(f, cx - 0.26 + i * 0.173, bz, 0.01, D, 0xcfe8f4, 0.0545); for (let i = 1; i < 4; i++) mark(f, cx, bz - D / 2 + i * 0.185, W - 0.04, 0.01, 0xcfe8f4, 0.0545);
    const h = f.sub(s * 0.018, bz, (s * PI) / 2); h.plate(D, 0.36, 0.01, 0, 0.05, 0, c); h.plate(D - 0.05, 0.31, 0.014, 0, 0.075, 0, BLUE); for (let k = 0; k < 4; k++) h.box(0.05, 0.05, 0.02, -0.25 + k * 0.16, 0.11 + H(k, 9) * 0.2, 0.016, k % 2 ? 0xff4a3a : WHITE, k % 2 ? 'neon' : false); }
  for (const [x, z, ry, l] of [[-0.42, -0.42, 0, 0.3], [-0.17, -0.1, 0, 0.22], [-0.33, 0.04, PI / 2, 0.22], [0.17, -0.42, 0, 0.3], [0.42, -0.1, 0, 0.22]]) f.shell('b', 0.05, 0.05, l, x, 0.05, z, x < 0 ? 0xc8d0d8 : 0x8a949e, false, 0, ry); f.shell('b', 0.05, 0.42, D + 0.05, 0, 0, bz, WHITE);
  { const g = f.sub(-0.68, -0.79); g.shell('b', 0.36, 0.57, 0.28, 0, 0, 0, CONC); g.shell('b', 0.42, 0.03, 0.34, 0, 0.56, 0, CD); g.plate(0.32, 0.07, 0.01, 0, 0.44, 0.14, LIT, true); g.plate(0.11, 0.2, 0.01, 0.08, 0.02, 0.14, OD); g.box(0.1, 0.2, 0.01, -0.09, 0.2, 0.146, TEAM_BANNER); } { const g = f.sub(0.62, -0.8); g.add(new THREE.CylinderGeometry(0.26, 0.26, 0.56, 6, 1, false, 0, PI).rotateZ(PI / 2).scale(1, 0.8, 0.62), 0, 0, -0.02, GRASS); g.shell('b', 0.58, 0.22, 0.06, 0, 0, 0.13, CONC); g.plate(0.2, 0.16, 0.01, -0.12, 0, 0.16, OD); g.plate(0.1, 0.05, 0.01, 0.14, 0.09, 0.16, LIT, true); }
  f.shell('tb', 0.12, 0.35, 0.12, 0, 0, 0.3, WHITE); f.box(0.18, 0.13, 0.014, -0.6, 0.3, -0.18, WHITE, false, 0, 0.45); f.box(0.018, 0.74, 0.018, 0.92, 0, -0.42, 0xdcdcd4); f.box(0.24, 0.14, 0.006, 0.79, 0.58, -0.42, TEAM_FLAG); for (const [x, z, y] of [[-0.68, -0.18, 0.06], [-0.68, -0.42, 0.06], [-0.4, 0.2, 0.06], [0.69, -0.12, 0.06], [0.69, -0.34, 0.06], [0.42, 0.2, 0.06], [-0.12, -0.07, 0.33], [0, 0.3, 0.36]]) blob(f, x, z, y, OLIVE);
}

// ---------- Âge futuriste : la batterie ----------

/** Hauteur de l'estrade du batteur : on lui voit la tête entre les toms */
const RISE = 0.17;
/** Fût debout : la caisse, ses cercles, ses tirants, la peau lumineuse ; `n` fusées dépassent de la peau si demandé */
function drum(f: Lean, r: number, h: number, y: number, c: number, rim: number, glow: number, seg = 14) {
  f.wall(r, r, h, seg, 0, y, 0, c); for (const t of [0.0, 1]) f.wall(r + 0.012, r + 0.012, 0.028, seg, 0, y + t * (h - 0.028), 0, rim); f.add(new THREE.CircleGeometry(r + 0.012, seg).rotateX(-PI / 2), 0, y + h, 0, WHITE); f.add(new THREE.RingGeometry(r * 0.8, r * 0.9, seg).rotateX(-PI / 2), 0, y + h + 0.002, 0, glow, 'neon');
  for (let k = 0; k < 6; k++) { const a = (k * PI) / 3 + 0.3; f.shell('tb', 0.012, h - 0.05, 0.012, Math.sin(a) * (r + 0.008), y + 0.025, Math.cos(a) * (r + 0.008), rim, false, 0, a); f.box(0.024, 0.04, 0.02, Math.sin(a) * (r + 0.008), y + h * 0.5 - 0.02, Math.cos(a) * (r + 0.008), rim, false, 0, a); }
}
/** Cymbale-radar : le pied, le grand disque doré qui penche, sa tranche de lumière */
function cymbal(f: Lean, x: number, z: number, h: number, r: number, tilt: number, ry: number, glow: number) {
  for (let k = 0; k < 3; k++) { const a = (k * PI * 2) / 3; f.tube([x + Math.sin(a) * 0.09, 0.04, z + Math.cos(a) * 0.09], [x, 0.2, z], 0.008, STEEL, false, 4); } f.cyl(0.01, 0.012, h - 0.16, 5, x, 0.18, z, STEEL); const g = f.sub(x, z, ry); g.add(new THREE.CylinderGeometry(0.035, r, 0.035, 16, 1).rotateX(tilt), 0, h + 0.015, 0, 0xf2c23a); g.add(new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.01, 16, 1, true).rotateX(tilt), 0, h - 0.003, 0, glow, 'neon'); g.add(new THREE.CylinderGeometry(r * 0.62, r * 0.64, 0.004, 16, 1, true).rotateX(tilt), 0, h + 0.014, 0, 0xc8922a); g.ball(0.03, 0, h + 0.036, 0, 0xd8a02e);
}
/** Mur d'enceintes : `n` caissons empilés, deux haut-parleurs chacun */
function amps(f: Lean, x: number, z: number, ry: number, n: number, c: number, glow: number) {
  const g = f.sub(x, z, ry); for (let k = 0; k < n; k++) { const y = k * 0.27; g.shell(k < n - 1 ? 'b' : 'b', 0.4, 0.262, 0.24, 0, y, 0, dk(c, 1 + (k % 2) * 0.12)); for (const s of [-1, 1]) { g.add(new THREE.CircleGeometry(0.082, 12), s * 0.096, y + 0.13, 0.122, 0x14181e); g.add(new THREE.RingGeometry(0.076, 0.09, 12), s * 0.096, y + 0.13, 0.124, glow, 'neon'); g.add(new THREE.ConeGeometry(0.036, 0.024, 8).rotateX(PI / 2), s * 0.096, y + 0.13, 0.13, 0x5a6472); } for (const s of [-1, 1]) for (const t of [0.012, 0.226]) g.box(0.03, 0.024, 0.02, s * 0.19, y + t, 0.116, STEEL); }
}
/** Fusée d'artifice éclatée : rayons et étincelles */
function burst(f: Lean, x: number, y: number, z: number, r: number, c: number, c2: number, seed: number) {
  for (let k = 0; k < 13; k++) { const u = 1 - (2 * (k + 0.5)) / 13, a = k * 2.4 + seed, q = Math.sqrt(1 - u * u), d: V3 = [Math.sin(a) * q, u, Math.cos(a) * q]; f.tube([x + d[0] * r * 0.45, y + d[1] * r * 0.45, z + d[2] * r * 0.45], [x + d[0] * r * 0.85, y + d[1] * r * 0.85, z + d[2] * r * 0.85], 0.007, k % 2 ? c : c2, 'neon', 3); f.add(new THREE.OctahedronGeometry(0.017, 0), x + d[0] * r, y + d[1] * r, z + d[2] * r, k % 2 ? c2 : c, 'neon'); }
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), DK = 0x36404e, WALL = 0xe4eaf0, N1 = [0x46e0ff, 0xff6ad0, 0x8affa0][v], N2 = [0xff6ad0, 0xffd24a, 0x5ab0ff][v], TOM = [0xd8382c, 0x4a5ad0, 0xf08a2e][v], S = still(K), Y = 0.05;
  // la scène à huit pans, ses bords de lumière, le câble, la barrière d'énergie côté large
  f.cup(0.8, 0.84, Y, 10, 0, 0, -0.18, DK); f.wall(0.846, 0.846, 0.014, 10, 0, 0.02, -0.18, N1, 'neon'); f.add(new THREE.CircleGeometry(0.62, 18).rotateX(-PI / 2), 0, Y + 0.002, -0.14, [0x8a3a5a, 0x3a4a7a, 0x5a4a8a][v]); f.add(new THREE.RingGeometry(0.55, 0.58, 18).rotateX(-PI / 2), 0, Y + 0.004, -0.14, 0xf2d8a0);
  parapet(f, 0.07, 0.07, WALL, DK, 1, false); for (let i = 0; i + 1 < ARC.length; i++) { const [ax, az] = ARC[i], [bx, bz] = ARC[i + 1], L = Math.hypot(bx - ax, bz - az), g = f.sub((ax + bx) / 2, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax)); for (const y of [0.12, 0.17]) g.box(L - 0.04, 0.012, 0.012, 0, y, 0, N1, 'neon'); f.shell('b', 0.03, 0.2, 0.03, ax, 0, az, DK); }
  // la grosse caisse, qui est la génératrice : la peau au blason, les cercles, les griffes
  { const z = 0.1, r = 0.31, y = Y + 0.33; f.add(new THREE.CylinderGeometry(r, r, 0.34, 18, 1, true).rotateX(PI / 2), 0, y, z, TOM); for (const s of [-1, 1]) { f.add(new THREE.CylinderGeometry(r + 0.018, r + 0.018, 0.034, 18, 1, true).rotateX(PI / 2), 0, y, z + s * 0.165, WALL); f.add(new THREE.CircleGeometry(r + 0.018, 18).rotateY(s < 0 ? PI : 0), 0, y, z + s * 0.182, WHITE); } f.add(new THREE.RingGeometry(r * 0.84, r * 0.93, 20), 0, y, z + 0.184, N1, 'neon'); f.box(0.26, 0.26, 0.006, 0, y - 0.13, z + 0.187, TEAM_EMBLEM);
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) * (PI / 4); f.add(new THREE.BoxGeometry(0.03, 0.03, 0.3).rotateZ(-a), Math.sin(a) * (r + 0.012), y + Math.cos(a) * (r + 0.012), z, STEEL); } for (const s of [-1, 1]) f.tube([s * 0.26, y - 0.14, z + 0.1], [s * 0.42, Y, z + 0.2], 0.012, STEEL, false, 5); }
  // les deux toms sur la grosse caisse, la caisse claire, la charleston
  for (const s of [-1, 1]) { const o = up(f, Y + 0.63).sub(s * 0.215, 0.08, 0); f.tube([s * 0.05, Y + 0.6, 0.1], [s * 0.18, Y + 0.7, 0.08], 0.014, STEEL, false, 5); const put = (geo: THREE.BufferGeometry, y: number, c: number, g: Glow = false) => o.add(geo.translate(0, y, 0).rotateX(0.42).rotateZ(s * -0.12), 0, 0, 0, c, g); put(new THREE.CylinderGeometry(0.135, 0.135, 0.15, 14, 1, true), 0.075, TOM); for (const y of [0.012, 0.14]) put(new THREE.CylinderGeometry(0.146, 0.146, 0.024, 14, 1, true), y, WALL); put(new THREE.CircleGeometry(0.146, 14).rotateX(-PI / 2), 0.152, WHITE); put(new THREE.CircleGeometry(0.146, 14).rotateX(PI / 2), 0, dk(WALL, 0.7)); put(new THREE.RingGeometry(0.1, 0.118, 14).rotateX(-PI / 2), 0.154, N1, 'neon'); }
  { const g = f.sub(0.34, -0.3); for (let k = 0; k < 3; k++) { const a = k * 2.1; g.tube([Math.sin(a) * 0.1, Y, Math.cos(a) * 0.1], [0, 0.26, 0], 0.009, STEEL, false, 4); } drum(g, 0.13, 0.09, 0.29, WALL, STEEL, N2, 12); }
  { cymbal(f, 0.6, -0.36, 0.5, 0.13, 0, 0, N2); f.add(new THREE.CylinderGeometry(0.13, 0.04, 0.03, 14), 0.6, 0.47, -0.36, 0xe0a832); }
  // les fûts lanceurs, de chaque côté : leurs fusées pointent hors de la peau, et le bouquet éclate au-dessus
  for (const s of [-1, 1]) { const g = f.sub(s * 0.56, 0.12 - (s > 0 ? 0 : 0.06)); for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; g.tube([Math.sin(a) * 0.21, 0.0, Math.cos(a) * 0.21], [Math.sin(a) * 0.19, 0.2, Math.cos(a) * 0.19], 0.012, STEEL, false, 5); } drum(g, 0.18, 0.32, 0.09, TOM, WALL, N1); for (let k = 0; k < 7; k++) { const a = (k * PI) / 3, q = k < 6 ? 0.1 : 0, h = 0.05 + H(k, 81 + s) * 0.05; g.add(new THREE.CylinderGeometry(0.03, 0.03, h, 7, 1, true), Math.sin(a) * q, 0.41 + h / 2, Math.cos(a) * q, WALL); g.add(new THREE.ConeGeometry(0.03, 0.06, 7), Math.sin(a) * q, 0.44 + h, Math.cos(a) * q, k % 2 ? 0xff6a3a : TEAM_A); } }
  { f.tube([-0.6, 0.58, 0.12], [-0.66, 0.92, 0.26], 0.007, 0xffd24a, 'neon', 4); burst(f, -0.68, 1.12, 0.3, 0.19, N2, 0xffd24a, 1); f.tube([0.58, 0.58, 0.2], [0.74, 0.98, 0.04], 0.007, 0xffd24a, 'neon', 4); burst(f, 0.79, 1.17, 0, 0.16, N1, 0xff8a4a, 2); }
  // les cymbales, qui sont les radars
  cymbal(f, -0.42, -0.1, 0.98, 0.25, 0.3, 0.35, N1); cymbal(f, 0.42, -0.1, 0.92, 0.23, 0.3, -0.35, N1);
  // le batteur : un robot à crête sur son tabouret, le sourire en néon, les baguettes de lumière
  { const z = -0.42, g = up(f, Y + RISE).sub(0, z); f.cup(0.3, 0.33, RISE, 10, 0, Y, z + 0.08, DK); f.wall(0.332, 0.332, 0.014, 10, 0, Y + 0.03, z + 0.08, N2, 'neon'); g.cup(0.12, 0.12, 0.05, 10, 0, 0.24, 0, 0x2a2a30); g.cyl(0.02, 0.03, 0.24, 6, 0, 0, 0, STEEL); g.add(new THREE.CylinderGeometry(0.17, 0.12, 0.28, 8), 0, 0.45, 0, WALL); g.box(0.2, 0.05, 0.01, 0, 0.44, 0.145, DK); for (let k = 0; k < 5; k++) g.box(0.022, 0.012 + H(k, 83) * 0.03, 0.012, -0.07 + k * 0.035, 0.448, 0.148, N1, 'neon'); g.wall(0.05, 0.06, 0.05, 8, 0, 0.58, 0, DK);
    for (const s of [-1, 1]) { limb(g, [s * 0.08, 0.3, 0.05], [s * 0.16, 0.3, 0.24], 0.05, 0.045, WALL, 7); limb(g, [s * 0.16, 0.3, 0.24], [s * 0.15, 0.04, 0.26], 0.04, 0.05, WALL, 7); g.shell('b', 0.09, 0.05, 0.15, s * 0.15, 0, 0.29, TEAM_A); g.ball(0.055, s * 0.19, 0.54, 0, DK); }
    g.shell('', 0.28, 0.2, 0.22, 0, 0.62, 0.01, WALL); g.shell('d', 0.24, 0.13, 0.02, 0, 0.65, 0.122, 0x1c2632); for (const s of [-1, 1]) { g.box(0.05, 0.018, 0.01, s * 0.055, 0.728, 0.135, N1, 'neon', s * 0.35); g.add(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 9).rotateZ(PI / 2), s * 0.16, 0.72, 0.01, DK); g.add(new THREE.TorusGeometry(0.036, 0.009, 3, 9).rotateY(PI / 2), s * 0.187, 0.72, 0.01, N2, 'neon'); } g.box(0.1, 0.022, 0.01, 0, 0.678, 0.135, WHITE, 'neon'); for (let k = 0; k < 6; k++) g.add(new THREE.ConeGeometry(0.03, 0.13 - Math.abs(k - 2.5) * 0.012, 4).rotateX(0.35 - k * 0.24), 0, 0.875 - Math.abs(k - 2.2) * 0.012, 0.1 - k * 0.042, k % 2 ? N2 : N1, 'neon'); g.add(new THREE.TorusGeometry(0.155, 0.014, 4, 10, PI), 0, 0.72, 0.01, DK);
    for (const s of [-1, 1]) { const e: V3 = [s * 0.27, 0.43, 0.13], h: V3 = [s * 0.2, 0.62, 0.27]; limb(g, [s * 0.19, 0.54, 0], e, 0.038, 0.036, WALL, 7); g.ball(0.044, ...e, DK); const pv = g.w(...e), q = g.on(K.sway(pv, [1, 0, 0], 0.3, s < 0 ? 1.3 : 1.7), pv); limb(q, e, h, 0.034, 0.04, WALL, 7); q.ball(0.046, ...h, TEAM_A); q.tube([h[0] - s * 0.02, h[1] - 0.02, h[2] - 0.06], [h[0] + s * 0.05, h[1] + 0.13, h[2] + 0.23], 0.012, s < 0 ? N1 : N2, 'neon', 5); } }
  // les murs d'enceintes : à gauche le poste de tir, à droite les accumulateurs ; la porte, la vitre des servants
  amps(f, -0.62, -0.74, 0.32, 3, 0x46505e, N2); amps(f, 0.62, -0.74, -0.32, 3, 0x46505e, N2); { const g = f.sub(0, -0.86); g.shell('b', 0.8, 0.36, 0.16, 0, 0, 0, WALL); g.shell('b', 0.84, 0.03, 0.2, 0, 0.36, 0, DK); const b = f.sub(0, -0.94, PI); b.plate(0.13, 0.22, 0.012, -0.2, 0, 0, DK); b.plate(0.1, 0.19, 0.016, -0.2, 0.01, 0, 0xffe8b8, true); b.plate(0.3, 0.12, 0.012, 0.12, 0.17, 0, 0xa8ecff, 'neon'); b.box(0.1, 0.16, 0.006, -0.35, 0.16, 0.008, TEAM_BANNER); g.plate(0.5, 0.012, 0.006, 0, 0.3, 0.08, N1, 'neon'); }
  for (const s of [-1, 1]) f.tube([s * 0.4, 0.012, -0.8], [s * 0.2, 0.06, -0.1], 0.012, DARK, false, 4);
  // le public : les servants qui sautent, la rockeuse aux cheveux longs, le sergent casqué contre le bruit, le dormeur
  for (const [x, z, ry, k] of [[-0.24, 0.62, PI + 0.2, 0], [0.02, 0.68, PI, 1], [0.27, 0.61, PI - 0.3, 2]]) folk(K, up(f, k === 1 ? 0.035 : 0), x, z, ry, k === 1 ? TOM : WALL, { legs: DK, hat: k === 1 ? undefined : 'helmet', hatColor: TEAM_A, long: k === 1, hair: 0xc8502a, L: [-0.045, 0.225, 0.02], R: [0.045, 0.225, 0.02], step: k === 1 ? 0.024 : 0, work: { s: 1, amp: 0.5, freq: 1.7, phase: k, axis: [0, 0, 1] } });
  { const g = folk(S, f, 0.82, -0.12, -0.9, 0x5a7a5a, { legs: DK, hat: 'cap', hatColor: 0x3e4a30, beard: [0x5a4030, 0.012, 0.034], L: [-0.03, 0.165, 0.0], R: [0.03, 0.165, 0.0] }); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 8).rotateZ(PI / 2), s * 0.027, 0.164, 0, 0xf2b23a); g.shell('b', 0.014, 0.012, 0.004, 0, 0.146, 0.019, 0x6a1a1a); }
  { const g = f.sub(-0.84, -0.14, 0.8); g.shell('b', 0.09, 0.09, 0.09, 0, 0, 0, WALL); g.shell('', 0.093, 0.012, 0.093, 0, 0.04, 0, N1, 'neon'); folk(S, g, 0.0, 0, 0, WALL, { sit: true, y: 0.09, legs: DK, hat: 'helmet', hatColor: TEAM_A, L: [-0.012, 0.12, 0.045], R: [0.014, 0.125, 0.045] }); g.shell('b', 0.09, 0.09, 0.09, 0.12, 0, -0.04, WALL); g.shell('', 0.093, 0.012, 0.093, 0.12, 0.04, -0.04, N1, 'neon'); }
  pennon(f, -0.93, 0.18, 0.74, DK); for (const [x, z] of [[0.93, 0.16], [0.94, -0.94], [-0.94, -0.94]]) { f.cyl(0.012, 0.016, 0.22, 6, x, 0, z, DK); f.cyl(0.018, 0.018, 0.03, 6, x, 0.22, z, N1, 'neon'); }
}
function far5(q: Parts, v: number) {
  const f = new Lean(q), DK = 0x36404e, WALL = 0xe4eaf0, N1 = [0x46e0ff, 0xff6ad0, 0x8affa0][v], N2 = [0xff6ad0, 0xffd24a, 0x5ab0ff][v], TOM = [0xd8382c, 0x4a5ad0, 0xf08a2e][v], Y = 0.05;
  f.cup(0.8, 0.84, Y, 10, 0, 0, -0.18, DK); f.wall(0.846, 0.846, 0.016, 10, 0, 0.02, -0.18, N1, 'neon'); f.add(new THREE.CircleGeometry(0.62, 10).rotateX(-PI / 2), 0, Y + 0.002, -0.14, [0x8a3a5a, 0x3a4a7a, 0x5a4a8a][v]); parapet(f, 0.09, 0.07, WALL, DK, 1, false);
  { const y = Y + 0.33; f.add(new THREE.CylinderGeometry(0.31, 0.31, 0.36, 10, 1, true).rotateX(PI / 2), 0, y, 0.1, TOM); f.add(new THREE.CircleGeometry(0.33, 10), 0, y, 0.281, WHITE); f.add(new THREE.CircleGeometry(0.33, 10).rotateY(PI), 0, y, -0.08, WHITE); f.add(new THREE.RingGeometry(0.25, 0.3, 10), 0, y, 0.284, N1, 'neon'); f.box(0.24, 0.24, 0.01, 0, y - 0.12, 0.286, TEAM_EMBLEM); }
  for (const s of [-1, 1]) { f.add(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 8).rotateX(0.42), s * 0.225, Y + 0.7, 0.11, TOM); f.add(new THREE.CylinderGeometry(0.13, 0.13, 0.01, 8).rotateX(0.42), s * 0.225, Y + 0.778, 0.145, WHITE); const g = f.sub(s * 0.56, s > 0 ? 0.12 : 0.06); g.wall(0.19, 0.19, 0.38, 8, 0, 0.03, 0, TOM); g.add(new THREE.CircleGeometry(0.19, 8).rotateX(-PI / 2), 0, 0.411, 0, WHITE); g.cone(0.13, 0.11, 6, 0, 0.41, 0, 0xff6a3a);
    f.box(0.02, s < 0 ? 0.94 : 0.88, 0.02, s * 0.42, 0.04, -0.1, STEEL); f.sub(s * 0.42, -0.1, -s * 0.35).add(new THREE.CylinderGeometry(0.03, 0.25, 0.04, 9).rotateX(0.3), 0, s < 0 ? 0.99 : 0.93, 0, 0xf2c23a); const a = f.sub(s * 0.62, -0.74, -s * 0.32); a.shell('b', 0.4, 0.8, 0.24, 0, 0, 0, 0x4a5462); for (let k = 0; k < 3; k++) for (const t of [-1, 1]) a.add(new THREE.CircleGeometry(0.085, 6), t * 0.096, 0.13 + k * 0.27, 0.124, N2, 'neon'); }
  f.shell('b', 0.8, 0.38, 0.16, 0, 0, -0.86, WALL); { const b = f.sub(0, -0.94, PI); b.plate(0.1, 0.19, 0.01, -0.2, 0.01, 0, 0xffe8b8, true); b.plate(0.3, 0.12, 0.01, 0.12, 0.17, 0, 0xa8ecff, 'neon'); }
  { const g = up(f, Y + RISE).sub(0, -0.42); f.cup(0.3, 0.33, RISE, 7, 0, Y, -0.34, DK); g.shell('b', 0.26, 0.3, 0.2, 0, 0.29, 0, WALL); g.shell('b', 0.28, 0.2, 0.22, 0, 0.62, 0.01, WALL); g.plate(0.24, 0.13, 0.01, 0, 0.65, 0.12, 0x1c2632); g.box(0.16, 0.02, 0.014, 0, 0.73, 0.126, N1, 'neon'); g.box(0.04, 0.1, 0.22, 0, 0.82, 0, N2, 'neon'); for (const s of [-1, 1]) limb(g, [s * 0.19, 0.54, 0], [s * 0.27, 0.43, 0.13], 0.04, 0.04, WALL, 4); g.shell('b', 0.4, 0.3, 0.1, 0, 0, 0.25, DK); }
  for (const [x, y, z, r, c] of [[-0.68, 1.12, 0.3, 0.17, N2], [0.79, 1.17, 0, 0.14, N1]]) for (let k = 0; k < 6; k++) { const u = 1 - (2 * (k + 0.5)) / 6, a = k * 2.4, w = Math.sqrt(1 - u * u); f.box(0.035, 0.035, 0.035, x + Math.sin(a) * w * r, y + u * r, z + Math.cos(a) * w * r, k % 2 ? c : 0xffd24a, 'neon'); }
  for (const [x, z, c] of [[-0.24, 0.62, WALL], [0.02, 0.68, TOM], [0.27, 0.61, WALL], [0.82, -0.12, 0x5a7a5a], [-0.84, -0.14, WALL]]) blob(f, x, z, 0.07, c); f.box(0.018, 0.74, 0.018, -0.93, 0, 0.18, DK); f.box(0.24, 0.14, 0.006, -0.8, 0.58, 0.18, TEAM_FLAG);
}

/** La batterie côtière des âges 3 à 5 */
export function batteryModel(p: Parts, age: number, K: ModelKit, v: number) {
  const w = v % 3, a = Math.max(3, Math.min(5, age)) - 3, q = K.far?.();
  [age3, age4, age5][a](p, K, w);
  if (q) [far3, far4, far5][a](q, w);
}
