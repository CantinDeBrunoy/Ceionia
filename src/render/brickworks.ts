import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, IRON, H, dk, tiledRoof, horse, blob, dog } from './maquette';
import { folk } from './barber';
import { lampPost, tree } from './police';
import { ground } from './stable';
import { at, disc } from './well';

/**
 * La briqueterie (2 × 2) façon maquette (lot 14f, 25 déc. 2026), âges 3 à 5, de -0,98 à 0,98, façade vers +z. À chaque âge on
 * suit la brique, de l'argile pâle au rouge cuit. Au moins deux fumées (`tests/briques.test.ts`).
 * - Âge industriel, les pattes du chat : l'âne tourne au broyeur, le mouleur moule, les briques fraîches sèchent au soleil… et
 *   le chat vient de les traverser. Deux fours en bouteille, la chaîne d'hommes qui se lancent les briques.
 * - Époque moderne, le hachoir : l'argile passe dans un hachoir géant, il en sort un boudin que le fil coupe en tranches. Elles
 *   entrent pâles dans le four-tunnel et ressortent rouges. Un couple hésite devant douze rouges presque pareils.
 * - Âge futuriste, la brique à tenons : le jouet devenu grand. L'usine est bâtie avec ce qu'elle fabrique, la grue pose la
 *   pièce qui manque, on suit la notice, et quelqu'un a marché pieds nus sur une brique.
 */
const WHITE = 0xf4f2ee, LIT = 0xffe2a0, STEEL = 0x5d6878, PALE = 0xc4cad2, INK = 0x26262e, CLAY = 0xc8a582, WET = 0xa88a6c, SOOT = 0x3a2e2a;

// ---------- Pièces ----------

/** Une brique posée, sans son dessous */
const brick = (f: Lean, x: number, y: number, z: number, c: number, ry = 0, w = 0.09, h = 0.034, d = 0.05) => f.shell('b', w, h, d, x, y, z, c, false, 0, ry);
/** Pile de briques : `rows` assises croisées de `w` × `d`, les joints marqués, quelques briques posées dessus */
function pile(f: Lean, x: number, z: number, ry: number, w: number, d: number, rows: number, c: number, seed: number, y = 0) {
  const g = f.sub(x, z, ry), h = 0.036;
  for (let r = 0; r < rows; r++) { const o = (r % 2) * 0.006, q = dk(c, 0.86 + H(r, seed) * 0.28); g.shell(r < rows - 1 ? 'tb' : 'b', w - o, h - 0.004, d - o, 0, y + r * h, 0, q); const n = Math.max(2, Math.round(w / 0.06)); for (let k = 1; k < n; k++) for (const s of [-1, 1]) g.box(0.004, h - 0.006, 0.003, -w / 2 + ((k + (r % 2) * 0.4) * w) / n, y + r * h + 0.001, (s * (d - o)) / 2, dk(c, 0.55)); }
  brick(g, -w * 0.2, y + rows * h, 0.01, dk(c, 1.12), 0.3); brick(g, w * 0.22, y + rows * h, -0.02, c, -0.2);
}
/** Chat, tourné vers +z local : assis (`sit`) ou en marche, la queue en l'air */
export function cat(f: Lean, x: number, y: number, z: number, ry: number, c: number, sit = false) {
  const g = at(f, x, y, z, ry, 1.15), e = dk(c, 0.7);
  if (sit) { g.cup(0.014, 0.026, 0.05, 6, 0, 0, 0, c); g.shell('b', 0.032, 0.028, 0.028, 0, 0.046, 0.008, c); for (const s of [-1, 1]) g.add(new THREE.ConeGeometry(0.007, 0.016, 3), s * 0.01, 0.08, 0.006, e); g.tube([0.018, 0.006, -0.014], [0.036, 0.01, 0.018], 0.0055, e, false, 4); }
  else { g.box(0.026, 0.026, 0.07, 0, 0.026, 0, c); g.shell('', 0.03, 0.027, 0.028, 0, 0.044, 0.044, c); for (const s of [-1, 1]) { g.add(new THREE.ConeGeometry(0.007, 0.016, 3), s * 0.01, 0.078, 0.042, e); g.shell('tb', 0.009, 0.028, 0.01, s * 0.008, 0, 0.026, e); g.shell('tb', 0.009, 0.028, 0.01, s * 0.008, 0, -0.026, c); } g.tube([0, 0.046, -0.034], [0.006, 0.1, -0.05], 0.0055, e, false, 4); }
}
/** Flamme vue par une gueule : l'arche de brique, le feu dedans */
function mouth(g: Lean, y: number, z: number, w: number, h: number, c: number) {
  g.box(w + 0.05, h + 0.045, 0.06, 0, 0, z - 0.02, c); g.plate(w, h * 0.6, 0.006, 0, y, z + 0.012, 0xff6a2a, true); g.add(new THREE.CircleGeometry(w / 2, 6, 0, PI).scale(1, (h * 0.8) / w, 1), 0, y + h * 0.6, z + 0.0155, 0xffa040, true); g.plate(w * 0.5, h * 0.3, 0.008, 0, y, z + 0.013, 0xffe07a, true);
}
/** Wagonnet, le long de x : châssis, roues */
function truckle(g: Lean, x: number, y: number, w: number, c: number) {
  g.box(w, 0.018, 0.17, x, y + 0.03, 0, c); for (const u of [-w * 0.3, w * 0.3]) for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 7).rotateX(PI / 2), x + u, y + 0.022, s * 0.07, 0x3a3a40); }
}

// ---------- Âge industriel : les pattes du chat ----------

/** Profil du four en bouteille (rayon, hauteur), à l'échelle 1 */
const BOTTLE: [number, number][] = [[0.96, 0], [1.06, 0.1], [1.12, 0.22], [1.08, 0.36], [0.9, 0.52], [0.6, 0.68], [0.4, 0.8], [0.34, 0.92], [0.4, 1]];
const girth = (t: number) => { let k = 0; while (k < BOTTLE.length - 2 && BOTTLE[k + 1][1] < t) k++; const [r0, y0] = BOTTLE[k], [r1, y1] = BOTTLE[k + 1]; return r0 + ((r1 - r0) * (t - y0)) / (y1 - y0); };
function kiln(f: Lean, x: number, z: number, r: number, h: number, c: number, seg: number, seed: number, fires: number[], far = false) {
  const g = f.sub(x, z), part = (a: number, b: number, col: number) => g.add(new THREE.LatheGeometry(BOTTLE.slice(a, b + 1).map(([q, y]) => new THREE.Vector2(q * r, y * h)), seg), 0, 0, 0, col);
  part(0, 4, c); part(4, 6, dk(c, 0.86)); part(6, 8, dk(c, 0.62)); g.wall(r * 0.34, r * 0.4, 0.02, seg, 0, h - 0.004, 0, SOOT); disc(g, 0, h - 0.02, 0, r * 0.36, seg, 0x1c1614);
  for (const t of far ? [0.32] : [0.15, 0.32, 0.47, 0.66]) g.wall(girth(t + 0.012) * r + 0.007, girth(t) * r + 0.007, 0.024, seg, 0, t * h, 0, IRON);
  if (!far) for (let k = 0; k < Math.round(r * 200); k++) { const a = H(k, seed) * PI * 2, t = 0.05 + H(k, seed + 1) * 0.68, d = Math.atan2((girth(t) - girth(t + 0.03)) * r, 0.03 * h); g.sub(0, 0, a).add(new THREE.PlaneGeometry(0.062, 0.026).rotateX(-d), 0, t * h, girth(t) * r * 0.985 + 0.011, dk(c, [0.66, 0.82, 1.28, 1.5][Math.floor(H(k, seed + 2) * 4)])); }
  for (const a of fires) { const q = g.sub(0, 0, a); if (far) q.plate(0.12, 0.13, 0.02, 0, 0.01, r * 1.05, 0xff7a2a, true); else mouth(q, 0.012, r * 1.05, r * 0.3, 0.13, dk(c, 0.8)); }
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), RED = [0xb4583e, 0xa85c48, 0xbc6a42][v], PAINT = [0x3a6a5a, 0x3a5a86, 0x8a4a3a][v], CAT = [0xe08a3a, 0x4a4650, 0xf0e8dc][v];
  ground(f, -0.05, 0.12, 0.9, 0.7, 0xb89a74, 701, 0.002, 26, 3.4); ground(f, 0.12, -0.56, 0.74, 0.36, 0xa88a68, 702, 0.005, 18, 3); disc(f, -0.52, 0.007, 0.14, 0.33, 18, 0x9a7a58, 0.23);

  // --- Les deux fours en bouteille ---
  kiln(f, 0.2, -0.42, 0.38, 1.42, RED, 16, 711, [-0.75, 0.05, 0.85]); kiln(f, -0.55, -0.64, 0.235, 0.92, dk(RED, 0.92), 12, 721, [0.1, -1.1]); K.smoke(...f.w(0.2, 1.5, -0.42), 2); K.smoke(...f.w(-0.55, 0.99, -0.64), 0);
  // la porte par où l'on défourne, à droite : l'arche noire, les briques rouges qu'on voit dedans, la rampe
  { const g = f.sub(0.2, -0.42, 1.75); g.box(0.24, 0.31, 0.05, 0, 0, 0.392, dk(RED, 0.78)); g.plate(0.17, 0.2, 0.006, 0, 0, 0.418, 0x2a1a16); g.add(new THREE.CircleGeometry(0.085, 7, 0, PI), 0, 0.2, 0.4215, 0x2a1a16); for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) g.plate(0.068, 0.03, 0.006, -0.037 + k * 0.074, 0.002 + r * 0.036, 0.424, dk(RED, 1.1 + H(r + k * 5, 731) * 0.3)); }
  // le chauffeur recharge, son tas de charbon
  f.add(new THREE.IcosahedronGeometry(0.075, 0).scale(1.3, 0.7, 1), -0.18, 0, 0.0, 0x2a2828); folk(K, f, 0.12, 0.13, PI - 0.1, 0xe8dcc0, { legs: 0x4a3a30, hat: 'cap', hatColor: 0x3a2a22, L: [-0.02, 0.1, 0.05], R: [0.02, 0.13, 0.04], work: { s: 1, amp: 0.4, freq: 0.9, tool: (q) => { q.tube([0.02, 0.15, -0.02], [0.02, 0.07, 0.13], 0.006, C.wood, false, 4); q.box(0.045, 0.012, 0.05, 0.02, 0.056, 0.145, IRON); } } });

  // --- L'argile : le talus, l'homme à la pelle, le broyeur que fait tourner l'âne ---
  for (const [x, z, r, c] of [[-0.86, -0.22, 0.13, WET], [-0.93, -0.06, 0.08, CLAY], [-0.74, -0.27, 0.07, CLAY]]) f.add(new THREE.IcosahedronGeometry(r, 0).scale(1.1, 0.8, 1), x, 0, z, c, false, 0, 0, x * 7);
  { const x = -0.52, z = 0.14, g = f.sub(x, z); g.wall(0.185, 0.2, 0.08, 14, 0, 0, 0, 0x8a7a68); disc(g, 0, 0.08, 0, 0.187, 14, 0xa89a88, 0.155); disc(g, 0, 0.066, 0, 0.158, 12, WET); g.cyl(0.022, 0.026, 0.22, 7, 0, 0.05, 0, C.darkwood);
    const piv = g.w(0, 0.1, 0), q = g.on(K.turn(piv, [0, 1, 0], -0.055), piv); q.box(0.46, 0.022, 0.026, 0.09, 0.166, 0, C.wood); q.add(new THREE.CylinderGeometry(0.098, 0.098, 0.05, 11).rotateZ(PI / 2), 0.1, 0.166, 0, 0xb4aca0); q.add(new THREE.CylinderGeometry(0.03, 0.03, 0.056, 7).rotateZ(PI / 2), 0.1, 0.166, 0, IRON); horse(at(q, 0.3, -0.004, 0.02, PI / 2, 0.86), 0x8a7f78, 0x4a4440); q.tube([0.3, 0.17, 0], [0.3, 0.12, 0.05], 0.006, C.darkwood, false, 3); }
  { const g = folk(K, f, -0.86, 0.02, PI + 0.35, PAINT, { hat: 'brim', hatColor: 0xc8a868, legs: 0x5a4a3a, L: [-0.02, 0.1, 0.05], R: [0.02, 0.13, 0.04] }); g.tube([0.02, 0.15, -0.01], [0.01, 0.05, 0.13], 0.006, C.wood, false, 4); g.box(0.045, 0.02, 0.045, 0.01, 0.045, 0.14, WET); }

  // --- La table du mouleur : la motte, le moule à briques, trois briques crues ---
  { const g = f.sub(-0.02, 0.36, 0.12); g.box(0.34, 0.02, 0.15, 0, 0.1, 0, C.wood); for (const s of [-1, 1]) for (const d of [-0.055, 0.055]) g.shell('tb', 0.018, 0.1, 0.018, s * 0.15, 0, d, C.darkwood); g.add(new THREE.IcosahedronGeometry(0.04, 0).scale(1.2, 0.8, 1), -0.11, 0.135, 0, WET); brick(g, 0.12, 0.12, 0.03, CLAY); brick(g, 0.115, 0.12, -0.035, CLAY);
    for (const s of [-1, 1]) { g.box(0.11, 0.032, 0.008, 0.01, 0.12, 0.01 + s * 0.034, C.darkwood); g.box(0.008, 0.032, 0.06, 0.01 + s * 0.055, 0.12, 0.01, C.darkwood); } g.box(0.1, 0.024, 0.06, 0.01, 0.12, 0.01, WET);
    folk(K, g, -0.01, -0.115, 0, 0xd8c8a8, { hat: 'brim', hatColor: 0xb8945a, apron: 0x7a5a3a, L: [-0.03, 0.15, 0.09], R: [0.03, 0.19, 0.08], work: { s: 1, amp: 0.35, freq: 1.4 } }); }

  // --- Les briques fraîches, bien rangées au soleil, et les empreintes : il les a traversées de bout en bout ---
  const X0 = -0.72, Z0 = 0.585, DX = 0.122, DZ = 0.088, NX = 10;
  for (let i = 0; i < NX; i++) for (let j = 0; j < 4; j++) if (!(i > 7 && j > 1)) brick(f, X0 + i * DX, 0.002, Z0 + j * DZ, dk(CLAY, 0.94 + H(i * 5 + j, 741) * 0.14), (H(i * 5 + j, 742) - 0.5) * 0.1, 0.104, 0.034, 0.066);
  const paw = (x: number, z: number, a: number) => { const g = f.sub(x, z, a), c = 0x5a4230; g.add(new THREE.CircleGeometry(0.0175, 6).rotateX(-PI / 2), 0, 0.0385, 0, c); for (const [u, w] of [[-0.016, 0.018], [0, 0.027], [0.016, 0.018]]) g.add(new THREE.CircleGeometry(0.0078, 4).rotateX(-PI / 2), u, 0.0385, w, c); };
  for (let k = 0; k < 13; k++) { const t = k / 12, x = X0 - 0.02 + t * 0.98, z = Z0 + 0.235 - Math.sin(t * 2.6) * 0.17 - t * 0.05; paw(x + (k % 2) * 0.006, z + (k % 2 ? 0.017 : -0.017), PI / 2 - 0.1 + Math.cos(t * 2.6) * 0.35); }
  cat(f, 0.36, 0.036, 0.665, 1.35, CAT);
  // le contremaître lève les bras au ciel, l'apprenti est plié de rire
  { const g = folk(K, f, 0.5, 0.62, -1.3, 0xe8dcc0, { hat: 'top', hatColor: INK, legs: 0x5a4a6a, beard: [0x5a3a22, 0.02], L: [-0.055, 0.25, 0.03], R: [0.055, 0.25, 0.03] }); g.plate(0.046, 0.05, 0.004, 0, 0.072, 0.018, 0xa8323a); g.plate(0.03, 0.008, 0.006, 0, 0.09, 0.019, 0xd8a848); } folk(K, f, 0.3, 0.485, 0.2, 0x7a9ab0, { hat: 'cap', hatColor: PAINT, legs: 0x4a5a6a, L: [-0.012, 0.11, 0.03], R: [0.012, 0.115, 0.032] });

  // --- Le séchoir à claire-voie : quatre étagères de briques qui pâlissent ---
  { const g = f.sub(0.78, 0.24, PI / 2); for (const x of [-0.29, 0, 0.29]) for (const s of [-1, 1]) g.shell('tb', 0.024, 0.34, 0.024, x, 0, s * 0.13, C.darkwood); tiledRoof(f.p, g.X(0, 0), 0.352, g.Z(0, 0), 0.62, 0.32, 0.12, dk(RED, 1.05), C.wood, PI / 2, 4, 0.03);
    for (let r = 0; r < 4; r++) { const y = 0.03 + r * 0.078; g.box(0.6, 0.01, 0.24, 0, y, 0, C.wood); for (let k = 0; k < 7; k++) { const c = dk([WET, CLAY, 0xd8b898, 0xe0c4a8][r], 0.94 + H(k + r * 9, 751) * 0.12); if (k + r !== 7) for (const s of [-1, 1]) g.shell('b', 0.05, 0.034, 0.09, -0.252 + k * 0.084, y + 0.01, s * 0.06, c); } } }
  // --- On défourne : l'un lance, les briques volent, l'autre range ; le wagonnet part pour le chemin de fer ---
  folk(K, f, 0.68, -0.32, PI / 2 + 0.2, 0x8a6a4a, { hat: 'cap', hatColor: INK, legs: 0x3a4a5a, L: [-0.03, 0.15, 0.07], R: [0.03, 0.16, 0.07], work: { s: 1, amp: 0.5, freq: 1.1 } }); folk(K, f, 0.93, -0.38, -PI / 2, PAINT, { hat: 'brim', hatColor: 0xc8a868, legs: 0x4a3a30, L: [-0.03, 0.14, 0.07], R: [0.03, 0.14, 0.07] });
  for (const [x, y, r] of [[0.755, 0.2, 0.4], [0.81, 0.225, 0.9], [0.862, 0.18, 0.2]]) f.add(new THREE.BoxGeometry(0.05, 0.026, 0.034).rotateZ(r), x, y, -0.34, dk(RED, 1.15)); pile(f, 0.84, -0.6, 0, 0.24, 0.16, 6, dk(RED, 1.12), 761); pile(f, 0.8, -0.82, 0.1, 0.22, 0.14, 4, RED, 762);
  { const g = f.sub(0.76, 0.86); for (const s of [-1, 1]) g.shell('blr', 0.44, 0.014, 0.012, 0, 0.008, s * 0.07, 0x8a8a92); for (let k = 0; k < 5; k++) g.plate(0.03, 0.008, 0.18, -0.18 + k * 0.09, 0.001, 0, 0x6a4e36); truckle(g, 0.03, 0.02, 0.26, C.darkwood); pile(g, 0.03, 0, 0, 0.22, 0.13, 3, dk(RED, 1.12), 763, 0.07); folk(K, g, -0.19, 0, PI / 2, 0x6a5a4a, { hat: 'cap', hatColor: PAINT, step: 0.03, L: [-0.03, 0.12, 0.065], R: [0.03, 0.12, 0.065] }); }
  lampPost(f, -0.9, 0.42, 0.36, 0x2e3a3a); lampPost(f, 0.56, 0.42, 0.36, 0x2e3a3a); tree(f, -0.9, -0.88, 0.85, 0x7a9a50);
}

// ---------- Époque moderne : le hachoir ----------

const SUN4 = 0xf2c23a, HOT = [0x8a3420, 0xd8501e, 0xff9a30, 0xffe08a, 0xff8a30];
/** La tranche d'argile, de la pâle à la rouge */
const cooked = (red: number, t: number) => new THREE.Color(0xd8b898).lerp(new THREE.Color(red), t).getHex();
/** Le hachoir géant : le pied, le corps et sa bouche, l'entonnoir ; la manivelle tourne */
function mincer(f: Lean, K: ModelKit, c: number) {
  const g = f.sub(-0.64, 0.2); g.box(0.3, 0.03, 0.28, 0, 0, 0, STEEL); for (const s of [-1, 1]) g.box(0.05, 0.16, 0.18, s * 0.1, 0.03, 0, dk(c, 0.75)); const lie = (r0: number, r1: number, w: number, x: number, col: number, seg = 14, open = false) => g.add(new THREE.CylinderGeometry(r0, r1, w, seg, 1, open).rotateZ(-PI / 2), x, 0.33, 0, col);
  lie(0.165, 0.165, 0.34, -0.02, c); lie(0.195, 0.195, 0.05, 0.17, dk(c, 0.82)); lie(0.18, 0.14, 0.05, -0.205, dk(c, 0.82)); for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.39; g.add(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6).rotateZ(PI / 2), 0.2, 0.33 + Math.cos(a) * 0.165, Math.sin(a) * 0.165, PALE); }
  g.shell('l', 0.012, 0.15, 0.2, 0.198, 0.255, 0, 0x4a3a30);
  // l'entonnoir et sa montagne d'argile
  g.add(new THREE.LatheGeometry([[0.1, 0.45], [0.11, 0.55], [0.27, 0.78], [0.285, 0.8]].map(([r, y]) => new THREE.Vector2(r, y)), 16), -0.03, 0, 0, c); g.add(new THREE.LatheGeometry([[0.27, 0.78], [0.11, 0.55]].map(([r, y]) => new THREE.Vector2(r, y)), 16), -0.03, 0, 0, dk(c, 0.7)); g.wall(0.293, 0.285, 0.022, 16, -0.03, 0.79, 0, PALE); g.add(new THREE.IcosahedronGeometry(0.22, 1).scale(1.05, 0.5, 1.05), -0.03, 0.76, 0, CLAY); g.add(new THREE.IcosahedronGeometry(0.09, 0), 0.05, 0.86, 0.04, WET);
  const piv = g.w(-0.24, 0.33, 0), q = g.on(K.turn(piv, [1, 0, 0], 0.14), piv); q.add(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 7).rotateZ(PI / 2), -0.255, 0.33, 0, PALE); q.box(0.022, 0.26, 0.045, -0.27, 0.32, 0, PALE); q.add(new THREE.CylinderGeometry(0.03, 0.022, 0.09, 8).rotateZ(PI / 2), -0.3, 0.55, 0, 0xc8463a);
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), TRIM = [0x3f9a94, 0xd8a030, 0x5a7ab8][v], RED = [0xb84a34, 0xa8503c, 0xc05a34][v], ASPH = 0xb4b0a8;
  ground(f, 0.1, 0.18, 0.86, 0.42, ASPH, 801, 0.002, 24, 5); ground(f, 0.04, -0.6, 0.9, 0.32, 0xc4bcae, 802, 0.005, 22, 5); ground(f, -0.68, 0.76, 0.26, 0.2, CLAY, 803, 0.006, 14, 2.4);

  // --- L'argile : le tas, la pelle mécanique qui remplit le hachoir ---
  for (const [x, z, r, c] of [[-0.86, 0.82, 0.12, CLAY], [-0.72, 0.9, 0.08, WET], [-0.93, 0.66, 0.06, WET]]) f.add(new THREE.IcosahedronGeometry(r, 0).scale(1.1, 0.8, 1), x, 0, z, c, false, 0, 0, x * 7);
  { const Y = 0xf2b430, g = f.sub(-0.5, 0.74, PI / 2 + 0.35); for (const s of [-1, 1]) { g.box(0.24, 0.05, 0.05, 0, 0, s * 0.07, INK); g.box(0.15, 0.022, 0.052, 0, 0.014, s * 0.071, 0x5a5a60); } g.box(0.2, 0.05, 0.16, -0.02, 0.055, 0, Y); g.box(0.09, 0.1, 0.075, 0.03, 0.105, 0.04, Y); g.box(0.07, 0.055, 0.079, 0.036, 0.14, 0.04, 0x9fc8e0); g.box(0.1, 0.06, 0.15, -0.09, 0.105, 0, dk(Y, 0.9));
    const A: V3 = [0.05, 0.13, -0.045], B: V3 = [0.16, 0.6, -0.045], D: V3 = [0.4, 0.98, -0.045]; g.tube(A, B, 0.02, Y, false, 4); g.tube(B, D, 0.017, Y, false, 4); g.tube([0.08, 0.16, -0.045], [0.18, 0.5, -0.045], 0.008, PALE, false, 4); g.tube([0.15, 0.68, -0.045], [0.32, 0.92, -0.045], 0.007, PALE, false, 4); g.box(0.09, 0.08, 0.1, 0.43, 0.92, -0.045, dk(Y, 0.75), false, -0.5); g.add(new THREE.IcosahedronGeometry(0.042, 0), 0.45, 0.9, -0.045, CLAY); }
  mincer(f, K, TRIM);

  // --- Le boudin d'argile sur ses rouleaux, le fil qui le coupe, les tranches qui s'écartent ---
  { const g = f.sub(0, 0.2), y = 0.255; g.box(1.0, 0.024, 0.2, 0.16, 0.2, 0, STEEL); for (const s of [-1, 1]) g.box(1.0, 0.02, 0.012, 0.16, 0.224, s * 0.1, TRIM); for (const x of [-0.28, 0.16, 0.6]) for (const s of [-1, 1]) g.shell('tb', 0.022, 0.2, 0.022, x, 0, s * 0.08, STEEL); for (let k = 0; k < 14; k++) g.plate(0.02, 0.012, 0.19, -0.3 + k * 0.073, 0.226, 0, PALE);
    g.shell('lb', 0.52, 0.105, 0.155, -0.18, y - 0.017, 0, WET); for (let k = 0; k < 7; k++) g.box(0.052, 0.105, 0.155, 0.125 + k * 0.076 + k * k * 0.001, y - 0.017, 0, dk(CLAY, 0.94 + H(k, 811) * 0.14), false, k === 6 ? -0.28 : 0);
    for (const s of [-1, 1]) g.box(0.026, 0.3, 0.026, 0.09, 0.2, s * 0.125, 0xf2c23a); g.box(0.04, 0.04, 0.3, 0.09, 0.5, 0, 0xf2c23a);
    const piv = g.w(0.09, 0.5, 0), cut = (q: Parts) => { const h = g.on(q, piv); for (const s of [-1, 1]) h.box(0.012, 0.2, 0.014, 0.09, 0.3, s * 0.098, 0xd8402c); h.box(0.012, 0.012, 0.21, 0.09, 0.29, 0, 0xd8402c); for (const d of [-0.05, 0, 0.05]) h.box(0.004, 0.2, 0.004, 0.09, 0.3, d, WHITE); }; if (K.fan) K.fan((q) => cut(q), piv, [0, 0, 1], 0.32, 1.5, 0); else cut(p);
    // le charcutier et son tablier rayé, la balance ; celui du bout charge le wagon
    { const h = folk(K, g, 0.28, 0.17, PI, WHITE, { hat: 'brim', hatColor: 0xe8d8a8, legs: 0x3a4a6a, L: [-0.05, 0.24, 0.05], R: [0.04, 0.24, 0.06] }); for (let k = 0; k < 3; k++) h.shell('fbt', 0.012, 0.1, 0.037, -0.018 + k * 0.018, 0.045, 0, 0xc8322a); } }
  { const g = folk(K, f, 0.78, 0.06, PI - 0.4, 0xf28a3c, { hat: 'helmet', hatColor: 0xf2c23a, legs: 0x3a4a6a, step: 0.028, L: [-0.034, 0.12, 0.07], R: [0.034, 0.12, 0.07] }); brick(g, 0, 0.125, 0.085, CLAY); }

  // --- Le four-tunnel : on entre pâle à droite, on sort rouge à gauche ; les hublots disent où il fait le plus chaud ---
  { const g = f.sub(0.12, -0.5), L = 0.86; for (const s of [-1, 1]) f.shell('blr', 1.92, 0.014, 0.014, 0, 0.01, -0.5 + s * 0.07, 0x8a8a92); for (let k = 0; k < 13; k++) f.plate(0.035, 0.008, 0.2, -0.9 + k * 0.15, 0.003, -0.5, 0x7a6a5a);
    g.box(L, 0.27, 0.34, 0, 0, 0, WHITE); g.add(new THREE.CylinderGeometry(0.17, 0.17, L, 12, 1, false, 0, PI).rotateZ(PI / 2).scale(1, 0.62, 1), 0, 0.27, 0, WHITE); g.box(L + 0.004, 0.05, 0.345, 0, 0, 0, RED); for (let k = 0; k < 6; k++) { const x = -L / 2 + (k * L) / 5; g.add(new THREE.CylinderGeometry(0.178, 0.178, 0.026, 12, 1, true, 0, PI).rotateZ(PI / 2).scale(1, 0.64, 1), x, 0.268, 0, TRIM); for (const s of [-1, 1]) g.box(0.026, 0.27, 0.014, x, 0, s * 0.172, TRIM); }
    HOT.forEach((c, k) => { const x = L / 2 - (k + 0.5) * (L / 5); g.add(new THREE.CylinderGeometry(0.056, 0.056, 0.02, 10).rotateX(PI / 2), x, 0.17, 0.172, STEEL); g.add(new THREE.CircleGeometry(0.043, 9), x, 0.17, 0.184, c, 'neon'); g.add(new THREE.CircleGeometry(0.043, 9).rotateY(PI), x, 0.17, -0.172, c, 'neon'); });
    for (const s of [-1, 1]) { g.shell(s > 0 ? 'l' : 'r', 0.012, 0.2, 0.2, s * (L / 2 + 0.004), 0.03, 0, 0x2a1a16); g.shell(s > 0 ? 'l' : 'r', 0.014, 0.03, 0.18, s * (L / 2 + 0.004), 0.2, 0, s > 0 ? HOT[0] : HOT[4], 'neon'); }
    for (const [x, t] of [[-0.62, 1], [0.6, 0.0]]) { truckle(g, x, 0.016, 0.24, STEEL); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) g.shell('b', 0.066, 0.04, 0.15, x - 0.076 + k * 0.076 + (r % 2) * 0.004, 0.064 + r * 0.043, 0, dk(cooked(RED, t), 0.92 + H(r * 3 + k, 821) * 0.18)); }
    // la haute cheminée rayée, son conduit ; l'évent de vapeur
    const cx = -0.1, cz = -0.36; g.box(0.16, 0.16, 0.16, cx, 0, cz, STEEL); g.box(0.09, 0.09, 0.22, cx, 0.17, -0.22, PALE); for (let k = 0; k < 8; k++) g.wall(0.068 - (k + 1) * 0.0028, 0.068 - k * 0.0028, 0.19, 10, cx, 0.16 + k * 0.19, cz, k % 2 ? WHITE : RED); g.wall(0.054, 0.048, 0.03, 10, cx, 1.67, cz, SOOT); for (const y of [0.7, 1.2]) g.cyl(0.1, 0.1, 0.012, 9, cx, y, cz, STEEL); K.smoke(...g.w(cx, 1.74, cz), 2); g.cyl(0.03, 0.03, 0.12, 8, -0.33, 0.36, 0, PALE); g.cyl(0.044, 0.044, 0.02, 8, -0.33, 0.48, 0, TRIM); K.smoke(...g.w(-0.33, 0.53, 0), 0); }

  // le teckel, assis sous le boudin, le nez en l'air ; la cabine du chef de cuisson, sur ses quatre pieds
  { const g = f.sub(-0.12, 0.42, 0.5), D = 0x8a4e2a; g.add(new THREE.BoxGeometry(0.13, 0.034, 0.036), 0, 0.045, 0, D, false, 0.12); for (const u of [-0.05, 0.05]) for (const s of [-1, 1]) g.shell('tb', 0.011, 0.034, 0.012, u, 0, s * 0.012, dk(D, 0.75)); g.box(0.034, 0.032, 0.03, 0.078, 0.066, 0, D, false, 0.3); g.box(0.034, 0.016, 0.018, 0.103, 0.083, 0, dk(D, 0.8), false, 0.4); g.box(0.008, 0.008, 0.01, 0.119, 0.092, 0, INK); for (const s of [-1, 1]) g.box(0.016, 0.03, 0.006, 0.07, 0.058, s * 0.018, dk(D, 0.6)); g.tube([-0.064, 0.05, 0], [-0.105, 0.085, 0], 0.005, D, false, 3); }
  { const g = f.sub(0.34, -0.1); for (const x of [-1, 1]) for (const z of [-1, 1]) g.shell('tb', 0.018, 0.14, 0.018, x * 0.11, 0, z * 0.06, STEEL); g.box(0.27, 0.02, 0.17, 0, 0.14, 0, STEEL); g.box(0.25, 0.19, 0.15, 0, 0.16, 0, WHITE); g.plate(0.21, 0.09, 0.008, 0, 0.225, 0.075, LIT, true); g.sub(0, 0, PI / 2).plate(0.11, 0.09, 0.008, 0, 0.225, 0.125, LIT, true); for (const x of [-0.035, 0.035]) g.plate(0.008, 0.09, 0.012, x, 0.225, 0.075, STEEL); g.box(0.29, 0.022, 0.19, 0, 0.35, 0, TRIM); for (const s of [-1, 1]) g.tube([0.15, 0, s * 0.04 - 0.02], [0.13, 0.15, s * 0.04 - 0.02], 0.005, SUN4, false, 3); }
  // la brique de néon, sur le four : pleine de trous, comme les vraies
  { const g = f.sub(0.34, -0.48); for (const x of [-0.1, 0.1]) g.box(0.014, 0.08, 0.014, x, 0.36, 0, STEEL); g.box(0.32, 0.15, 0.03, 0, 0.44, 0, INK); const ln = (w: number, h: number, x: number, y: number) => g.plate(w, h, 0.008, x, y, 0.016, 0xff6a3a, 'neon'); ln(0.28, 0.014, 0, 0.455); ln(0.28, 0.014, 0, 0.56); ln(0.014, 0.119, -0.133, 0.455); ln(0.014, 0.119, 0.133, 0.455); for (const x of [-0.08, 0, 0.08]) ln(0.036, 0.05, x, 0.489); }

  // --- Ce qui sort : les palettes cerclées, le chariot élévateur ---
  const pallet = (g: Lean, x: number, y: number, z: number, c: number, seed: number) => { g.box(0.2, 0.024, 0.16, x, y, z, C.wood); for (let r = 0; r < 4; r++) g.shell(r < 3 ? 'tb' : 'b', 0.19 - (r % 2) * 0.006, 0.036, 0.15 - (r % 2) * 0.006, x, y + 0.024 + r * 0.039, z, dk(c, 0.9 + H(r, seed) * 0.24)); for (const d of [-0.05, 0.05]) g.box(0.012, 0.157, 0.154, x + d, y + 0.024, z, WHITE); };
  pallet(f, -0.86, 0, -0.84, RED, 831); pallet(f, -0.62, 0, -0.84, RED, 832); pallet(f, -0.74, 0.185, -0.84, dk(RED, 1.1), 833);
  { const g = f.sub(-0.02, 0.74, 0.08); g.box(0.2, 0.07, 0.13, -0.05, 0.03, 0, 0xf2b430); g.box(0.05, 0.05, 0.12, -0.13, 0.1, 0, INK); for (const x of [-0.12, 0.02]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.032, 0.032, 0.024, 8).rotateX(PI / 2), x, 0.034, s * 0.062, INK); for (const s of [-1, 1]) { g.box(0.014, 0.28, 0.014, 0.07, 0.03, s * 0.05, STEEL); g.tube([-0.12, 0.13, s * 0.055], [-0.08, 0.27, s * 0.055], 0.006, INK, false, 3); g.box(0.13, 0.008, 0.02, 0.14, 0.05, s * 0.04, STEEL); } g.box(0.13, 0.012, 0.13, -0.02, 0.27, 0, 0xf2b430); folk(K, g, -0.05, 0, PI / 2, 0xf28a3c, { sit: true, y: 0.1, hat: 'helmet', hatColor: WHITE, L: [-0.02, 0.17, 0.05], R: [0.02, 0.17, 0.05] }); pallet(g, 0.19, 0.058, 0, dk(RED, 1.1), 834); }

  // --- Le mur d'échantillons : douze rouges presque pareils, le couple qui hésite, le vendeur qui n'en peut plus ---
  { const g = f.sub(0.68, 0.62, -0.12); g.box(0.44, 0.03, 0.12, 0, 0, 0, STEEL); g.box(0.44, 0.36, 0.03, 0, 0.03, -0.02, WHITE); g.box(0.48, 0.03, 0.09, 0, 0.39, 0.01, TRIM); g.shell('tlrbd', 0.4, 0.02, 0.01, 0, 0.37, 0.03, LIT, true); g.plate(0.4, 0.012, 0.02, 0, 0.375, 0.02, LIT, true); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) g.plate(0.088, 0.088, 0.02, -0.15 + k * 0.1, 0.065 + r * 0.102, 0.004, dk(new THREE.Color(RED).offsetHSL((H(r * 4 + k, 841) - 0.5) * 0.035, 0, 0).getHex(), 0.92 + H(r * 4 + k, 842) * 0.2));
    folk(K, g, -0.07, 0.2, PI + 0.3, 0x5a7ab8, { legs: 0x3a3a48, L: [-0.045, 0.08, 0.01], R: [0.01, 0.17, 0.035], hair: 0x4a2a1a }); folk(K, g, 0.05, 0.21, PI - 0.2, 0xe8c83a, { skirt: 0x7a4a9a, long: true, hair: 0xc8783a, R: [0.035, 0.22, 0.06], L: [-0.045, 0.08, 0.01] }); folk(K, g, 0.2, 0.17, -PI / 2 - 0.4, WHITE, { legs: INK, L: [-0.03, 0.185, 0.02], R: [0.03, 0.185, 0.02], bald: true }); }
  tree(f, 0.88, -0.86, 0.9); for (const [x, z] of [[0.36, 0.86], [-0.32, 0.42], [0.9, 0.36]]) lampPost(f, x, z, 0.4, 0x4a4e56, 0xfff2cc);
}

// ---------- Âge futuriste : la brique à tenons ----------

/** Le pas des tenons, la hauteur d'une assise */
const U = 0.12, B = 0.135;
/** Brique à tenons de `nx` × `nz` pas, posée en (x, y, z), au centre ; `studs` : ses tenons sont visibles */
function toy(f: Lean, x: number, y: number, z: number, nx: number, nz: number, c: number, studs = true, h = B, glow: Glow = false, u = U, seg = 7) {
  f.shell('b', nx * u - 0.006, h - 0.005, nz * u - 0.006, x, y, z, c, glow); if (!studs) return;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) f.cup(u * 0.3, u * 0.3, u * 0.2, seg, x + (i - (nx - 1) / 2) * u, y + h - 0.006, z + (j - (nz - 1) / 2) * u, dk(c, 1.08), glow);
}
/** Arbre de briques : un tronc, trois plaques */
function toyTree(f: Lean, x: number, z: number, c: number, far = false) { const u = 0.06; for (let k = 0; k < 2; k++) toy(f, x, k * 0.07, z, 1, 1, 0x8a5a34, false, 0.07, false, u); [[4, 0.14], [3, 0.2], [2, 0.26]].forEach(([n, y]) => { f.box(n * u, 0.055, n * u, x, y, z, dk(c, 0.9 + n * 0.05)); }); if (!far) toy(f, x, 0.32, z, 1, 1, dk(c, 1.2), true, 0.05, false, u); }
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), TERRA = [0xd0603e, 0xd8743a, 0xc4543a][v], CREAM = 0xf6e6c8, ACC = [0x2f8fd8, 0x3ab07a, 0x8a5ad8][v], SUN = 0xf8c828, NEON = [0x5ae0ff, 0x7affc0, 0xff9ae0][v], HULL = 0xf0f2f6, DARK = 0x323a46, PLATE = 0x7ab84a;
  // la plaque de base, verte, sous l'usine seulement ; ses tenons là où l'on peut encore bâtir
  const bx = -0.3, bz = -0.36; f.box(10 * U, 0.03, 9 * U, bx, 0, bz + 0.06, PLATE); for (let i = 0; i < 10; i++) f.cup(0.036, 0.036, 0.022, 7, bx + (i - 4.5) * U, 0.028, bz + 0.06 + 4 * U, dk(PLATE, 1.1)); for (let j = 0; j < 8; j++) f.cup(0.036, 0.036, 0.022, 7, bx + 4.5 * U, 0.028, bz + 0.06 + (j - 4) * U, dk(PLATE, 1.1)); ground(f, 0.1, 0.56, 0.84, 0.36, 0xd4dae2, 901, 0.003, 24, 4);

  // --- L'usine, bâtie avec ce qu'elle fabrique : quatre assises, la porte et les fenêtres prises dedans ---
  const w = 8, d = 5, x0 = bx - (w * U) / 2, z0 = bz - (d * U) / 2 - 0.04, z1 = z0 + d * U, cols = [TERRA, dk(TERRA, 1.14), dk(TERRA, 0.9), CREAM, ACC, SUN];
  const pick = (k: number) => { const h = H(k, 911 + v); return cols[h < 0.3 ? 0 : h < 0.56 ? 1 : h < 0.76 ? 2 : h < 0.86 ? 3 : h < 0.94 ? 4 : 5]; };
  // (celles de la couleur vive sont translucides : la nuit, elles s'allument)
  const lum = (k: number): [number, Glow] => { const c = pick(k); return [c, c === ACC ? 'neon' : false]; };
  for (let r = 0; r < 4; r++) { const y = 0.03 + r * B; let a = 0, k = 0; const L = r % 2 ? [2, 4, 2] : [4, 4]; for (const n of L) { const x = x0 + (a + n / 2) * U; f.shell('tbdlr', n * U - 0.007, B - 0.007, 0.04, x, y, z1 - 0.02, ...lum(r * 11 + k)); f.shell('tbflr', n * U - 0.007, B - 0.007, 0.04, x, y, z0 + 0.02, ...lum(r * 11 + k + 40)); a += n; k++; } let b = 0; for (const n of r % 2 ? [3, 2] : [2, 3]) { const z = z0 + (b + n / 2) * U; f.shell('tbrdf', 0.04, B - 0.007, n * U - 0.007, x0 + 0.02, y, z, ...lum(r * 11 + k + 70)); f.shell('tbldf', 0.04, B - 0.007, n * U - 0.007, x0 + w * U - 0.02, y, z, ...lum(r * 11 + k + 90)); b += n; k++; } }
  f.box(w * U - 0.02, 4 * B - 0.01, d * U - 0.02, bx, 0.03, z0 + (d * U) / 2, dk(TERRA, 0.5));
  // la porte ronde, deux fenêtres de quatre carreaux, la lumière derrière
  { const g = f.sub(0, z1); g.box(0.26, 0.31, 0.03, bx + 0.02, 0.03, 0, WHITE); g.plate(0.18, 0.18, 0.012, bx + 0.02, 0.03, 0.012, NEON, 'neon'); g.add(new THREE.CircleGeometry(0.09, 8, 0, PI), bx + 0.02, 0.21, 0.0185, NEON, 'neon'); for (const s of [-1, 1]) { const x = bx + 0.02 + s * 0.3; g.box(0.22, 0.23, 0.03, x, 0.19, 0, WHITE); for (const i of [-1, 1]) for (const j of [0, 1]) g.plate(0.08, 0.085, 0.008, x + i * 0.047, 0.21 + j * 0.1, 0.014, LIT, true); } }
  { const g = f.sub(x0 + w * U, z0 + (d * U) / 2, PI / 2); g.box(0.34, 0.2, 0.026, 0, 0.2, 0, WHITE); for (let k = 0; k < 3; k++) g.plate(0.09, 0.16, 0.008, -0.105 + k * 0.105, 0.22, 0.011, LIT, true); }
  // le toit et ses tenons ; il manque une brique de 2 × 4, on voit la lumière par le trou
  const ry = 0.03 + 4 * B; for (const [i, j, n, m, c] of [[0, 0, 4, 2, TERRA], [4, 0, 4, 2, dk(TERRA, 1.12)], [0, 2, 2, 3, dk(TERRA, 0.92)], [6, 2, 2, 3, TERRA], [2, 4, 4, 1, dk(TERRA, 1.1)]]) toy(f, x0 + (i + n / 2) * U, ry, z0 + (j + m / 2) * U, n, m, c, true, 0.075); f.plate(4 * U - 0.02, 0.008, 2 * U - 0.02, x0 + 4 * U, ry, z0 + 3 * U, 0xfff0b8, true);
  // les deux cheminées de briques rondes, rouges et blanches
  for (const [cx, cz, n, r] of [[x0 + U, z0 + U, 6, 0.1], [x0 + 3.1 * U, z0 + U, 4, 0.08]]) { for (let k = 0; k < n; k++) { f.wall(r, r, 0.118, 12, cx, ry + 0.09 + k * 0.128, cz, k % 2 ? CREAM : 0xe0483a); f.wall(r * 0.82, r * 0.82, 0.012, 9, cx, ry + 0.078 + k * 0.128, cz, dk(TERRA, 0.5)); } const top = ry + 0.09 + n * 0.128; f.cyl(r * 1.12, r * 1.12, 0.03, 12, cx, top - 0.01, cz, DARK); K.smoke(...f.w(cx, top + 0.06, cz), 0); }

  // --- La grue de briques jaunes : la pièce qui manque descend, pincée par ses tenons ---
  { const x = 0.56, z = -0.72, n = 8; toy(f, x, 0, z, 3, 3, DARK, true, 0.06, false, 0.1, 6); for (let k = 0; k < n; k++) f.shell('tb', 0.13, 0.142, 0.13, x, 0.06 + k * 0.148, z, k % 2 ? SUN : dk(SUN, 0.88)); for (let k = 0; k < n; k++) { f.plate(0.05, 0.08, 0.002, x, 0.09 + k * 0.148, z + 0.0655, DARK); f.shell('ltbdf', 0.002, 0.08, 0.05, x + 0.0655, 0.09 + k * 0.148, z, DARK); } const y = 0.06 + n * 0.148; f.box(0.2, 0.13, 0.18, x + 0.01, y, z, ACC); f.plate(0.12, 0.07, 0.01, x + 0.01, y + 0.03, z + 0.09, LIT, true); f.shell('lbdt', 0.01, 0.07, 0.12, x + 0.11, y + 0.03, z, LIT, true);
    const j = f.sub(x, z, 0.32), tx = -0.9; for (let k = 0; k < 7; k++) toy(j, -0.16 - k * 0.12, y + 0.13, 0, 1, 1, k % 2 ? SUN : dk(SUN, 0.88), true, 0.08, false, 0.12, 6); toy(j, 0.14, y + 0.13, 0, 3, 1, SUN, false, 0.08, false, 0.12); j.box(0.12, 0.13, 0.12, 0.26, y + 0.01, 0, DARK);
    const hx = -0.76, piv = j.w(hx, y + 0.13, 0), q = j.on(K.sway(piv, [Math.cos(0.32), 0, -Math.sin(0.32)], 0.07, 0.5), piv), hy = 0.93; void tx; for (const s of [-1, 1]) q.tube([hx + s * 0.02, y + 0.13, 0], [hx + s * 0.05, hy + 0.2, 0], 0.005, DARK, false, 3); q.box(0.3, 0.035, 0.1, hx, hy + 0.17, 0, HULL); for (const s of [-1, 1]) q.box(0.03, 0.09, 0.1, hx + s * 0.255 * 0.6, hy + 0.09, 0, PALE); q.box(0.14, 0.014, 0.102, hx, hy + 0.18, 0, NEON, 'neon'); toy(q.sub(hx, 0, -0.32), 0, hy, 0, 4, 2, 0xe0483a, true, 0.1, false, U, 6); }

  // --- Comment on les fait : l'argile dans son bocal, la presse, le four de lumière, les briques qui sortent ---
  { const g = f.sub(0.62, 0.06); g.box(0.62, 0.07, 0.24, 0, 0, 0, HULL); g.box(0.625, 0.014, 0.245, 0, 0.045, 0, NEON, 'neon'); g.wall(0.085, 0.085, 0.24, 10, -0.2, 0.07, 0, CLAY); g.wall(0.09, 0.09, 0.02, 10, -0.2, 0.17, 0, HULL); g.cyl(0.1, 0.1, 0.03, 10, -0.2, 0.31, 0, HULL); g.box(0.2, 0.2, 0.22, 0.02, 0.07, 0, ACC); g.plate(0.14, 0.09, 0.008, 0.02, 0.12, 0.11, 0xff9a3a, 'neon'); g.shell('ltbdf', 0.01, 0.09, 0.14, 0.118, 0.08, 0, 0xffc060, 'neon'); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.cup(0.036, 0.036, 0.024, 7, -0.03 + i * 0.1, 0.268, -0.05 + j * 0.1, dk(ACC, 1.1)); toy(g, 0.215, 0.07, 0, 1, 2, dk(0xff9a5a, 1), true, 0.06, false, 0.08, 6); }
  { const g = f.sub(0.84, 0.33); g.box(0.16, 0.05, 0.36, 0, 0, 0, HULL); toy(g, 0, 0.05, -0.08, 2, 1, TERRA, true, 0.06, false, 0.07, 6); toy(g, 0, 0.05, 0.05, 2, 1, dk(TERRA, 1.1), true, 0.06, false, 0.07, 6); const q = at(g, 0.0, 0, 0.3, PI); q.cup(0.045, 0.055, 0.1, 8, 0, 0, 0, HULL); q.ball(0.05, 0, 0.14, 0, HULL); q.plate(0.06, 0.02, 0.008, 0, 0.138, 0.042, NEON, 'neon'); for (const s of [-1, 1]) q.tube([s * 0.05, 0.08, 0], [s * 0.05, 0.1, 0.07], 0.009, PALE, false, 4); toy(q, 0, 0.09, 0.09, 2, 1, SUN, true, 0.05, false, 0.06, 6); }

  // --- La notice, plus grande qu'eux et sans un mot ; le chef la tient à l'envers ---
  { const g = f.sub(-0.02, 0.6, -0.1); g.add(new THREE.PlaneGeometry(0.4, 0.27).rotateX(-0.22), 0, 0.17, 0, 0xfffcf2); g.add(new THREE.PlaneGeometry(0.4, 0.27).rotateY(PI).rotateX(-0.22), 0, 0.17, -0.004, 0xe8e4d8); const P = (x: number, y: number, a: number, b: number, c: number, rz = 0) => g.add(new THREE.PlaneGeometry(a, b).rotateZ(rz).translate(x, y, 0.004).rotateX(-0.22), 0, 0.17, 0, c); P(0, 0, 0.004, 0.25, 0xb8b4a8); P(-0.1, -0.02, 0.11, 0.07, TERRA); P(-0.13, 0.035, 0.024, 0.045, 0xe0483a); P(-0.1, -0.035, 0.024, 0.04, WHITE); P(-0.1, 0.09, 0.07, 0.025, ACC); P(-0.06, 0.055, 0.008, 0.035, INK); P(0.1, 0.05, 0.08, 0.04, SUN); P(0.075, 0.078, 0.02, 0.014, SUN); P(0.125, 0.078, 0.02, 0.014, SUN); P(0.06, -0.06, 0.05, 0.03, 0xe0483a); P(0.105, -0.06, 0.03, 0.008, INK); P(0.105, -0.06, 0.008, 0.03, INK); P(0.15, -0.06, 0.05, 0.03, ACC);
    folk(K, g, -0.16, -0.06, 0.3, WHITE, { hat: 'helmet', hatColor: SUN, legs: ACC, R: [0.07, 0.2, 0.06], L: [-0.04, 0.185, 0.015] }); folk(K, g, 0.19, -0.05, -0.4, ACC, { hat: 'helmet', hatColor: WHITE, legs: 0x3a4a6a, L: [-0.06, 0.2, 0.06] }); }
  // --- Aïe : pieds nus, il a marché sur une brique ; il saute, le pied dans les mains ---
  { const x = -0.56, z = 0.62, g = f.sub(x, z, 0.5); toy(f, x - 0.13, 0, z + 0.03, 2, 1, 0xe0483a, true, 0.05, false, 0.06, 7); for (let k = 0; k < 6; k++) { const a = k * 1.047; f.add(new THREE.BoxGeometry(0.012, 0.045, 0.006).translate(0, 0.075, 0).rotateZ(a), x - 0.13, 0.085, z + 0.075, SUN, 'neon'); }
    const y = 0.06, S = 0xf0c8a0; g.shell('tb', 0.02, 0.08, 0.022, -0.012, y, 0, 0x3a5a9a); g.box(0.022, 0.014, 0.04, -0.012, y - 0.012, 0.008, S); g.tube([0.014, y + 0.085, 0.0], [0.03, y + 0.09, 0.06], 0.012, 0x3a5a9a, false, 4); g.tube([0.03, y + 0.09, 0.06], [0.0, y + 0.06, 0.066], 0.011, 0x3a5a9a, false, 4); g.box(0.022, 0.034, 0.016, -0.012, y + 0.05, 0.07, 0xff8a7a); g.box(0.055, 0.07, 0.035, 0, y + 0.08, 0, 0xf28a2a); for (const s of [-1, 1]) g.tube([s * 0.034, y + 0.14, 0], [-0.012 + s * 0.016, y + 0.07, 0.07], 0.0112, 0xf28a2a, false, 4); g.box(0.034, 0.036, 0.034, 0, y + 0.152, 0, S); g.plate(0.014, 0.014, 0.004, 0, y + 0.158, 0.0175, 0x6a2a24); g.box(0.038, 0.014, 0.038, 0, y + 0.186, 0, 0x5a3a22); f.box(0.04, 0.02, 0.09, x + 0.12, 0, z + 0.12, ACC); f.box(0.04, 0.02, 0.09, x + 0.2, 0, z + 0.06, ACC); }
  // des briques par terre, le chien de garde en briques et le vrai chien qui n'y comprend rien, un enfant sur sa tour
  for (const [x, z, n, m, c] of [[-0.86, 0.5, 2, 2, SUN], [-0.8, 0.84, 3, 1, ACC], [-0.28, 0.88, 2, 1, TERRA], [0.4, 0.9, 2, 2, 0x3ab07a]]) toy(f, x, 0, z, n, m, c, true, 0.055, false, 0.06, 6);
  { const g = f.sub(0.58, 0.7, PI / 2 + 0.3), u = 0.055, W = 0xf6f2ea; for (const i of [-1, 1]) for (const s of [-1, 1]) g.shell('tb', 0.03, 0.08, 0.03, i * 0.055, 0, s * 0.03, W); toy(g, 0, 0.08, 0, 3, 2, W, false, 0.07, false, u); toy(g, 0.08, 0.15, 0, 2, 2, W, true, 0.07, false, u, 6); g.box(0.04, 0.035, 0.05, 0.155, 0.155, 0, INK); for (const s of [-1, 1]) { g.box(0.03, 0.06, 0.018, 0.07, 0.13, s * 0.062, 0x5a3a22); g.box(0.006, 0.02, 0.016, 0.136, 0.192, s * 0.024, INK); } g.box(0.02, 0.07, 0.02, -0.085, 0.13, 0, W, false, 0.4); dog(f, 0.66, 0.93, 2.4, 0xb8803a); }
  { const x = -0.86, z = 0.14; for (let k = 0; k < 4; k++) toy(f, x, k * 0.06, z, 2, 2, [ACC, SUN, 0xe0483a, 0x3ab07a][k], false, 0.06, false, 0.07); folk(K, at(f, x, 0.24, z, 0.5, 0.75), 0, 0, 0, SUN, { sit: true, legs: 0x3a5a9a, R: [0.05, 0.17, 0.05] }); }
  toyTree(f, 0.86, -0.3, 0x4a9a3a); toyTree(f, 0.86, -0.62, 0x6ab84a);
  // les fleurs de briques, et les trois bacs où l'on trie par couleur : la petite les a tous mélangés
  for (const [x, z, c] of [[-0.98 + 0.1, -0.02, SUN], [0.42, -0.28, 0xff7ac0], [0.42, -0.42, SUN], [-0.4, 0.94, 0xff7ac0]]) { f.box(0.012, 0.09, 0.012, x, 0, z, 0x4a9a3a); f.box(0.075, 0.022, 0.03, x, 0.09, z, c); f.box(0.03, 0.022, 0.075, x, 0.09, z, c); f.cup(0.013, 0.013, 0.014, 6, x, 0.112, z, WHITE); }
  { const g = f.sub(0.12, 0.88, -0.1); [0xe0483a, ACC, SUN].forEach((c, k) => { const x = -0.13 + k * 0.13; g.box(0.115, 0.07, 0.1, x, 0, 0, HULL); g.plate(0.08, 0.035, 0.006, x, 0.015, 0.05, c); for (let i = 0; i < 4; i++) g.add(new THREE.BoxGeometry(0.036, 0.026, 0.026), x - 0.025 + (i % 2) * 0.045, 0.078, -0.022 + Math.floor(i / 2) * 0.044, [0xe0483a, ACC, SUN, 0x3ab07a][(i + k * 2 + 1) % 4], false, 0, 0, i + k); }); folk(K, at(g, 0.02, 0, -0.11, 0.2, 0.72), 0, 0, 0, 0xff7ac0, { skirt: 0xff7ac0, long: true, hair: 0x5a3a22, L: [-0.03, 0.14, 0.08], R: [0.05, 0.24, 0.03] }); }
}

// ---------- De loin ----------

function far(q: Parts, age: number, v: number) {
  const f = new Lean(q);
  if (age === 3) {
    const RED = [0xb4583e, 0xa85c48, 0xbc6a42][v], PAINT = [0x3a6a5a, 0x3a5a86, 0x8a4a3a][v]; ground(f, -0.05, 0.12, 0.9, 0.7, 0xb89a74, 701, 0.003, 12, 3.4); ground(f, 0.12, -0.56, 0.74, 0.36, 0xa88a68, 702, 0.008, 9, 3);
    kiln(f, 0.2, -0.42, 0.38, 1.42, RED, 9, 711, [-0.75, 0.05, 0.85], true); kiln(f, -0.55, -0.64, 0.235, 0.92, dk(RED, 0.92), 7, 721, [0.1], true);
    f.wall(0.19, 0.2, 0.08, 9, -0.52, 0, 0.14, 0x8a7a68); disc(f, -0.52, 0.075, 0.14, 0.19, 9, WET); f.add(new THREE.IcosahedronGeometry(0.13, 0).scale(1.1, 0.8, 1), -0.86, 0, -0.22, WET); f.box(0.34, 0.12, 0.15, -0.02, 0, 0.36, C.wood);
    for (let j = 0; j < 4; j++) for (let i = 0; i < (j > 1 ? 2 : 3); i++) f.box(0.36, 0.034, 0.066, -0.6 + i * 0.4 - (i === 2 ? 0.06 : 0), 0.002, 0.585 + j * 0.088, dk(CLAY, 0.94 + ((i + j) % 2) * 0.12));
    { const g = f.sub(0.78, 0.24, PI / 2); g.box(0.58, 0.33, 0.22, 0, 0, 0, CLAY); for (const y of [0.09, 0.17, 0.25]) g.box(0.6, 0.02, 0.25, 0, y, 0, C.darkwood); g.gable(0.68, 0.14, 0.38, 0, 0.34, 0, dk(RED, 1.05)); }
    f.box(0.24, 0.22, 0.16, 0.84, 0, -0.6, dk(RED, 1.12)); f.box(0.22, 0.15, 0.14, 0.8, 0, -0.82, RED); f.box(0.24, 0.13, 0.15, 0.79, 0.05, 0.86, dk(RED, 1.1)); f.box(0.42, 0.012, 0.16, 0.76, 0, 0.86, 0x6a4e36); for (const [x, z, c] of [[0.12, 0.13, 0xe8dcc0], [-0.86, 0.02, PAINT], [-0.03, 0.24, 0xd8c8a8], [0.5, 0.62, 0xe8dcc0], [0.68, -0.32, 0x8a6a4a], [0.93, -0.38, PAINT], [0.57, 0.86, 0x6a5a4a]]) blob(f, x, z, 0, c); f.box(0.03, 0.05, 0.08, 0.36, 0.036, 0.665, [0xe08a3a, 0x4a4650, 0xf0e8dc][v]);
    f.ball(0.1, -0.9, 0.2, -0.88, 0x7a9a50);
  } else if (age === 4) {
    const TRIM = [0x3f9a94, 0xd8a030, 0x5a7ab8][v], RED = [0xb84a34, 0xa8503c, 0xc05a34][v]; ground(f, 0.1, 0.18, 0.86, 0.42, 0xb4b0a8, 801, 0.003, 10, 5); ground(f, 0.04, -0.6, 0.9, 0.32, 0xc4bcae, 802, 0.008, 10, 5);
    { const g = f.sub(-0.64, 0.2); g.box(0.28, 0.2, 0.22, 0, 0, 0, dk(TRIM, 0.75)); g.add(new THREE.CylinderGeometry(0.17, 0.17, 0.4, 9).rotateZ(PI / 2), -0.01, 0.33, 0, TRIM); g.wall(0.285, 0.1, 0.35, 10, -0.03, 0.45, 0, TRIM); g.wall(0.293, 0.285, 0.025, 10, -0.03, 0.79, 0, PALE); g.ball(0.24, -0.03, 0.78, 0, CLAY, false, 1, 0.45, 1); }
    f.box(1.0, 0.05, 0.2, 0.16, 0.18, 0.2, STEEL); f.box(0.52, 0.105, 0.155, -0.18, 0.238, 0.2, WET); for (let k = 0; k < 6; k++) f.box(0.052, 0.105, 0.155, 0.125 + k * 0.08, 0.238, 0.2, CLAY); f.box(0.04, 0.3, 0.28, 0.09, 0.22, 0.2, 0xf2c23a); f.box(0.22, 0.16, 0.18, -0.5, 0, 0.74, 0xf2b430); { const g = f.sub(-0.5, 0.74, PI / 2 + 0.35); g.tube([0.05, 0.13, -0.045], [0.16, 0.6, -0.045], 0.022, 0xf2b430, false, 3); g.tube([0.16, 0.6, -0.045], [0.4, 0.98, -0.045], 0.02, 0xf2b430, false, 3); g.box(0.1, 0.09, 0.1, 0.43, 0.9, -0.045, 0xb88820); }
    { const g = f.sub(0.12, -0.5); g.box(0.86, 0.27, 0.34, 0, 0, 0, WHITE); g.add(new THREE.CylinderGeometry(0.172, 0.172, 0.86, 8, 1, false, 0, PI).rotateZ(PI / 2).scale(1, 0.62, 1), 0, 0.27, 0, TRIM); g.box(0.865, 0.05, 0.345, 0, 0, 0, RED); HOT.forEach((c, k) => { g.plate(0.08, 0.08, 0.01, 0.344 - k * 0.172, 0.13, 0.173, c, 'neon'); }); for (const [x, t] of [[-0.62, 1], [0.6, 0]]) g.box(0.24, 0.24, 0.15, x, 0.01, 0, cooked(RED, t)); for (let k = 0; k < 6; k++) g.wall(0.066 - (k + 1) * 0.0035, 0.066 - k * 0.0035, 0.28, 6, -0.1, k * 0.28, -0.36, k % 2 ? WHITE : RED); }
    f.box(1.9, 0.014, 0.18, 0, 0, -0.5, 0x7a6a5a); f.box(0.44, 0.18, 0.16, -0.74, 0, -0.84, RED); f.box(0.2, 0.18, 0.16, -0.74, 0.18, -0.84, dk(RED, 1.1)); f.box(0.2, 0.24, 0.13, -0.06, 0, 0.74, 0xf2b430); f.box(0.19, 0.18, 0.15, 0.17, 0.05, 0.73, dk(RED, 1.1)); { const g = f.sub(0.68, 0.62, -0.12); g.box(0.44, 0.39, 0.04, 0, 0, -0.02, WHITE); g.plate(0.4, 0.3, 0.012, 0, 0.06, 0, RED); g.box(0.48, 0.03, 0.09, 0, 0.39, 0.01, TRIM); g.plate(0.4, 0.02, 0.01, 0, 0.365, 0.01, LIT, true); blob(g, -0.07, 0.2, 0, 0x5a7ab8); blob(g, 0.05, 0.21, 0, 0xe8c83a); blob(g, 0.2, 0.17, 0, WHITE); }
    blob(f, 0.28, 0.37, 0, WHITE); blob(f, 0.78, 0.06, 0, 0xf28a3c); f.box(0.25, 0.2, 0.15, 0.34, 0.15, -0.1, WHITE); f.plate(0.21, 0.09, 0.01, 0.34, 0.225, -0.025, LIT, true); f.box(0.29, 0.025, 0.19, 0.34, 0.35, -0.1, TRIM); f.box(0.32, 0.15, 0.03, 0.34, 0.44, -0.48, INK); f.plate(0.26, 0.09, 0.01, 0.34, 0.47, -0.465, 0xff6a3a, 'neon'); f.add(new THREE.IcosahedronGeometry(0.12, 0), -0.86, 0.02, 0.82, CLAY); f.ball(0.11, 0.88, 0.22, -0.86, 0x6a9a4a);
  } else {
    const TERRA = [0xd0603e, 0xd8743a, 0xc4543a][v], CREAM = 0xf6e6c8, ACC = [0x2f8fd8, 0x3ab07a, 0x8a5ad8][v], SUN = 0xf8c828, NEON = [0x5ae0ff, 0x7affc0, 0xff9ae0][v], HULL = 0xf0f2f6, bx = -0.3, z0 = -0.7, x0 = -0.78, ry = 0.57; f.box(1.2, 0.03, 1.08, bx, 0, -0.3, 0x7ab84a); ground(f, 0.1, 0.56, 0.84, 0.36, 0xd4dae2, 901, 0.004, 10, 4);
    for (let r = 0; r < 4; r++) f.shell('tb', 0.96, B, 0.6, bx, 0.03 + r * B, z0 + 0.3, [TERRA, dk(TERRA, 1.14), dk(TERRA, 0.9), dk(TERRA, 1.06)][r]); f.shell('b', 0.96, 0.075, 0.6, bx, ry, z0 + 0.3, dk(TERRA, 1.05)); for (let i = 0; i < 8; i++) for (const j of [0, 1, 4]) f.shell('b', 0.062, 0.024, 0.062, x0 + (i + 0.5) * U, ry + 0.074, z0 + (j + 0.5) * U, dk(TERRA, 1.15)); f.box(0.46, 0.012, 0.22, bx, ry + 0.07, z0 + 0.36, 0xfff0b8, true);
    f.plate(0.18, 0.26, 0.02, bx + 0.02, 0.03, -0.1, NEON, 'neon'); for (const s of [-1, 1]) f.plate(0.18, 0.19, 0.02, bx + 0.02 + s * 0.3, 0.21, -0.1, LIT, true); f.shell('ltbdf', 0.02, 0.16, 0.3, 0.18, 0.22, -0.4, LIT, true);
    for (const [cx, n, r] of [[x0 + U, 6, 0.1], [x0 + 3.1 * U, 4, 0.08]]) for (let k = 0; k < n; k++) f.wall(r, r, 0.128, 7, cx, ry + 0.078 + k * 0.128, z0 + U, k % 2 ? CREAM : 0xe0483a);
    f.shell('b', 0.13, 1.18, 0.13, 0.56, 0.06, -0.72, SUN); f.box(0.2, 0.13, 0.18, 0.57, 1.24, -0.72, ACC); { const j = f.sub(0.56, -0.72, 0.32); j.box(1.2, 0.08, 0.12, -0.34, 1.37, 0, SUN); j.box(0.12, 0.13, 0.12, 0.26, 1.25, 0, 0x323a46); } f.box(0.3, 0.05, 0.3, 0.56, 0, -0.72, 0x323a46);
    f.box(0.62, 0.08, 0.24, 0.62, 0, 0.06, HULL); f.box(0.625, 0.02, 0.245, 0.62, 0.045, 0.06, NEON, 'neon'); f.wall(0.09, 0.09, 0.26, 7, 0.42, 0.07, 0.06, CLAY); f.box(0.2, 0.21, 0.22, 0.64, 0.07, 0.06, ACC); f.box(0.16, 0.1, 0.36, 0.84, 0, 0.33, TERRA); f.box(0.4, 0.26, 0.03, -0.02, 0.04, 0.6, 0xfffcf2);
    for (const [x, z, c] of [[-0.18, 0.53, WHITE], [0.17, 0.56, ACC], [-0.56, 0.62, 0xf28a2a]]) blob(f, x, z, x === -0.56 ? 0.05 : 0, c); f.box(0.12, 0.05, 0.06, -0.69, 0, 0.65, 0xe0483a); for (const [x, z, c] of [[-0.86, 0.5, SUN], [-0.8, 0.84, ACC], [0.4, 0.9, 0x3ab07a]]) f.box(0.13, 0.06, 0.1, x, 0, z, c); f.box(0.1, 0.2, 0.18, 0.58, 0.03, 0.7, 0xf6f2ea); f.box(0.14, 0.24, 0.14, -0.86, 0, 0.14, SUN); toyTree(f, 0.86, -0.3, 0x4a9a3a, true); toyTree(f, 0.86, -0.62, 0x6ab84a, true); f.box(0.38, 0.09, 0.1, 0.12, 0, 0.88, HULL); blob(f, 0.13, 0.77, 0, 0xff7ac0);
  }
}

export function brickworksModel(p: Parts, age: number, K: ModelKit, v: number) {
  const w = ((v % 3) + 3) % 3, a = Math.max(3, Math.min(5, age)); [age3, age4, age5][a - 3](p, K, w); if (K.far) far(K.far(), a, w);
}
