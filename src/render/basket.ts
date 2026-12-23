import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, SKIN } from './frame';
import { Lean, C, IRON, H, garland, neonWord } from './maquette';
import { folk, pill, Flat } from './barber';
import { viewer } from './tennis';
import { TEAM_FLAG } from './teamPaint';

/**
 * Le basket (1 × 1) façon maquette (chantier des bâtiments détaillés, lot 3, 24 déc. 2026), âges 4 et 5, de -0,5 à 0,5.
 * - Époque moderne, le terrain de quartier : le bitume peint (gardé de l'ancien modèle) au pied d'un immeuble de brique et de sa
 *   fresque, le joueur pendu au cercle après son smash, le petit qui passe sous le nez du géant, deux gamins et leur balai pour
 *   décoincer un ballon, le DJ, et la voisine qui vide un seau sur la musique.
 * - Âge futuriste, le ballon-planète : un ballon géant en lévitation, avec sa propre gravité. On joue tout autour, même la
 *   tête en bas, les paniers sont plantés dessus, le public est assis sur son anneau, un tir manqué est resté en orbite.
 */
const WHITE = 0xf6f4ee, STEEL = 0xc8ccd2, BALL = 0xe07a2e, SEAM = 0x3a2418, BEAT = 1.6;

const flat = (f: Lean, w: number, d: number, x: number, y: number, z: number, c: number, glow: false | 'neon' = false) => f.add(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), x, y, z, c, glow);
/** Arc peint au sol (cercle de rayon `r`, large de `w`), de l'angle `a0` sur `a` radians */
const arc = (f: Lean, r: number, x: number, y: number, z: number, c: number, a0 = 0, a = PI * 2, w = 0.007, seg = 20) => f.add(new THREE.RingGeometry(r - w, r, seg, 1, a0, a).rotateX(-PI / 2), x, y, z, c);
/** Un ballon : la boule et ses deux coutures */
function ball(f: Lean, x: number, y: number, z: number, r = 0.017) {
  f.ball(r, x, y, z, BALL, false, 1, 1, 1, 1);
  for (const [a, b] of [[0, 0.3], [PI / 2, 0.3]]) f.add(new THREE.TorusGeometry(r, r * 0.09, 3, 9), x, y, z, SEAM, false, 0, b, a);
}
/** Le ballon géant : la boule et ses quatre coutures, des rubans posés dessus (deux triangles par pas) */
function seams(f: Lean, R: number, y: number, detail: number, n: number) {
  f.add(new THREE.IcosahedronGeometry(R, detail), 0, y, 0, BALL); const t = 0.0045, at = (d: number) => Math.sqrt(R * R - d * d) * 1.006;
  f.add(new THREE.CylinderGeometry(at(0), at(0), t * 2, n, 1, true).rotateZ(PI / 2), 0, y, 0, SEAM); f.add(new THREE.CylinderGeometry(at(0), at(0), t * 2, n, 1, true).rotateX(PI / 2), 0, y, 0, SEAM);
  for (const k of [-1, 1]) { const d = k * R * 0.62; f.add(new THREE.CylinderGeometry(at(d + t), at(d - t), t * 2, n - 4, 1, true).rotateZ(-PI / 2), d, y, 0, SEAM); }
}
/** Panier dont le poteau est en (x, z), le cercle à la hauteur `h` du côté -s de x : poteau, bras, planche, cercle, filet */
function hoop(f: Lean, s: number, x: number, z: number, h: number, c: number, board: number, post: number, neon: false | 'neon' = false) {
  f.cyl(0.008, 0.011, h + 0.02, 6, x, 0, z, post); f.tube([x, h + 0.015, z], [x - s * 0.04, h + 0.035, z], 0.006, post, false, 4);
  f.box(0.008, 0.095, 0.145, x - s * 0.044, h - 0.006, z, board); for (const [y, dz, a, b] of [[0.082, 0, 0.004, 0.13], [0.002, 0, 0.004, 0.13], [0.042, 0.063, 0.084, 0.004], [0.042, -0.063, 0.084, 0.004], [0.05, 0, 0.004, 0.05], [0.026, 0.025, 0.046, 0.004], [0.026, -0.025, 0.046, 0.004]]) f.shell(s > 0 ? 'rtb' : 'ltb', 0.003, a, b, x - s * 0.049, h + y - a / 2 + 0.002, z + dz, c, neon);
  f.add(new THREE.TorusGeometry(0.026, 0.0038, 4, 11).rotateX(PI / 2), x - s * 0.078, h, z, c, neon);
  for (let k = 0; k < 8; k++) { const a = (k * PI) / 4, b = a + 0.4; f.tube([x - s * 0.078 + Math.sin(a) * 0.025, h - 0.002, z + Math.cos(a) * 0.025], [x - s * 0.078 + Math.sin(b) * 0.015, h - 0.042, z + Math.cos(b) * 0.015], 0.0016, WHITE, false, 3); }
}
/** Dessine `draw` dans un repère quelconque (matrice `m`), pour qui n'a pas la tête en haut */
function posed(p: Parts, m: THREE.Matrix4, draw: (q: Parts) => void) {
  const q = new Parts(); draw(q);
  for (const g of q.body) { g.applyMatrix4(m); p.body.push(g); } for (const g of q.glow) { g.applyMatrix4(m); p.glow.push(g); }
}
/** Le même kit, dont les pièces animées suivent la matrice `m` (sans rebond : il resterait vertical) */
function posedKit(K: ModelKit, m: THREE.Matrix4): ModelKit {
  const fan = K.fan; if (!fan) return K;
  return { ...K, fan: (draw, pivot, axis, amp, freq, phase) => fan((q) => posed(q, m, draw), new THREE.Vector3(...pivot).applyMatrix4(m).toArray() as V3, new THREE.Vector3(...axis).transformDirection(m).toArray() as V3, amp, freq, phase) };
}

export function basketModel(p: Parts, age: number, K: ModelKit, v: number) {
  v = ((v % 3) + 3) % 3;
  if (age <= 4) age4(p, K, v); else age5(p, K, v);
}

/* ------------------------------------------------ Époque moderne : le terrain de quartier ------------------------------------------------ */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), A = [0x2a7ac0, 0x7a4ab8, 0x1f8a80][v], B = [0xf08a3a, 0xf2c84b, 0xf0607a][v], D = [0xf2c84b, 0x3ab8c8, 0xf6e8c8][v], WALL = [0xa85a44, 0x8a6a58, 0x9a5a4e][v], HOME = [0xf2c84b, 0xf6f4ee, 0xf2c84b][v], AWAY = 0xd83a3a;
  const still: ModelKit = { ...K, fan: undefined }, cz = 0.05, L = 0.42, W = 0.235;
  // le bitume, le terrain peint par le quartier : grands arcs de couleur, raquettes, cercle central, lignes
  f.box(0.97, 0.006, 0.97, 0, -0.009, 0, 0x7a7e86); flat(f, L * 2 + 0.03, W * 2 + 0.03, 0, -0.0015, cz, A);
  f.add(new THREE.CircleGeometry(0.23, 22, 0, PI).rotateX(-PI / 2), -0.16, -0.0006, cz + W + 0.012, D); f.add(new THREE.CircleGeometry(0.15, 18, 0, PI).rotateX(-PI / 2), -0.16, 0.0003, cz + W + 0.012, B); f.add(new THREE.CircleGeometry(0.2, 22, PI, PI).rotateX(-PI / 2), 0.2, -0.0006, cz - W - 0.012, B); f.add(new THREE.CircleGeometry(0.12, 18, PI, PI).rotateX(-PI / 2), 0.2, 0.0003, cz - W - 0.012, D);
  for (const s of [-1, 1]) { flat(f, 0.16, 0.15, s * (L - 0.08), 0.0008, cz, s > 0 ? D : B); for (const k of [-1, 1]) flat(f, 0.16, 0.006, s * (L - 0.08), 0.0016, cz + k * 0.075, WHITE); flat(f, 0.006, 0.15, s * (L - 0.16), 0.0016, cz, WHITE); arc(f, 0.05, s * (L - 0.16), 0.0016, cz, WHITE, s > 0 ? PI / 2 : -PI / 2, PI, 0.006, 12); arc(f, 0.205, s * (L - 0.03), 0.0016, cz, WHITE, s > 0 ? PI / 2 + 0.02 : -PI / 2 + 0.02, PI - 0.04, 0.006, 22); flat(f, 0.006, W * 2, s * L, 0.0016, cz, WHITE); flat(f, L * 2, 0.006, 0, 0.0016, cz + s * W, WHITE); }
  flat(f, 0.006, W * 2, 0, 0.0016, cz, WHITE); f.add(new THREE.CircleGeometry(0.062, 18).rotateX(-PI / 2), 0, 0.0022, cz, B); arc(f, 0.066, 0, 0.003, cz, WHITE); flat(f, 0.124, 0.005, 0, 0.003, cz, SEAM); flat(f, 0.005, 0.124, 0, 0.003, cz, SEAM);
  hoop(f, 1, 0.465, cz, 0.3, 0xf0502a, WHITE, 0x4a5058); hoop(f, -1, -0.465, cz, 0.3, 0xf0502a, WHITE, 0x4a5058);
  // l'immeuble de brique et sa fresque : le ciel qui flambe, le soleil en ballon, l'ombre du smasheur
  const bx = -0.13, zb = -0.41, zw = -0.342, xr = bx + 0.345;
  f.box(0.69, 0.5, 0.135, bx, 0, zb, WALL); f.box(0.71, 0.025, 0.155, bx, 0.5, zb, 0xd8d0c0); f.box(0.66, 0.004, 0.105, bx, 0.526, zb, 0x6a6a70); f.plate(0.69, 0.03, 0.006, bx, 0, zw, 0x5a5650);
  [0x5a3a8a, 0xa84a8a, 0xf0607a, 0xf08a3a, 0xf2c84b].forEach((c, k) => f.plate(0.61, 0.082, 0.003, bx, 0.06 + (4 - k) * 0.08, zw, c));
  f.add(new THREE.CircleGeometry(0.115, 24), bx - 0.115, 0.27, zw + 0.0045, BALL); f.plate(0.23, 0.005, 0.002, bx - 0.115, 0.268, zw + 0.0045, SEAM); f.plate(0.005, 0.23, 0.002, bx - 0.115, 0.155, zw + 0.0045, SEAM); for (const s of [-1, 1]) f.add(new THREE.RingGeometry(0.1, 0.105, 10, 1, s > 0 ? PI - 0.75 : -0.75, 1.5), bx - 0.115 + s * 0.135, 0.27, zw + 0.0065, SEAM);
  { const ink = 0x2a1e3a, z = zw + 0.0075, limbs: [number, number, number, number, number][] = [[0.03, 0.27, 0.05, 0.11, -0.35], [0.075, 0.38, 0.018, 0.12, -0.55], [-0.02, 0.325, 0.016, 0.085, 0.9], [-0.015, 0.185, 0.024, 0.1, 0.35], [-0.045, 0.13, 0.02, 0.075, -0.5], [0.045, 0.175, 0.024, 0.09, -0.75], [0.09, 0.125, 0.02, 0.08, 0.25]];
    for (const [x, y, w, h, a] of limbs) f.add(new THREE.PlaneGeometry(w, h), bx + x + 0.02, y, z, ink, false, a); f.add(new THREE.CircleGeometry(0.026, 9), bx + 0.03, 0.352, z, ink); f.add(new THREE.CircleGeometry(0.034, 12), bx + 0.142, 0.435, z, BALL); f.add(new THREE.RingGeometry(0.032, 0.036, 12), bx + 0.142, 0.435, z + 0.001, ink); f.plate(0.066, 0.004, 0.001, bx + 0.142, 0.433, z + 0.001, ink); }
  f.plate(0.14, 0.05, 0.003, bx + 0.225, 0.075, zw + 0.002, WHITE); neonWord(new Flat(p), '23', bx + 0.225, 0.082, zw + 0.007, 0.45, 0x5a3a8a, 0xf0607a, false); for (let k = 0; k < 7; k++) f.plate(0.006, 0.02 + H(k, 21) * 0.04, 0.003, bx - 0.28 + k * 0.093, 0.06 - 0.012 - H(k, 21) * 0.03, zw + 0.001, [0xf2c84b, 0xf08a3a][k % 2]);
  // le toit : l'enseigne au néon, trois gamins au bord, les pieds dans le vide, le château d'eau
  for (const x of [-0.19, 0.19]) f.box(0.01, 0.1, 0.01, bx + x, 0.525, zb - 0.02, IRON); for (const y of [0.603, 0.69]) f.box(0.5, 0.006, 0.006, bx, y, zb - 0.022, IRON); f.add(new THREE.PlaneGeometry(0.5, 0.085), bx, 0.648, zb - 0.018, 0x2a2e3a); neonWord(new Flat(p), 'BASKET', bx, 0.612, zb - 0.01, 0.92, B, D);
  for (const x of [-0.21, -0.07, 0.07, 0.21]) { f.box(0.004, 0.004, 0.024, bx + x, 0.49, zw + 0.012, IRON); f.plate(0.045, 0.011, 0.012, bx + x, 0.481, zw + 0.026, 0xffe8b0, true); }
  for (const [x, c, u] of [[-0.305, 0xf0607a, 1], [-0.24, 0x3ab8c8, 0], [0.285, 0x5ac88a, 0]]) viewer(K, f, bx + x, zw - 0.022, 0, 0.526, c, { beat: BEAT, up: !!u, hat: u ? undefined : 'cap', hatColor: AWAY });
  // le flanc : fenêtres allumées, et la voisine en bigoudis qui vide son seau sur la musique
  for (const [y, z] of [[0.09, -0.41], [0.23, -0.375], [0.23, -0.445]]) { f.shell('lb', 0.004, 0.08, 0.045, xr, y, z, 0xffd890, true); f.shell('lbd', 0.01, 0.007, 0.056, xr, y - 0.008, z, 0xd8d0c0); f.shell('lbd', 0.007, 0.08, 0.004, xr, y, z, WHITE); }
  { const y = 0.37, z = -0.41; f.shell('lb', 0.003, 0.09, 0.075, xr, y, z, 0xffd890, true); f.shell('lbd', 0.012, 0.008, 0.09, xr, y - 0.008, z, 0xd8d0c0); const g = f.sub(xr + 0.012, z, PI / 2); g.shell('b', 0.055, 0.05, 0.035, 0, y, 0, 0xd88ab8); g.box(0.032, 0.034, 0.032, 0, y + 0.05, 0.006, SKIN[0]); for (const [a, b] of [[-0.012, 0], [0.012, 0], [0, 0.01], [0, -0.012]]) g.ball(0.0115, a, y + 0.09, 0.006 + b, 0xb8a8c8); for (const s of [-1, 1]) g.tube([s * 0.028, y + 0.042, 0.01], [s * 0.02, y + 0.03, 0.06], 0.01, 0xd88ab8, false, 4);
    g.add(new THREE.CylinderGeometry(0.024, 0.017, 0.036, 8, 1, false), 0, y + 0.028, 0.078, 0x5a8ab8, false, 0, 1.75); for (const [dy, dz, r] of [[-0.005, 0.105, 0.015], [-0.04, 0.113, 0.013], [-0.085, 0.112, 0.012], [-0.13, 0.115, 0.01], [-0.165, 0.108, 0.008]]) g.ball(r, (dy * 7) % 0.012, y + dy, dz, 0x8ad0f0, false, 0.8, 1.7, 0.8); }
  // le DJ trempé, ses platines, ses enceintes ; tout le monde bat la mesure
  { const g = f.sub(0.36, -0.395, 0.1); g.box(0.14, 0.055, 0.045, 0, 0, 0.055, 0x2a2a32); g.box(0.15, 0.006, 0.055, 0, 0.055, 0.055, D); for (const s of [-1, 1]) { g.cyl(0.02, 0.02, 0.005, 10, s * 0.036, 0.061, 0.055, 0x1a1a20); g.cyl(0.007, 0.007, 0.002, 6, s * 0.036, 0.066, 0.055, s > 0 ? AWAY : A); }
    g.plate(0.12, 0.012, 0.003, 0, 0.022, 0.078, B, 'neon'); const d = folk(K, g, 0, 0, 0, 0x3a3a46, { y: 0.012, legs: 0x3a4a6a, hair: 0x2a2a2e, L: [-0.034, 0.085, 0.05], R: [0.034, 0.085, 0.05], work: { s: 1, amp: 0.22, freq: BEAT * 2, axis: [0, 1, 0] }, look: { amp: 0.25, freq: BEAT } }); for (const s of [-1, 1]) d.box(0.01, 0.02, 0.02, s * 0.021, 0.162, 0, AWAY); d.ball(0.012, 0.01, 0.2, 0, 0x8ad0f0, false, 1.5, 0.6, 1.5);
    for (const s of [-1, 1]) for (const y of [0, 0.085]) { g.shell(y ? '' : 'b', 0.062, 0.083, 0.055, s * 0.108, y, 0.0, 0x24242a); g.add(new THREE.CircleGeometry(0.023, 10), s * 0.108, y + 0.034, 0.0285, STEEL); g.add(new THREE.CircleGeometry(0.012, 8), s * 0.108, y + 0.034, 0.0295, 0x3a3a42); g.add(new THREE.CircleGeometry(0.009, 7), s * 0.108, y + 0.068, 0.0285, D); } }
  // le danseur qui tourne sur la tête, sur son carton
  { const x = 0.355, z = -0.235, m = new THREE.Matrix4().makeTranslation(0, 0.186, 0).multiply(new THREE.Matrix4().makeRotationX(PI)); f.box(0.13, 0.004, 0.11, x, -0.002, z, 0xc8a070, false, 0, 0.3);
    const t = K.turn(f.w(x, 0, z), [0, 1, 0], 4.2); posed(t, m, (q) => { const g = new Lean(q, 0, 0, 0, 1, 0); folk(still, g, 0, 0, 0, 0x5ac88a, { step: 0.07, legs: 0x2a2a3a, hat: 'cap', hatColor: AWAY, L: [-0.07, 0.12, 0.03], R: [0.07, 0.12, -0.03] }); }); }
  // le banc du mur : le public sur ses caisses, au rythme du DJ
  for (let k = 0; k < 6; k++) { const x = -0.43 + k * 0.09; f.box(0.058, 0.04, 0.045, x, 0, -0.29, [AWAY, A, 0x5a9a5a, D][k % 4]); viewer(K, f, x, -0.287, 0, 0.04, [0xf08a3a, 0x5a7ad8, 0xf6f4ee, 0x8a6ad8, 0xf2a6c8, 0x4ab8a8][k], { beat: BEAT, long: k % 3 === 1, up: k === 4, hat: k === 2 ? 'cap' : undefined, hatColor: B }); }
  // le smash : pendu au cercle, il se balance ; le ballon retombe ; le défenseur assis par terre
  { const x = -0.387, h = 0.3, draw = (q: Parts) => folk(still, f.on(q, [0, 0, 0]), x + 0.045, cz, -PI / 2, HOME, { y: 0.085, step: 0.05, legs: A, skin: SKIN[3], hair: 0x2a2a2e, L: [-0.02, h, 0.036], R: [0.02, h, 0.036] }); if (K.fan) K.fan(draw, f.w(x, h, cz), [0, 0, 1], 0.2, 0.55, 0); else draw(p);
    const drop = (q: Parts) => ball(f.on(q, [0, 0, 0]), x + 0.005, 0.02, cz + 0.03); if (K.fan) K.fan(drop, f.w(x, 0.02, cz + 0.03), [1, 0, 0], 0.8, 0.55, 0.4, 0.2); else drop(p); }
  { const g = folk(K, f, -0.27, cz + 0.1, -0.5, AWAY, { y: 0.004, sit: true, legs: SKIN[0], skin: SKIN[0], hair: 0xd8b060, L: [-0.05, 0.01, -0.035], R: [0.05, 0.01, -0.035] }); for (const s of [-1, 1]) g.box(0.022, 0.026, 0.016, s * 0.016, 0.002, 0.056, WHITE); }
  // le duel : le petit meneur dribble sous le nez du géant ; l'arbitre siffle
  { const g = f.sub(0.03, cz + 0.135, 1.0, 0.88); folk(K, g, 0, 0, 0, HOME, { step: 0.05, legs: A, skin: SKIN[2], hair: 0xc86a30, hat: 'cap', hatColor: HOME, L: [-0.055, 0.11, 0.02], R: [0.042, 0.1, 0.05], work: { s: 1, amp: -0.32, freq: 2.2, phase: -PI / 2 } });
    const [bx0, , bz0] = g.w(0.045, 0, 0.06), drop = (q: Parts) => ball(new Lean(q), bx0, 0.018, bz0); if (K.fan) K.fan(drop, [bx0, 0.03, bz0], [0, 1, 0], 0.5, 1.1, 0, 0.07); else drop(p); }
  { const g = f.sub(0.145, cz + 0.02, -0.75, 1.45); folk(K, g, 0, 0, 0, AWAY, { step: 0.035, legs: SKIN[3], skin: SKIN[3], hair: 0x2a2a2e, beard: [0x2a2a2e, 0.02], L: [-0.085, 0.13, 0.025], R: [0.08, 0.15, 0.025], work: { s: -1, amp: 0.3, freq: 1.1, axis: [0, 0, 1] } }); g.shell('b', 0.056, 0.03, 0.036, 0, 0.055, 0, AWAY); g.plate(0.02, 0.022, 0.002, 0, 0.1, 0.0185, WHITE); }
  { const g = folk(K, f, -0.07, cz - 0.14, 0.35, WHITE, { legs: 0x2a2a2e, hair: 0x8a8a8a, bald: true, L: [-0.01, 0.152, 0.036], R: [0.05, 0.235, 0.0] }); for (const x of [-0.018, 0, 0.018]) g.plate(0.008, 0.07, 0.002, x, 0.07, 0.018, 0x2a2a2e); g.box(0.012, 0.01, 0.012, 0, 0.155, 0.02, C.gold); }
  // l'autre panier : le ballon coincé, un gamin sur les épaules de l'autre, le balai
  { ball(f, 0.444, 0.348, cz + 0.004, 0.019); const g = f.sub(0.452, cz + 0.1, PI - 0.1, 0.92); folk(K, g, 0, 0, 0, 0x5a7ad8, { legs: 0x5a5a6a, hat: 'cap', hatColor: AWAY, L: [-0.026, 0.16, 0.03], R: [0.026, 0.16, 0.03] }); folk(K, g, 0, -0.006, 0, HOME, { y: 0.186, sit: true, legs: 0x3a4a6a, hair: 0x4a3426, L: [-0.01, 0.255, 0.045], R: [0.02, 0.275, 0.05], work: { s: 1, amp: 0.16, freq: 1.3, tool: (h, w) => { h.tube([w[0], w[1] - 0.05, w[2] - 0.02], [w[0] - 0.012, w[1] + 0.055, w[2] + 0.026], 0.0032, C.wood, false, 4); h.add(new THREE.BoxGeometry(0.045, 0.02, 0.016), w[0] - 0.013, w[1] + 0.062, w[2] + 0.03, 0xe8c060, false, 0, 0.4); } } }); }
  // devant : le banc des remplaçants, l'entraîneur qui s'égosille, le sac et les gourdes
  { f.box(0.27, 0.01, 0.045, -0.23, 0.045, 0.415, C.wood); for (const x of [-0.34, -0.12]) f.box(0.01, 0.045, 0.04, x, 0, 0.415, IRON); for (const [x, k] of [[-0.32, 0], [-0.245, 1], [-0.165, 2]]) viewer(K, f, x, 0.412, PI, 0.055, HOME, { beat: k === 1 ? undefined : BEAT, still: k === 1, legs: A, hat: k === 2 ? 'cap' : undefined, hatColor: A, hair: [0x2a2a2e, 0x8a5a30, 0x4a3426][k] });
    folk(K, f, -0.045, 0.385, 2.75, 0x3a4a6a, { legs: 0xc8b890, hair: 0x9a9a9a, L: [-0.02, 0.16, 0.05], R: [0.05, 0.13, 0.04], work: { s: 1, amp: 0.5, freq: 1.7, tool: (h, w) => h.box(0.034, 0.045, 0.004, w[0], w[1] - 0.01, w[2] + 0.012, WHITE) } }); f.box(0.07, 0.032, 0.034, -0.415, 0, 0.42, AWAY); f.box(0.05, 0.006, 0.006, -0.415, 0.04, 0.42, 0x2a2a2e); for (const x of [-0.115, -0.095]) f.cyl(0.0075, 0.0075, 0.03, 6, x, 0, 0.455, x < -0.1 ? A : D); }
  // la gamine qui fait tourner un ballon sur son doigt, et ses deux admirateurs
  { const x = 0.32, z = 0.4; folk(K, f, x, z, 0.5, AWAY, { legs: 0x3a3a46, hair: 0x2a2a2e, long: true, L: [-0.05, 0.1, 0.02], R: [0.036, 0.235, 0.026] }); const bx0 = f.sub(x, z, 0.5), [a, , b] = bx0.w(0.036, 0, 0.026), t = K.turn([a, 0.275, b], [0, 1, 0], 6); ball(new Lean(t, 0, 0, 0, 1, 0), 0, 0, 0, 0.021);
    for (const [dx, dz, c, k] of [[0.105, 0.03, 0x5ac88a, 0], [-0.075, 0.06, 0xf2a6c8, 1]]) { const g = f.sub(x + dx, z + dz, k ? 0.9 : -1.3, 0.74); folk(K, g, 0, 0, 0, c, { legs: 0x5a5a6a, long: !!k, hair: k ? 0xd8b060 : 0x4a3426, L: [-0.018, 0.155, 0.03], R: [0.018, 0.155, 0.03] }); } }
  // le grillage du fond, les projecteurs, le fil et ses baskets pendues, la guirlande, la poubelle, les ballons, le drapeau
  for (let k = 0; k < 5; k++) f.shell('tb', 0.007, 0.24, 0.007, -0.483, 0, -0.21 + k * 0.135, IRON); for (const y of [0.12, 0.236]) f.box(0.005, 0.005, 0.54, -0.483, y, 0.06, IRON); for (let k = 0; k < 9; k++) for (const s of [-1, 1]) f.tube([-0.483, 0.006, 0.06 + s * (-0.27 + k * 0.06)], [-0.483, 0.236, 0.06 + s * (-0.21 + k * 0.06)], 0.0014, 0x8a929a, false, 3);
  for (const [x, z, h, ry] of [[0.476, -0.465, 0.56, -0.8], [-0.466, 0.462, 0.5, 2.35]]) { const g = f.sub(x, z, ry); g.cyl(0.007, 0.01, h, 5, 0, 0, 0, STEEL); g.box(0.075, 0.045, 0.014, 0, h - 0.01, 0.004, 0x3a4048); for (const s of [-1, 1]) g.plate(0.03, 0.034, 0.004, s * 0.018, h - 0.004, 0.012, 0xfff8e0, true); }
  { const a: V3 = [xr, 0.505, -0.46], b: V3 = [0.476, 0.5, -0.465], m: V3 = [0.385, 0.462, -0.462]; f.tube(a, m, 0.0016, 0x2a2a2e, false, 3); f.tube(m, b, 0.0016, 0x2a2a2e, false, 3); for (const [dz, l, c] of [[-0.008, 0.045, AWAY], [0.01, 0.06, AWAY]] as const) { f.tube(m, [m[0], m[1] - l, m[2] + dz], 0.0014, WHITE, false, 3); f.box(0.04, 0.012, 0.016, m[0] + 0.005, m[1] - l - 0.026, m[2] + dz, WHITE); f.box(0.034, 0.014, 0.0145, m[0] + 0.002, m[1] - l - 0.016, m[2] + dz, c); f.box(0.018, 0.016, 0.0145, m[0] - 0.007, m[1] - l - 0.004, m[2] + dz, c); } }
  garland(f, [bx - 0.34, 0.49, zw + 0.004], [-0.466, 0.44, 0.44], 7, 71, 0.09);
  f.cyl(0.03, 0.025, 0.06, 8, 0.45, 0, 0.29, 0x4a7a5a); f.ball(0.013, 0.45, 0.065, 0.29, WHITE); f.ball(0.01, 0.42, 0.008, 0.31, WHITE); ball(f, -0.44, 0.019, 0.3); ball(f, 0.1, 0.019, 0.44);
  f.cyl(0.003, 0.003, 0.15, 4, bx + 0.325, 0.525, zb, STEEL); f.box(0.07, 0.042, 0.004, bx + 0.362, 0.63, zb, TEAM_FLAG);
  // le derrière : le dos de l'enseigne, l'escalier de secours, les fenêtres, le linge
  { const g = f.sub(bx, zb - 0.027, PI); g.add(new THREE.PlaneGeometry(0.5, 0.09), 0, 0.648, 0, 0x3a4048); g.add(new THREE.CircleGeometry(0.034, 12), 0, 0.648, 0.002, B); for (const [w, h] of [[0.068, 0.004], [0.004, 0.068]]) g.add(new THREE.PlaneGeometry(w, h), 0, 0.648, 0.003, SEAM); for (const x of [-0.13, 0.13]) g.add(new THREE.PlaneGeometry(0.14, 0.012), x, 0.648, 0.002, D); }
  { const g = f.sub(bx, -0.478, PI); for (const x of [-0.24, -0.08, 0.24]) for (const y of [0.09, 0.25, 0.39]) { g.plate(0.07, 0.085, 0.003, x, y, 0, H(Math.round(x * 50 + y * 90), 31) > 0.4 ? 0xffd890 : C.win, true); g.plate(0.08, 0.007, 0.008, x, y - 0.006, 0, 0xd8d0c0); } g.plate(0.07, 0.13, 0.004, 0.08, 0, 0, C.door); for (const y of [0.22, 0.37]) { g.box(0.17, 0.005, 0.02, 0.08, y, 0.006, IRON); g.box(0.17, 0.004, 0.003, 0.08, y + 0.045, 0.014, IRON); } g.tube([0.0, 0.225, 0.012], [0.15, 0.37, 0.012], 0.003, IRON, false, 3); g.tube([0.15, 0.09, 0.012], [0.02, 0.22, 0.012], 0.003, IRON, false, 3); for (let k = 0; k < 4; k++) g.box(0.035, 0.05, 0.003, -0.3 + k * 0.05, 0.185, 0.012, [WHITE, AWAY, HOME, A][k]); }
  if (K.far) far4(K.far(), A, B, D, WALL, HOME, AWAY);
}
function far4(q: Parts, A: number, B: number, D: number, WALL: number, HOME: number, AWAY: number) {
  const f = new Lean(q), cz = 0.05, bx = -0.13, zw = -0.342, body = (x: number, z: number, y: number, c: number) => f.shell('b', 0.06, 0.08, 0.045, x, y, z, c), top = (x: number, z: number, y: number, c = 0xc89870) => f.shell('b', 0.034, 0.045, 0.034, x, y, z, c);
  f.shell('b', 0.97, 0.006, 0.97, 0, -0.009, 0, 0x7a7e86); flat(f, 0.87, 0.5, 0, -0.001, cz, A); f.add(new THREE.CircleGeometry(0.23, 10, 0, PI).rotateX(-PI / 2), -0.16, 0.001, cz + 0.245, D); f.add(new THREE.CircleGeometry(0.2, 10, PI, PI).rotateX(-PI / 2), 0.2, 0.001, cz - 0.245, B); for (const s of [-1, 1]) flat(f, 0.16, 0.15, s * 0.34, 0.002, cz, s > 0 ? D : B); f.add(new THREE.CircleGeometry(0.066, 10).rotateX(-PI / 2), 0, 0.003, cz, B); flat(f, 0.007, 0.47, 0, 0.0035, cz, WHITE);
  for (const s of [-1, 1]) { f.shell('b', 0.018, 0.33, 0.018, s * 0.465, 0, cz, 0x4a5058); f.box(0.01, 0.095, 0.145, s * 0.42, 0.294, cz, WHITE); f.box(0.05, 0.01, 0.05, s * 0.388, 0.296, cz, 0xf0502a); }
  f.shell('b', 0.69, 0.52, 0.135, bx, 0, -0.41, WALL); [0x5a3a8a, 0xa84a8a, 0xf0607a, 0xf08a3a, 0xf2c84b].forEach((c, k) => f.plate(0.61, 0.082, 0.004, bx, 0.06 + (4 - k) * 0.08, zw, c)); f.add(new THREE.CircleGeometry(0.115, 12), bx - 0.115, 0.27, zw + 0.006, BALL); f.add(new THREE.PlaneGeometry(0.05, 0.2), bx + 0.05, 0.27, zw + 0.008, 0x2a1e3a, false, -0.35); f.add(new THREE.CircleGeometry(0.034, 7), bx + 0.142, 0.435, zw + 0.008, BALL);
  for (let k = 0; k < 6; k++) f.box(0.05, 0.07, 0.008, bx + (k - 2.5) * 0.083, 0.612, -0.42, k % 2 ? D : B, 'neon'); f.box(0.5, 0.09, 0.006, bx, 0.603, -0.43, 0x2a2e3a); for (const x of [-0.19, 0.19]) f.shell('tb', 0.012, 0.09, 0.012, bx + x, 0.515, -0.43, IRON);
  for (const y of [0.09, 0.23, 0.37]) f.shell('lbt', 0.006, 0.08, 0.06, bx + 0.345, y, -0.41, 0xffd890, true); for (const [x, c] of [[-0.42, 0x3ab8c8], [-0.355, 0xf0607a], [0.14, 0x5ac88a]]) body(x, zw - 0.022, 0.52, c);
  for (let k = 0; k < 6; k++) body(-0.43 + k * 0.09, -0.29, 0.03, [0xf08a3a, 0x5a7ad8, 0xf6f4ee, 0x8a6ad8, 0xf2a6c8, 0x4ab8a8][k]); f.shell('b', 0.14, 0.06, 0.05, 0.36, 0, -0.34, 0x2a2a32); for (const s of [-1, 1]) f.shell('b', 0.062, 0.168, 0.055, 0.36 + s * 0.108, 0, -0.395, 0x24242a); body(0.36, -0.395, 0.03, 0x3a3a46);
  for (const [x, z, y, c] of [[-0.27, cz + 0.1, 0, AWAY], [0.03, cz + 0.135, 0.03, HOME], [0.145, cz + 0.02, 0.08, AWAY], [-0.07, cz - 0.14, 0.03, WHITE], [0.452, cz + 0.1, 0.03, 0x5a7ad8], [0.452, cz + 0.1, 0.17, HOME], [-0.045, 0.385, 0.03, 0x3a4a6a], [0.32, 0.4, 0.03, AWAY], [0.425, 0.43, 0, 0x5ac88a], [0.245, 0.46, 0, 0xf2a6c8]]) { body(x, z, y, c); top(x, z, y + 0.08); } for (const x of [-0.32, -0.245, -0.165]) body(x, 0.412, 0.03, HOME);
  for (const [x, z, h] of [[0.476, -0.465, 0.56], [-0.466, 0.462, 0.5]]) { f.shell('tb', 0.014, h, 0.014, x, 0, z, STEEL); f.shell('b', 0.06, 0.045, 0.04, x, h - 0.01, z, 0xfff8e0, true); }
}

/* ------------------------------------------------ Âge futuriste : le ballon-planète ------------------------------------------------ */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), NEON = [0x5ae0f0, 0xf05ab8, 0x9aff6a][v], NEON2 = [0xffd24a, 0x5ae0f0, 0xf05ab8][v], SHELL = 0xeef0f2, DARK = 0x2a2e38, GREY = 0xb8bec8, HOME = [0x3a7af0, 0x8a5ad8, 0x1fa08a][v], AWAY = 0xf6f4ee;
  const R = 0.2, BY = 0.6, still: ModelKit = { ...K, fan: undefined }, T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
  // le repère d'un point du ballon : `a` vers la droite, `b` vers l'avant, depuis le sommet ; le haut s'éloigne du centre
  const at = (a: number, b: number, h = 0) => T(0, BY + 0.012, 0).multiply(new THREE.Matrix4().makeRotationZ(-a)).multiply(new THREE.Matrix4().makeRotationX(b)).multiply(T(0, R + h, 0));
  const on = (m: THREE.Matrix4, draw: (g: Lean, k: ModelKit) => void) => posed(p, m, (q) => draw(new Lean(q, 0, 0, 0, 1, 0), posedKit(K, m)));
  // la place à six pans, son liseré, ses dalles
  f.add(new THREE.CylinderGeometry(0.49, 0.495, 0.01, 6).rotateY(PI / 6), 0, -0.004, 0, 0xd4d8de); f.add(new THREE.RingGeometry(0.44, 0.449, 6, 1, 0).rotateX(-PI / 2), 0, 0.0018, 0, NEON, 'neon'); f.add(new THREE.RingGeometry(0.3, 0.303, 6, 1, 0).rotateX(-PI / 2), 0, 0.0018, 0, 0xa8aeb8); for (let k = 0; k < 6; k++) { const a = (k * PI) / 3 + PI / 6; f.add(new THREE.PlaneGeometry(0.003, 0.15).rotateX(-PI / 2), Math.sin(a + PI / 6) * 0.37, 0.0018, Math.cos(a + PI / 6) * 0.37, 0xa8aeb8, false, 0, 0, a + PI / 6); }
  // le socle de lévitation : la coupelle, ses anneaux, trois griffes aimantées
  f.cyl(0.13, 0.15, 0.03, 16, 0, 0, 0, DARK); f.cyl(0.09, 0.1, 0.02, 14, 0, 0.03, 0, SHELL); for (const [r, y] of [[0.132, 0.022], [0.094, 0.046]]) f.add(new THREE.CylinderGeometry(r, r, 0.006, 16, 1, true), 0, y, 0, NEON, 'neon'); f.cyl(0.06, 0.06, 0.004, 12, 0, 0.05, 0, NEON2, 'neon');
  for (const a of [PI, 1.25, -1.25]) { const P = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]; f.tube(P(0.15, 0.01), P(0.23, 0.1), 0.018, SHELL, false, 6); f.ball(0.02, ...P(0.23, 0.1), GREY); f.tube(P(0.23, 0.1), P(0.25, 0.29), 0.015, SHELL, false, 6); f.ball(0.017, ...P(0.25, 0.29), GREY); f.tube(P(0.25, 0.29), P(0.205, 0.39), 0.012, SHELL, false, 6); f.ball(0.017, ...P(0.2, 0.4), NEON, 'neon'); }
  // le ballon-planète et ses coutures
  seams(f, R, BY, 3, 28);
  // deux paniers plantés dessus, chacun a sa raquette de lumière
  for (const s of [-1, 1]) on(at(s * 0.95, 0), (g) => { hoop(g, s, 0, 0, 0.17, s > 0 ? NEON2 : NEON, SHELL, GREY, 'neon'); g.cyl(0.024, 0.03, 0.012, 8, 0, -0.004, 0, DARK); });
  // le match : le smash en bottes à réaction, le robot à quatre bras, le sauteur, la coureuse
  const boots = (g: Lean, y: number, st = 0) => { for (const s of [-1, 1]) { g.box(0.024, 0.02, 0.036, s * 0.014, y - 0.004, s * st, DARK); g.add(new THREE.ConeGeometry(0.011, 0.034, 5).rotateX(PI), s * 0.014, y - 0.018, s * st, 0xffa040, 'neon'); } };
  on(at(0.5, 0.02, 0.055), (g, k) => { folk(k, g, 0, 0, PI / 2, HOME, { step: 0.05, legs: SKIN[3], skin: SKIN[3], hair: 0x2a2a2e, L: [-0.045, 0.115, -0.02], R: [0.024, 0.215, 0.036], work: { s: 1, amp: 0.3, freq: 0.7, tool: (h, w) => ball(h, w[0], w[1] + 0.02, w[2] + 0.004, 0.018) } }); const j = g.sub(0, 0, PI / 2); boots(j, 0, 0.05); });
  on(at(-0.5, 0.1), (g) => { const s = g.sub(0, 0, 0.5); s.cyl(0.024, 0.036, 0.03, 8, 0, 0, 0, DARK); s.add(new THREE.CylinderGeometry(0.0365, 0.0365, 0.006, 9, 1, true), 0, 0.006, 0, NEON, 'neon'); s.cyl(0.026, 0.034, 0.075, 8, 0, 0.03, 0, AWAY); s.ball(0.03, 0, 0.13, 0, SHELL, false, 1, 0.85, 1, 1); s.box(0.044, 0.014, 0.012, 0, 0.124, 0.022, DARK); s.box(0.034, 0.006, 0.004, 0, 0.128, 0.029, NEON2, 'neon'); });
  { const m = at(-0.5, 0.1); const k = posedKit(K, m); for (const [i, s] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { const g = new Lean(p, 0, 0, 0.5, 1, 0), draw = (q: Parts) => { const h = g.on(q, [0, 0, 0]), e: V3 = [s * 0.07, i ? 0.16 : 0.105, 0.03]; h.tube([s * 0.028, i ? 0.095 : 0.07, 0], e, 0.0065, GREY, false, 4); h.box(0.026, 0.026, 0.008, e[0], e[1] - 0.01, e[2], NEON); }; if (k.fan) k.fan(draw, g.w(s * 0.028, 0.08, 0), [Math.cos(0.5), 0, -Math.sin(0.5)], 0.35, 1.2 + i * 0.3, i + s); else posed(p, m, draw); } }
  on(at(-0.12, 0.12, 0.03), (g, k) => { folk(k, g, 0, 0, 1.2, AWAY, { legs: DARK, hair: 0xf05ab8, step: 0.03, L: [-0.05, 0.215, 0.0], R: [0.05, 0.215, 0.01], work: { s: -1, amp: 0.3, freq: 0.9 } }); boots(g.sub(0, 0, 1.2), 0, 0.03); });
  on(at(-0.5, 0.78), (g, k) => { folk(k, g, 0, 0, 1.9, HOME, { step: 0.05, legs: SKIN[1], skin: SKIN[1], hair: 0x4a3426, long: true, L: [-0.03, 0.11, 0.05], R: [0.045, 0.09, -0.03], work: { s: -1, amp: 0.6, freq: 1.6 } }); });
  on(at(-0.42, -0.5), (g, k) => { folk(k, g, 0, 0, 0.6, AWAY, { step: 0.045, legs: DARK, skin: SKIN[2], hair: 0xd8b060, L: [-0.07, 0.15, 0.03], R: [0.07, 0.15, 0.03] }); });
  // celui de dessous, la tête en bas, qui tape dans la main d'un gamin du sol
  on(at(0, 2.5), (g, k) => { folk(k, g, 0, 0, PI, HOME, { legs: SKIN[2], skin: SKIN[2], hair: 0xc86a30, step: 0.03, L: [-0.045, 0.222, 0.01], R: [0.075, 0.13, 0.03] }); });
  { const g = f.sub(0.085, 0.3, PI + 0.2, 0.84); g.box(0.075, 0.05, 0.06, 0, 0, 0, NEON2); g.plate(0.05, 0.006, 0.002, 0, 0.022, 0.03, DARK); folk(K, g, 0, 0, 0, 0xf2c84b, { y: 0.05, legs: DARK, hat: 'cap', hatColor: HOME, L: [-0.05, 0.15, 0.02], R: [0.036, 0.285, 0.04], work: { s: 1, amp: 0.35, freq: 0.8 } }); }
  // l'anneau : une piste claire penchée, ses deux liserés, le public tout autour
  { const m = T(0, BY - 0.005, 0).multiply(new THREE.Matrix4().makeRotationZ(-0.1)).multiply(new THREE.Matrix4().makeRotationX(0.2)), r0 = 0.285, r1 = 0.39, n = 30;
    posed(p, m, (q) => { const g = new Lean(q, 0, 0, 0, 1, 0); g.add(new THREE.RingGeometry(r0, r1, n).rotateX(-PI / 2), 0, 0, 0, SHELL); g.add(new THREE.RingGeometry(r0, r1, n).rotateX(PI / 2), 0, -0.012, 0, GREY); g.add(new THREE.CylinderGeometry(r1, r1, 0.012, n, 1, true), 0, -0.006, 0, NEON, 'neon'); g.add(new THREE.RingGeometry(r0 + 0.004, r0 + 0.011, n).rotateX(-PI / 2), 0, 0.002, 0, NEON2, 'neon');
      const kk = posedKit(K, m); for (let k = 0; k < 15; k++) { const a = 1.05 + k * 0.4, x = Math.sin(a) * 0.35, z = Math.cos(a) * 0.35; g.cyl(0.034, 0.026, 0.026, 8, x, 0, z, k % 2 ? HOME : 0xf0607a); viewer(kk, g, x, z, a + PI, 0.026, [0xf2c84b, 0x5a7ad8, 0xf08a6a, 0x5ac88a, 0xf2a6c8, 0x8a6ad8, 0xf0503a][k % 7], { beat: 0.9, legs: DARK, up: k % 5 === 2, long: k % 3 === 1, hair: [0x2a2a2e, 0xf05ab8, 0xd8b060, 0x5ae0f0][k % 4] }); } }); }
  // le tir manqué, resté en orbite, et sa traînée
  { const c = f.w(0, BY, 0), ax = new THREE.Vector3(0.5, 1, -0.12).normalize(), t = K.turn(c, ax.toArray() as V3, 0.9), u = new THREE.Vector3(0, 0, 1).cross(ax).normalize(), w = ax.clone().cross(u), o = (a: number): V3 => u.clone().multiplyScalar(Math.cos(a) * 0.44).add(w.clone().multiplyScalar(Math.sin(a) * 0.44)).toArray() as V3, g = new Lean(t, 0, 0, 0, 1, 0); ball(g, ...o(0), 0.026); for (let k = 1; k < 7; k++) g.tube(o(k * 0.1 + 0.02), o(k * 0.1 + 0.1), 0.006 - k * 0.0007, NEON2, 'neon', 3); }
  // le tableau porté par deux drones
  { const y = 1.07, z = -0.3; f.add(pill(0.42, 0.13, 0.014, 0.03), 0, y, z, DARK); const g = new Flat(p); neonWord(g, '98', -0.115, y - 0.036, z + 0.012, 0.88, NEON, NEON); neonWord(g, '97', 0.115, y - 0.036, z + 0.012, 0.88, NEON2, NEON2); for (const s of [-1, 1]) { f.box(0.05, 0.016, 0.03, s * 0.13, y + 0.085, z, GREY); f.tube([s * 0.13, y + 0.062, z], [s * 0.13, y + 0.088, z], 0.003, GREY, false, 3); for (const d of [-1, 1]) f.cyl(0.026, 0.026, 0.003, 9, s * 0.13 + d * 0.042, y + 0.104, z, 0x9aa0a8); f.box(0.012, 0.006, 0.004, s * 0.13, y + 0.09, z + 0.016, NEON, 'neon'); } const b = f.sub(0, z - 0.008, PI); b.add(new THREE.CircleGeometry(0.045, 12), 0, y, 0, BALL, 'neon'); b.plate(0.09, 0.004, 0.002, 0, y - 0.002, 0, DARK); b.plate(0.004, 0.09, 0.002, 0, y - 0.045, 0, DARK); for (const s of [-1, 1]) b.plate(0.08, 0.01, 0.002, s * 0.12, y - 0.005, 0, s < 0 ? NEON : NEON2, 'neon'); }
  // la boutique de baskets à réaction : la chaussure géante qui tourne, le vendeur, le client emporté par la sienne
  { const x = -0.33, z = 0.16; f.cyl(0.06, 0.066, 0.05, 12, x, 0, z, DARK); f.add(new THREE.CylinderGeometry(0.061, 0.061, 0.006, 12, 1, true), x, 0.044, z, NEON2, 'neon'); f.cyl(0.05, 0.05, 0.004, 12, x, 0.05, z, SHELL);
    const g = new Lean(K.turn(f.w(x, 0.062, z), [0, 1, 0], 0.7), 0, 0, 0, 1.25, 0); g.box(0.115, 0.014, 0.042, 0, 0, 0, WHITE); g.box(0.06, 0.026, 0.038, 0.022, 0.014, 0, HOME); g.add(new THREE.CylinderGeometry(0.019, 0.019, 0.05, 7, 1, false, -PI / 2, PI).rotateZ(-PI / 2), 0.028, 0.026, 0, HOME); g.box(0.054, 0.062, 0.036, -0.028, 0.014, 0, HOME); g.box(0.046, 0.008, 0.028, -0.028, 0.074, 0, WHITE); for (let k = 0; k < 3; k++) g.box(0.006, 0.004, 0.03, 0.002 + k * 0.012, 0.044 - k * 0.002, 0, WHITE); for (const s of [-1, 1]) g.box(0.05, 0.008, 0.002, -0.018, 0.034, s * 0.0195, NEON2, 'neon', 0.35); g.box(0.02, 0.018, 0.024, -0.066, 0.012, 0, GREY); g.add(new THREE.ConeGeometry(0.01, 0.03, 6).rotateZ(PI / 2), -0.09, 0.021, 0, 0xffa040, 'neon');
    const h = f.sub(-0.24, 0.35, 0.4), fly = (q: Parts) => { const j = h.on(q, [0, 0, 0]); folk(still, j, 0, 0, 0, 0xf0607a, { y: 0.045, step: 0.055, legs: DARK, hair: 0xd8b060, L: [-0.085, 0.215, 0.0], R: [0.085, 0.17, 0.02] }); for (const s of [-1, 1]) { j.box(0.026, 0.022, 0.042, s * 0.014, 0.036, s * 0.052, HOME); j.add(new THREE.ConeGeometry(0.012, 0.034, 5).rotateX(PI), s * 0.014, 0.018, s * 0.052, 0xffa040); } }; if (K.fan) K.fan(fly, h.w(0, 0.13, 0), [0, 0, 1], 0.32, 0.45, 0, 0.06); else fly(p); }
  // le champion robot monté sur ressorts, penché sur le carnet d'un tout petit admirateur
  { const g = f.sub(0.33, 0.19, 0.35); for (const s of [-1, 1]) { g.box(0.03, 0.014, 0.05, s * 0.022, 0, 0.005, HOME); for (let k = 0; k < 5; k++) g.add(new THREE.TorusGeometry(0.011, 0.003, 3, 7).rotateX(PI / 2), s * 0.022, 0.024 + k * 0.02, 0, k % 2 ? GREY : STEEL); } g.box(0.07, 0.03, 0.04, 0, 0.118, 0, HOME); g.add(new THREE.BoxGeometry(0.075, 0.085, 0.045), 0, 0.185, 0.012, AWAY, false, 0, 0.3); g.plate(0.03, 0.03, 0.003, 0, 0.165, 0.032, HOME); g.ball(0.034, 0, 0.255, 0.04, SHELL, false, 1, 0.85, 1, 1); g.box(0.05, 0.015, 0.012, 0, 0.243, 0.066, DARK); for (const s of [-1, 1]) g.box(0.01, 0.007, 0.004, s * 0.012, 0.247, 0.073, NEON2, 'neon'); g.tube([-0.04, 0.215, 0.02], [-0.07, 0.15, 0.03], 0.008, GREY, false, 5); ball(g, -0.078, 0.135, 0.036, 0.024); g.tube([0.04, 0.215, 0.02], [0.045, 0.15, 0.075], 0.008, GREY, false, 5); g.tube([0.045, 0.145, 0.075], [0.035, 0.125, 0.09], 0.003, NEON2, false, 3);
    const k = g.sub(0.015, 0.135, PI, 0.66); folk(K, k, 0, 0, 0, 0x5ac88a, { legs: DARK, hair: 0x2a2a2e, L: [-0.02, 0.165, 0.045], R: [0.02, 0.165, 0.045] }); k.box(0.06, 0.006, 0.045, 0, 0.175, 0.05, WHITE); }
  // les arbres en pot, le banc de lumière, le drapeau
  for (const [x, z] of [[0.4, -0.12], [-0.4, -0.12], [0.22, -0.36], [-0.22, -0.36]]) { f.cyl(0.032, 0.024, 0.036, 6, x, 0, z, SHELL); f.ball(0.036, x, 0.07, z, 0x4a9a5a); f.ball(0.026, x + 0.006, 0.112, z, 0x5ab06a); }
  f.cyl(0.0035, 0.0035, 0.2, 4, 0.02, 0, 0.42, GREY); f.box(0.075, 0.045, 0.004, 0.06, 0.15, 0.42, TEAM_FLAG);
  if (K.far) far5(K.far(), NEON, NEON2, HOME);
}
function far5(q: Parts, NEON: number, NEON2: number, HOME: number) {
  const f = new Lean(q), SHELL = 0xeef0f2, DARK = 0x2a2e38, R = 0.2, BY = 0.6, body = (x: number, z: number, y: number, c: number) => f.shell('b', 0.06, 0.08, 0.045, x, y, z, c), top = (x: number, z: number, y: number, c = 0xc89870) => f.shell('b', 0.034, 0.045, 0.034, x, y, z, c);
  f.add(new THREE.CylinderGeometry(0.49, 0.495, 0.01, 6).rotateY(PI / 6), 0, -0.004, 0, 0xd4d8de); f.cyl(0.13, 0.15, 0.04, 8, 0, 0, 0, DARK); f.cyl(0.09, 0.09, 0.006, 8, 0, 0.04, 0, NEON, 'neon');
  for (const a of [PI, 1.25, -1.25]) { const P = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]; f.tube(P(0.15, 0.01), P(0.24, 0.14), 0.017, SHELL, false, 3); f.tube(P(0.24, 0.14), P(0.205, 0.39), 0.014, SHELL, false, 3); }
  seams(f, R, BY, 2, 16);
  const at = (a: number, b: number) => new THREE.Matrix4().makeTranslation(0, BY + 0.012, 0).multiply(new THREE.Matrix4().makeRotationZ(-a)).multiply(new THREE.Matrix4().makeRotationX(b)).multiply(new THREE.Matrix4().makeTranslation(0, R, 0));
  for (const s of [-1, 1]) posed(q, at(s * 0.95, 0), (h) => { const g = new Lean(h, 0, 0, 0, 1, 0); g.shell('b', 0.016, 0.19, 0.016, 0, 0, 0, 0xb8bec8); g.box(0.01, 0.095, 0.145, -s * 0.044, 0.164, 0, SHELL); g.box(0.05, 0.01, 0.05, -s * 0.078, 0.166, 0, s > 0 ? NEON2 : NEON, 'neon'); });
  for (const [a, b, c] of [[0.5, 0.02, HOME], [-0.5, 0.1, 0xf6f4ee], [-0.12, 0.12, 0xf6f4ee], [-0.5, 0.78, HOME], [-0.42, -0.5, 0xf6f4ee]]) posed(q, at(a, b), (h) => { const g = new Lean(h, 0, 0, 0, 1, 0); g.shell('b', 0.055, 0.1, 0.04, 0, 0.035, 0, c); g.shell('b', 0.034, 0.045, 0.034, 0, 0.135, 0, 0xc89870); });
  posed(q, new THREE.Matrix4().makeTranslation(0, BY - 0.005, 0).multiply(new THREE.Matrix4().makeRotationZ(-0.1)).multiply(new THREE.Matrix4().makeRotationX(0.2)), (h) => { const g = new Lean(h, 0, 0, 0, 1, 0); g.add(new THREE.RingGeometry(0.285, 0.39, 18).rotateX(-PI / 2), 0, 0, 0, SHELL); g.add(new THREE.RingGeometry(0.285, 0.39, 14).rotateX(PI / 2), 0, -0.012, 0, 0xb8bec8); g.add(new THREE.CylinderGeometry(0.391, 0.391, 0.012, 18, 1, true), 0, -0.006, 0, NEON, 'neon'); for (let k = 0; k < 15; k++) { const a = 1.05 + k * 0.4; g.shell('b', 0.055, 0.085, 0.045, Math.sin(a) * 0.35, 0.02, Math.cos(a) * 0.35, [0xf2c84b, 0x5a7ad8, 0xf08a6a, 0x5ac88a, 0xf2a6c8, 0x8a6ad8, 0xf0503a][k % 7], false, 0, a); } });
  f.shell('b', 0.42, 0.13, 0.016, 0, 1.005, -0.3, DARK); for (const s of [-1, 1]) f.plate(0.12, 0.07, 0.004, s * 0.115, 1.035, -0.29, s < 0 ? NEON : NEON2, 'neon'); f.cyl(0.06, 0.066, 0.05, 6, -0.33, 0, 0.16, DARK);
  f.shell('b', 0.07, 0.24, 0.05, 0.33, 0, 0.19, 0xf6f4ee); top(0.34, 0.22, 0.23, SHELL); for (const [x, z, c] of [[0.085, 0.3, 0xf2c84b], [0.385, 0.31, 0x5ac88a]]) { body(x, z, 0, c); top(x, z, 0.08); } for (const [x, z] of [[0.4, -0.12], [-0.4, -0.12], [0.22, -0.36], [-0.22, -0.36]]) f.ball(0.045, x, 0.06, z, 0x4a9a5a, false, 1, 1.3, 1);
}
