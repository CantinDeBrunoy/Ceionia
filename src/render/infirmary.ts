import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, IRON, ROPE, H, dk, horse, barrel, dog, blob } from './maquette';
import { folk, type FolkO } from './barber';
import { mark, tree, lampPost } from './police';
import { flames, limb, up } from './fire';
import { cross, dirt, lying, still, tuft } from './health';
import { tilted } from './stable';
import { facet, loft, jeep, mast, soldier, trooper, OLIVE, OLIVED, KHAKI, CREAM, WHITE, LIT, GOLD, STEEL, DARK, SUIT, TOWN5 } from './garrison';
import { TEAM_A, TEAM_FLAG, team } from './teamPaint';

/**
 * L'infirmerie de campagne de la tête de pont (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 8c, 24 déc. 2026),
 * âges 2 à 5, de -1 à 1, façade vers +z. On y soigne tout, sauf des blessures de guerre.
 * - Moyen Âge, le heaume coincé : un chevalier n'arrive plus à ôter son casque. Deux écuyers le tiennent par les pieds, quatre
 *   autres et un cheval tirent sur la corde, et lui flotte au milieu. Derrière, le grand pavillon rayé et ses lits ; sur le
 *   banc, les suivants attendent leur tour (un nid sur le casque, une main dans la cruche).
 * - Âge industriel, la cuisine du régiment : le cuisinier est plus craint que l'ennemi. Son ragoût vert bout dans une marmite
 *   géante, les malades au teint vert remplissent les lits, et la file s'allonge devant la petite cabane au cœur.
 * - Époque moderne, la tente trop gonflée : le préposé dort sur la pompe, la tente gonflable s'est envolée avec les infirmiers
 *   pendus à ses cordes. Les malades sont restés dans leurs lits, en plein soleil.
 * - Âge futuriste, la machine à laver : le module médical avale les soldats crottés et rend des soldats neufs, qu'on met à
 *   sécher sur un fil. L'un a rétréci, l'autre a déteint.
 */
const RED = 0xd23c34, SISTER = 0x5a7a9a;

/** Croix rouge à plat sur un pan de toit penché de `rx`, centrée en (x, y, z) */
function roofCross(f: Lean, x: number, y: number, z: number, s: number, rx: number, c = RED) {
  for (const [w, d] of [[s, s * 0.32], [s * 0.32, s]]) f.add(new THREE.BoxGeometry(w, 0.006, d), x, y, z, c, false, 0, rx);
}
/** Croix rouge posée à plat sur un pan de toile quelconque : `q`, ses coins (bas gauche, bas droit, haut droit, haut gauche) */
function panCross(f: Lean, q: V3[], s: number, c = RED) {
  const P = q.map((a) => new THREE.Vector3(...a)), m = P[0].clone().add(P[1]).add(P[2]).add(P[3]).multiplyScalar(0.25), u = P[1].clone().sub(P[0]).normalize(), n = u.clone().cross(P[3].clone().sub(P[0])).normalize(), w = n.clone().cross(u); m.addScaledVector(n, 0.006);
  for (const [a, b] of [[s / 2, s * 0.16], [s * 0.16, s / 2]]) facet(f, [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => m.clone().addScaledVector(u, x).addScaledVector(w, y).toArray() as V3), c);
}
/** Lit de camp : le cadre, le drap ; `cover` : la couverture de celui qui y est couché (la tête vers -x local) */
function cot(f: Lean, x: number, z: number, ry: number, y: number, cover: number | null, frame = C.darkwood, o: { hair?: number; bandage?: boolean } = {}) {
  const g = f.sub(x, z, ry); g.shell('b', 0.22, 0.016, 0.09, 0, y + 0.032, 0, WHITE); for (const s of [-1, 1]) g.shell('b', 0.008, s < 0 ? 0.085 : 0.06, 0.092, s * 0.108, y, 0, frame);
  if (cover !== null) lying(g, 0, y + 0.048, 0, 0, cover, o); return g;
}
/** Pot, cruche ou seau (évasé de `r0` en bas à `r1` en haut) */
const pot = (f: Lean, x: number, y: number, z: number, r0: number, r1: number, h: number, c: number, fill?: number) => { f.wall(r1, r0, h, 8, x, y, z, c); f.cyl(r1 * 0.92, r1 * 0.92, 0.004, 8, x, y + h - 0.012, z, fill ?? dk(c, 0.5)); };

// ---------- Moyen Âge : le heaume coincé ----------

/** Pavillon rond à `n` pans : murs de toile, toit pointu un peu creusé, lambrequin ; les pans de `open` sont relevés, le fond est éclairé */
function pavilion(f: Lean, x: number, z: number, r: number, h: number, top: number, n: number, a: number, b: number, open: number[], far = false) {
  const g = f.sub(x, z), at = (k: number, q: number, y: number): V3 => { const t = (k / n) * PI * 2; return [Math.sin(t) * q, y, Math.cos(t) * q]; }, ym = h + (top - h) * 0.36, E = r * 1.09;
  for (let k = 0; k < n; k++) {
    const c = k % 2 ? a : b, shut = !open.includes(k);
    if (shut) facet(g, [at(k, r, 0), at(k + 1, r, 0), at(k + 1, r, h), at(k, r, h)], c === TEAM_A ? team(TEAM_A, 0.92) : dk(c, 0.95));
    if (shut && !far && open.length) facet(g, [at(k + 1, r * 0.985, 0), at(k, r * 0.985, 0), at(k, r * 0.985, h), at(k + 1, r * 0.985, h)], 0xffdf9c, true);
    facet(g, [at(k, E, h), at(k + 1, E, h), at(k + 1, r * 0.5, ym), at(k, r * 0.5, ym)], c); facet(g, [at(k, r * 0.5, ym), at(k + 1, r * 0.5, ym), at(k + 1, 0.012, top), at(k, 0.012, top)], c);
    if (far) continue;
    facet(g, [at(k, E, h), at(k + 0.5, E * 0.99, h - 0.06), at(k + 1, E, h)], c === a ? b : a); facet(g, [at(k + 1, E, h), at(k + 0.5, E * 0.99, h - 0.06), at(k, E, h)], c === a ? b : a);
    if (!shut) { const m = at(k + 0.5, r * Math.cos(PI / n), h - 0.028); g.add(new THREE.CylinderGeometry(0.02, 0.02, 2 * r * Math.sin(PI / n), 6, 1, true).rotateZ(PI / 2), m[0], m[1], m[2], dk(b, 0.9), false, 0, 0, ((k + 0.5) / n) * PI * 2); }
    if (!shut || open.includes((k + n - 1) % n)) g.tube(at(k, r, 0), at(k, r, h), 0.009, C.wood, false, 4);
    if (k % 2) { const q = at(k, r * 1.31, 0), e = at(k, E, h); g.tube(e, q, 0.0028, ROPE, false, 3); g.box(0.012, 0.03, 0.012, q[0], 0, q[2], C.darkwood); }
  }
  return g;
}
/** Grand heaume tourné vers +z local, posé à la hauteur `y` : le seau de fer, la fente, la croix dorée */
function helmet(g: Lean, y: number, k = 1, c = STEEL) {
  g.cup(0.024 * k, 0.027 * k, 0.05 * k, 8, 0, y, 0, c); g.box(0.04 * k, 0.007 * k, 0.012 * k, 0, y + 0.03 * k, 0.019 * k, DARK); g.box(0.007 * k, 0.046 * k, 0.012 * k, 0, y + 0.002, 0.021 * k, GOLD);
}
/** Celui qui tire sur la corde, arc-bouté : tourné vers -x si `s` vaut 1, vers +x sinon */
export function hauler(K: ModelKit, f: Lean, x: number, z: number, s: 1 | -1, body: number, phase: number, o: FolkO = {}) {
  const draw = (q: Parts) => tilted(new Lean(q, f.x0, f.z0, f.ry, f.k, f.base), x, 0, z, 0, -s * 0.42, (g) => folk(still(K), g, 0, 0, (-s * PI) / 2, body, { L: [-0.012, 0.12, 0.068], R: [0.012, 0.135, 0.06], step: 0.03, legs: 0x5a4a3a, ...o }));
  if (K.fan) K.fan(draw, f.w(x, 0, z), [Math.sin(f.ry), 0, Math.cos(f.ry)], 0.07, 0.55, phase); else draw(f.p);
}
/** Religieuse infirmière : robe, tablier blanc, cornette */
function sister(K: ModelKit, f: Lean, x: number, z: number, ry: number, robe: number, o: FolkO = {}) {
  const g = folk(K, f, x, z, ry, robe, { skirt: robe, apron: WHITE, hair: WHITE, ...o }), y = (o.y ?? 0) + 0.17;
  g.shell('b', 0.04, 0.045, 0.014, 0, y - 0.03, -0.018, WHITE); for (const s of [-1, 1]) g.add(new THREE.BoxGeometry(0.045, 0.005, 0.034), s * 0.026, y + 0.022, 0, WHITE, false, s * 0.45); return g;
}
const SURCOAT = [0xc8463c, 0x5a8a5a, 0xd8983c], SMALL = [0xc8564a, 0x6a9a6a, 0xdca64a];
function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), COAT = SURCOAT[v], SEC = SMALL[v];
  for (const [x, z, r] of [[-0.55, 0.46, 0.2], [-0.1, 0.42, 0.22], [0.35, 0.45, 0.22], [0.72, 0.42, 0.18], [0.3, -0.2, 0.2], [0.72, -0.1, 0.17], [-0.35, 0.18, 0.18]]) dirt(f, x, z, r); for (let k = 0; k < 12; k++) tuft(f, -0.95 + H(k, 21) * 1.9, (k % 2 ? 0.62 : -0.95) + H(k, 22) * 0.34, k);
  // le grand pavillon à nos couleurs : ses lits, la sœur qui veille, la lampe ; l'oriflamme au sommet
  { const g = pavilion(f, -0.38, -0.4, 0.46, 0.3, 0.98, 12, TEAM_A, CREAM, [0, 1, 2, 11], false); g.cyl(0.012, 0.012, 1.02, 5, 0, 0, 0, C.wood); g.ball(0.024, 0, 1.04, 0, GOLD); g.box(0.2, 0.1, 0.005, 0.11, 1.0, 0, TEAM_FLAG);
    cot(g, -0.2, 0.06, PI / 2 + 0.25, 0, 0xb8483c); cot(g, 0.2, -0.06, PI / 2 - 0.2, 0, 0x6a8a5a, C.darkwood, { bandage: true }); cot(g, -0.02, -0.18, PI / 2, 0, KHAKI); g.box(0.034, 0.05, 0.034, 0.02, 0.2, 0.02, 0xffc870, true); g.cone(0.028, 0.02, 4, 0.02, 0.25, 0.02, IRON);
    sister(K, g, 0.03, 0.2, 0.7, SISTER, { L: [-0.03, 0.12, 0.05], R: [0.04, 0.13, 0.05] }).cyl(0.02, 0.014, 0.02, 7, 0.0, 0.118, 0.062, 0xe8dcc0);
    for (const k of [0, 2, 10]) { const at = (u: number, q: number, y: number): V3 => { const t = (u / 12) * PI * 2; return [Math.sin(t) * q, y, Math.cos(t) * q]; }; panCross(g, [at(k, 0.5, 0.3), at(k + 1, 0.5, 0.3), at(k + 1, 0.23, 0.545), at(k, 0.23, 0.545)], 0.13); } }
  // la petite tente du chirurgien et son étal : la pince géante, la scie, les pots
  { const g = pavilion(f, 0.62, -0.6, 0.27, 0.24, 0.68, 8, SEC, CREAM, [0]); g.ball(0.018, 0, 0.7, 0, GOLD); g.box(0.12, 0.012, 0.05, 0, 0.12, 0.14, C.wood); for (const s of [-1, 1]) g.box(0.01, 0.12, 0.01, s * 0.05, 0, 0.14, C.darkwood); pot(g, -0.03, 0.132, 0.14, 0.012, 0.016, 0.03, 0x6a8ab0); pot(g, 0.02, 0.132, 0.14, 0.012, 0.014, 0.024, 0xc88a5a); }

  // le chevalier que l'on tire des deux côtés : couché dans les airs, la corde au heaume
  const z0 = 0.4, X0 = -0.36, KY = 0.17;
  { const g = f.sub(X0, z0, 0, 1.5), y = KY / 1.5; for (const s of [-1, 1]) { g.box(0.13, 0.026, 0.028, -0.105, y, s * 0.019, STEEL); g.box(0.022, 0.044, 0.026, -0.18, y + 0.004, s * 0.019, dk(STEEL, 0.8)); g.box(0.02, 0.032, 0.034, -0.1, y - 0.002, s * 0.019, dk(STEEL, 0.85)); }
    g.box(0.1, 0.05, 0.075, 0.0, y - 0.006, 0, TEAM_A); g.box(0.04, 0.046, 0.082, -0.055, y - 0.006, 0, team(TEAM_A, 0.85)); g.box(0.014, 0.053, 0.079, -0.03, y - 0.007, 0, GOLD); g.box(0.05, 0.004, 0.014, 0.012, y + 0.045, 0, WHITE); g.box(0.014, 0.004, 0.05, 0.012, y + 0.045, 0, WHITE);
    // les bras qui s'agitent, l'un vers le ciel, l'autre qui tâte son casque
    const arm = (s: number, amp: number, ph: number) => { const sh = g.w(0.035, y + 0.03, s * 0.045), draw = (q: Parts) => { const h = g.on(q, [0, 0, 0]); h.tube([0.035, y + 0.03, s * 0.045], [0.005, y + 0.095, s * 0.075], 0.0135, STEEL, false, 5); h.box(0.024, 0.024, 0.024, 0.003, y + 0.09, s * 0.077, dk(STEEL, 0.8)); }; if (K.fan) K.fan(draw, sh, [Math.cos(f.ry), 0, -Math.sin(f.ry)], amp, 1.4, ph); else draw(p); }; arm(1, 0.5, 0); arm(-1, 0.5, 2);
    // le grand heaume, la fente vers le ciel, ses cornes ; l'anneau et la corde
    g.add(new THREE.CylinderGeometry(0.036, 0.041, 0.085, 9).rotateZ(-PI / 2), 0.1, y + 0.02, 0, dk(STEEL, 1.06)); g.box(0.012, 0.012, 0.05, 0.106, y + 0.05, 0, DARK); g.box(0.08, 0.012, 0.01, 0.1, y + 0.052, 0, GOLD); for (const s of [-1, 1]) g.tube([0.115, y + 0.02, s * 0.03], [0.15, y + 0.055, s * 0.075], 0.009, 0xe8dcb8, false, 5);
    g.add(new THREE.TorusGeometry(0.016, 0.005, 4, 8), 0.152, y + 0.02, 0, IRON); }
  const HX = X0 + 0.25, R0: V3 = [HX, KY + 0.03, z0], pull = [0.06, 0.22, 0.38, 0.54]; { let a = R0; for (const x of [...pull, 0.66]) { const b: V3 = [x - 0.014, 0.142, z0]; f.tube(a, b, 0.007, ROPE, false, 4); a = b; } f.tube(a, [0.93, 0.15, z0], 0.006, ROPE, false, 4); }
  hauler(K, f, -0.68, z0, -1, COAT, 0, { hat: 'cap', hatColor: 0x6a4a34, L: [-0.02, 0.15, 0.06], R: [0.02, 0.15, 0.06] }); hauler(K, f, -0.83, z0, -1, 0x7a6a9a, 0.2, { hair: 0xc8743a, L: [-0.03, 0.11, 0.065], R: [0.03, 0.11, 0.065] });
  pull.forEach((x, k) => hauler(K, f, x, z0, 1, [0x8a6a4a, COAT, 0x5a7a8a, 0xb09060][k], 3.1, { hat: k % 2 ? 'cap' : undefined, hatColor: 0x5a4632, hair: [0x4a3426, 0xd8b060, 0x2a2a2e, 0x8a5a30][k] }));
  // le gros cheval de trait qui n'en revient pas, son collier, le gamin et sa carotte
  { const g = f.sub(0.79, z0 + 0.0, 0, 1.15); horse(g, 0xc89a68, 0xf0e4c8); g.add(new THREE.TorusGeometry(0.05, 0.012, 4, 9).rotateY(PI / 2).scale(1, 1.1, 0.75), 0.055, 0.125, 0, 0x8a3a2c); }
  // le tambour qui donne la mesure, debout sur son tonneau ; le moine et son pot de beurre
  barrel(f, 0.14, 0, 0.17, 0.05, 0.1); folk(K, f, 0.14, 0.17, 0.15, COAT, { y: 0.1, hat: 'cone', hatColor: 0x5a7a4a, legs: 0xe8dcc0, L: [-0.045, 0.2, 0.055], R: [0.04, 0.23, 0.05], work: { s: 1, amp: 0.55, freq: 1.1, tool: (h, m) => h.tube(m, [m[0] - 0.012, m[1] - 0.012, m[2] + 0.05], 0.004, C.wood, false, 3) } }).cyl(0.034, 0.034, 0.04, 8, 0, 0.155, 0.075, 0xf0e4cc);
  { const g = folk(K, f, -0.2, 0.6, PI + 0.1, 0x8a6a48, { skirt: 0x8a6a48, hair: 0x6a4a2a, L: [-0.05, 0.11, 0.04], R: [0.03, 0.18, 0.06], work: { s: 1, amp: 0.4, freq: 0.9, tool: (h, m) => { h.tube(m, [m[0], m[1] + 0.03, m[2] + 0.05], 0.004, C.wood, false, 3); h.box(0.022, 0.012, 0.026, m[0], m[1] + 0.03, m[2] + 0.055, 0xf6d86a); } } }); g.shell('b', 0.02, 0.005, 0.02, 0, 0.184, -0.001, 0xe8b894); pot(g, -0.055, 0.09, 0.045, 0.02, 0.025, 0.04, 0xa8704a, 0xf6d86a); }
  { const g = f.sub(-0.37, 0.66, 0.3); pot(g, 0, 0, 0, 0.045, 0.055, 0.075, 0xa8704a); g.cyl(0.05, 0.05, 0.02, 9, 0, 0.066, 0, 0xf6d86a); g.cone(0.034, 0.03, 7, 0.004, 0.084, 0, 0xf6d86a); g.tube([0.01, 0.09, 0], [0.05, 0.16, 0.01], 0.005, C.wood, false, 4); }

  // le banc des suivants : un nid sur le heaume, la main dans la cruche, le pied dans le seau
  { const g = f.sub(0.74, -0.06, 0.12); g.box(0.42, 0.014, 0.075, 0, 0.056, 0, C.wood); for (const s of [-1, 1]) g.box(0.02, 0.056, 0.06, s * 0.17, 0, 0, C.darkwood);
    const a = folk(S, g, -0.14, 0.0, 0, COAT, { sit: true, y: 0.07, legs: STEEL }); helmet(a, 0.15); a.wall(0.036, 0.022, 0.02, 8, 0, 0.2, 0, 0xc8a868); a.ball(0.017, 0, 0.222, 0, 0xc84a34); a.ball(0.012, 0.0, 0.24, 0.012, 0xc84a34); a.box(0.005, 0.005, 0.012, 0, 0.238, 0.026, GOLD); a.box(0.007, 0.006, 0.026, 0, 0.226, -0.024, 0x6a3a2a);
    const b = folk(K, g, 0, 0.0, -0.2, 0xb8b0a0, { sit: true, y: 0.07, legs: STEEL, R: [0.05, 0.19, 0.06], work: { s: 1, amp: 0.5, freq: 1.2, tool: (h, m) => { h.wall(0.018, 0.03, 0.045, 7, m[0], m[1] - 0.006, m[2], 0xb8643c); h.cyl(0.02, 0.03, 0.02, 7, m[0], m[1] + 0.036, m[2], 0xb8643c); } } }); void b;
    folk(S, g, 0.14, 0.0, 0.1, 0x6a7a9a, { sit: true, y: 0.07, legs: STEEL, L: [-0.012, 0.15, 0.03], R: [0.03, 0.09, 0.05] }); pot(g, 0.155, 0, 0.055, 0.024, 0.032, 0.05, C.wood); }
  // les heaumes déjà gagnés, enfilés sur leurs piquets ; le chien en a choisi un
  for (let k = 0; k < 5; k++) { const x = -0.88 + k * 0.125, h = 0.13 + (k % 2) * 0.03, g = f.sub(x, 0.86 - (k % 2) * 0.03, 0.3 + (H(k, 31) - 0.5) * 0.8); g.cyl(0.007, 0.009, h, 4, 0, 0, 0, C.darkwood); helmet(g, h - 0.02, 1.25, [STEEL, 0xb09a6a, 0x9aa2ac, STEEL, 0xa88868][k]); if (k === 1) g.box(0.012, 0.04, 0.05, 0, h + 0.04, -0.01, RED); if (k === 3) for (const s of [-1, 1]) g.tube([s * 0.025, h + 0.03, 0], [s * 0.06, h + 0.07, 0], 0.007, 0xe8dcb8, false, 4); }
  { const g = f.sub(0.3, 0.8, -0.6, 1.5); dog(g, 0, 0, 0, 0xc88a4a); helmet(g.sub(0.042, 0, PI / 2), 0.006, 0.95); g.box(0.008, 0.014, 0.03, 0.042, 0.052, 0, RED); }
  // la chèvre qui goûte la corde ; les fanions tendus d'une tente à l'autre
  { const g = f.sub(-0.01, 0.5, 1.25, 1.15), W = 0xf0ebe0; g.box(0.1, 0.055, 0.045, 0, 0.055, 0, W); for (const s of [-1, 1]) { for (const d of [-0.035, 0.035]) g.shell('tb', 0.012, 0.055, 0.012, d, 0, s * 0.014, dk(W, 0.85)); g.tube([0.066, 0.148, s * 0.008], [0.04, 0.178, s * 0.016], 0.005, 0x8a7a5a, false, 4); } g.add(new THREE.BoxGeometry(0.028, 0.06, 0.028), 0.055, 0.115, 0, W, false, -0.35); g.box(0.045, 0.026, 0.026, 0.078, 0.12, 0, W, false, 0.15); g.box(0.008, 0.024, 0.01, 0.092, 0.1, 0, dk(W, 0.75)); g.box(0.02, 0.012, 0.012, -0.055, 0.105, 0, W, false, 0.6); }
  { const A = new THREE.Vector3(-0.38, 0.93, -0.4), B = new THREE.Vector3(0.62, 0.66, -0.6), at = (t: number): V3 => { const q = A.clone().lerp(B, t); return [q.x, q.y - Math.sin(t * PI) * 0.09, q.z]; }; for (let k = 0; k < 10; k++) { const a = at(k / 10), b = at((k + 1) / 10); f.tube(a, b, 0.002, ROPE, false, 3); const c: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.06, (a[2] + b[2]) / 2], col = [TEAM_A, CREAM, SEC][k % 3]; facet(f, [a, c, b], col); facet(f, [b, c, a], col); } }
  // le feu des tisanes et son chaudron, les simples ; la bannière à la croix rouge, les lanternes sur leurs perches
  { const g = f.sub(0.29, -0.2); for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; g.tube([Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1], [0, 0.25, 0], 0.006, C.darkwood, false, 4); } g.tube([0, 0.25, 0], [0, 0.13, 0], 0.003, IRON, false, 3); flames(g, 0, 0.012, 0, 0.42, 4, 3); for (let k = 0; k < 4; k++) g.box(0.09, 0.014, 0.014, 0, 0, 0, C.darkwood, false, 0, k * 0.8); g.ball(0.052, 0, 0.12, 0, 0x34343a, false, 1, 0.8, 1); g.cyl(0.046, 0.05, 0.014, 9, 0, 0.14, 0, 0x34343a); g.cyl(0.04, 0.04, 0.004, 8, 0, 0.152, 0, 0x7a9a4a); K.smoke(g.X(0, 0), 0.2, g.Z(0, 0), 1); }
  { const g = f.sub(-0.92, 0.12); g.cyl(0.008, 0.012, 0.66, 5, 0, 0, 0, C.wood); g.ball(0.016, 0, 0.67, 0, GOLD); g.box(0.2, 0.012, 0.012, 0.03, 0.62, 0, C.wood); g.box(0.17, 0.24, 0.006, 0.035, 0.385, 0, WHITE); cross(g, 0.035, 0.52, 0.004, 0.12, RED); { const b = g.sub(0.035, -0.004, PI); cross(b, 0, 0.52, 0, 0.12, RED); } }
  for (const [x, z] of [[-0.95, 0.56], [0.94, 0.14], [0.6, 0.78]]) { f.cyl(0.006, 0.009, 0.28, 4, x, 0, z, C.darkwood); f.box(0.06, 0.008, 0.008, x - 0.02, 0.27, z, C.darkwood); f.box(0.028, 0.036, 0.028, x - 0.04, 0.226, z, 0xffc070, true); f.cone(0.024, 0.016, 4, x - 0.04, 0.262, z, IRON); }
  // tout ce qu'on a déjà essayé : le pied-de-biche, la scie, l'ouvre-boîte grand comme un écuyer
  { const g = f.sub(-0.66, 0.66, -0.15); g.box(0.24, 0.01, 0.1, 0, 0, 0, C.wood); g.tube([-0.1, 0.018, -0.03], [0.09, 0.018, -0.02], 0.007, IRON, false, 5); g.tube([0.09, 0.018, -0.02], [0.105, 0.04, -0.02], 0.007, IRON, false, 5); g.box(0.12, 0.004, 0.026, 0.0, 0.012, 0.012, STEEL); g.box(0.035, 0.014, 0.034, -0.075, 0.01, 0.012, C.darkwood); const h = folk(S, g, 0.13, -0.02, 0.4, 0x7a8a5a, { hat: 'cap', hatColor: 0x5a4632, legs: 0x6a5a4a, L: [-0.05, 0.05, 0.03], R: [0.06, 0.13, 0.03] }); h.tube([0.06, 0.02, 0.03], [0.06, 0.24, 0.03], 0.008, IRON, false, 5); h.add(new THREE.TorusGeometry(0.03, 0.007, 4, 8, PI * 1.3), 0.06, 0.262, 0.03, STEEL, false, 0.6); h.box(0.03, 0.012, 0.006, 0.09, 0.244, 0.03, STEEL, false, -0.5); }
  // derrière : les bandes qui sèchent, la lavandière et son panier
  { const g = f.sub(0.1, -0.86, PI - 0.1); for (const x of [-0.3, 0.3]) g.cyl(0.007, 0.01, 0.3, 5, x, 0, 0, C.darkwood); g.tube([-0.3, 0.28, 0], [0.3, 0.28, 0], 0.003, ROPE, false, 3); for (let k = 0; k < 8; k++) { const h = 0.12 + H(k, 43) * 0.11; g.box(0.034, h, 0.004, -0.245 + k * 0.07, 0.28 - h, 0, k % 3 === 1 ? CREAM : WHITE); } folk(K, g, 0.08, 0.13, PI, 0xb87a5a, { skirt: 0x7a5a6a, apron: CREAM, long: true, L: [-0.03, 0.17, 0.06], R: [0.04, 0.21, 0.06], work: { s: 1, amp: 0.2, freq: 0.6 } }); g.cup(0.055, 0.04, 0.05, 8, 0.2, 0, 0.13, 0xb0885a); g.ball(0.04, 0.2, 0.05, 0.13, WHITE, false, 1, 0.5, 1); }
  // la charrette aux coffres d'herbes
  { const g = f.sub(0.8, 0.8, -0.5); g.box(0.2, 0.012, 0.12, 0, 0.06, 0, C.wood); for (const s of [-1, 1]) { g.box(0.2, 0.04, 0.008, 0, 0.07, s * 0.056, C.darkwood); g.add(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 9).rotateX(PI / 2), 0.02, 0.045, s * 0.072, C.darkwood); g.tube([-0.1, 0.066, s * 0.045], [-0.24, 0.02, s * 0.045], 0.006, C.wood, false, 4); } g.box(0.08, 0.05, 0.08, 0.045, 0.072, 0, 0xb0885a); g.shell('b', 0.082, 0.008, 0.082, 0.045, 0.09, 0, IRON); for (let k = 0; k < 4; k++) g.ball(0.024, -0.06 + (k % 2) * 0.04, 0.09, -0.02 + (k >> 1) * 0.04, [0x7a9a4a, 0x9a8ac0, 0x8ab05a, 0xd8c04a][k]); }
}
function far2(q: Parts, v: number) {
  const f = new Lean(q), COAT = SURCOAT[v];
  { const g = pavilion(f, -0.38, -0.4, 0.46, 0.3, 0.98, 12, TEAM_A, CREAM, [0, 1], true); g.cup(0.3, 0.34, 0.28, 8, 0, 0, 0, 0xffdf9c, true); g.box(0.2, 0.1, 0.006, 0.11, 1.0, 0, TEAM_FLAG); g.box(0.014, 0.12, 0.014, 0, 0.97, 0, C.wood); }
  pavilion(f, 0.62, -0.6, 0.27, 0.24, 0.68, 8, SMALL[v], CREAM, [], true);
  f.box(0.24, 0.05, 0.08, -0.51, 0.17, 0.4, STEEL); f.box(0.2, 0.08, 0.12, -0.33, 0.16, 0.4, TEAM_A); f.box(0.13, 0.12, 0.12, -0.2, 0.15, 0.4, dk(STEEL, 1.05)); f.box(1.0, 0.014, 0.014, 0.38, 0.145, 0.4, ROPE);
  for (const [x, c] of [[-0.88, 0x7a6a9a], [-0.73, COAT], [0.1, 0x8a6a4a], [0.26, COAT], [0.42, 0x5a7a8a], [0.58, 0xb09060]] as [number, number][]) blob(f, x, 0.4, 0.04, c); f.box(0.18, 0.08, 0.07, 0.78, 0.08, 0.4, 0xc89a68); f.box(0.06, 0.1, 0.05, 0.9, 0.13, 0.4, 0xc89a68); f.box(0.12, 0.08, 0.05, 0.78, 0, 0.4, 0xa87f52);
  f.box(0.42, 0.06, 0.07, 0.74, 0, -0.06, C.wood); [COAT, 0xb8b0a0, 0x6a7a9a].forEach((c, k) => blob(f, 0.6 + k * 0.14, -0.06, 0.06, c)); blob(f, 0.14, 0.17, 0.1, COAT); blob(f, -0.12, 0.62, 0, 0x8a6a48);
  f.box(0.55, 0.06, 0.05, -0.63, 0.12, 0.85, STEEL); f.box(0.014, 0.66, 0.014, -0.92, 0, 0.12, C.wood); f.box(0.17, 0.24, 0.01, -0.885, 0.385, 0.12, WHITE); cross(f, -0.885, 0.52, 0.128, 0.12, RED); f.cone(0.06, 0.12, 5, 0.29, 0, -0.2, 0xffa84a, true); f.box(0.2, 0.09, 0.12, 0.8, 0.03, 0.8, C.wood);
}

// ---------- Âge industriel : la cuisine du régiment ----------

const SICK = 0x9cc46a, STEW = 0x9ad83c;
/** Soldat d'infanterie : capote à nos couleurs, képi */
export const poilu = (K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO & { body?: number } = {}) => folk(K, f, x, z, ry, o.body ?? TEAM_A, { legs: 0xd8d0bc, hat: 'cap', hatColor: 0x2a2e40, ...o });
/** Celui qui se tient le ventre et danse d'un pied sur l'autre */
function cramp(K: ModelKit, f: Lean, x: number, z: number, ry: number, phase: number) {
  const draw = (q: Parts) => poilu(still(K), f.on(q, [0, 0, 0]), x, z, ry, { skin: SICK, L: [-0.012, 0.09, 0.032], R: [0.012, 0.1, 0.032], step: 0.012 }); if (K.fan) K.fan(draw, f.w(x, 0, z), [Math.sin(ry), 0, Math.cos(ry)], 0.1, 1.5, phase, 0.014); else draw(f.p);
}
const PX = 0.5, PZ = 0.3, PR = 0.25, PY = 0.14, PH = 0.3;
/** La marmite géante : la panse de fonte, son bord, ses anses */
function cauldron(f: Lean, seg: number) {
  const c = 0x3a3c44; f.wall(PR, PR * 0.96, PH * 0.6, seg, PX, PY + PH * 0.4, PZ, c); f.wall(PR * 0.96, PR * 0.6, PH * 0.4, seg, PX, PY, PZ, dk(c, 0.85)); f.wall(PR * 1.08, PR * 1.02, 0.035, seg, PX, PY + PH - 0.02, PZ, dk(c, 1.3)); f.add(new THREE.RingGeometry(PR * 0.92, PR * 1.08, seg).rotateX(-PI / 2), PX, PY + PH + 0.015, PZ, dk(c, 1.45));
  f.add(new THREE.CircleGeometry(PR * 0.95, seg).rotateX(-PI / 2), PX, PY + PH - 0.006, PZ, STEW, 'neon');
}
/** Tente à deux pans, faîtage le long de x : `w` × `d`, murs de `h`, faîte à `top` */
function ridgeTent(f: Lean, x: number, z: number, w: number, d: number, h: number, top: number, c: number, n: number) {
  const g = f.sub(x, z), W = w / 2, D = d / 2, e = 0.05, yo = h - e * ((top - h) / D);
  for (const s of [-1, 1]) { const t = g.sub(0, 0, s < 0 ? PI : 0); for (let k = 0; k < n; k++) { const a = -W + (k * w) / n, b = a + w / n; facet(t, [[a, yo, D + e], [b, yo, D + e], [b, top, 0], [a, top, 0]], dk(c, k % 2 ? 1 : 0.95)); } facet(t, [[-W, 0, D], [W, 0, D], [W, h, D], [-W, h, D]], dk(c, 0.92)); const r = g.sub(0, 0, (s * PI) / 2); facet(r, [[-D, 0, W], [D, 0, W], [D, h, W], [0, top, W], [-D, h, W]], dk(c, 0.9)); }
  return g;
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), TENT = [0xf0e8d4, 0xe4e6dc, 0xf0e0c0][v], PAINT = [0x6a8a5a, 0x5a7a9a, 0xa8604a][v], BL = [0xb8a878, 0x9aa8b0, 0xb89a80][v];
  for (const [x, z, r] of [[0.3, 0.6, 0.22], [0.62, 0.72, 0.2], [0.1, 0.24, 0.2], [-0.2, 0.5, 0.2], [-0.55, 0.62, 0.2], [0.72, -0.1, 0.2]]) dirt(f, x, z, r); for (let k = 0; k < 11; k++) tuft(f, -0.95 + H(k, 23) * 1.9, (k % 2 ? 0.8 : -0.97) + H(k, 24) * 0.16, k);
  // la grande tente-hôpital et sa croix rouge ; ses portes ouvertes, ses lampes, le tuyau du poêle ; deux corbeaux sur le faîte
  { const w = 1.36, d = 0.56, h = 0.24, top = 0.66, g = ridgeTent(f, -0.28, -0.62, w, d, h, top, TENT, 8), sl = Math.atan2(top - h, d / 2); for (const x of [-0.4, 0.4]) roofCross(g, x, h + (top - h) * 0.5 + 0.008, d * 0.25 + 0.004, 0.24, sl);
    for (const x of [-0.46, 0, 0.46]) { g.plate(0.15, 0.21, 0.004, x, 0, d / 2 + 0.001, 0xffdf9c, true); for (const s of [-1, 1]) g.add(new THREE.ConeGeometry(0.03, 0.22, 4, 1, true), x + s * 0.085, 0.11, d / 2 + 0.012, dk(TENT, 0.98)); }
    { const r = g.sub(w / 2, 0, PI / 2); r.plate(0.16, 0.3, 0.004, 0, 0, 0.002, 0xffdf9c, true); for (const s of [-1, 1]) r.add(new THREE.ConeGeometry(0.035, 0.31, 4, 1, true), s * 0.09, 0.155, 0.012, dk(TENT, 0.98)); cross(r, 0, 0.42, 0.004, 0.12, RED); }
    for (const x of [-0.68, -0.23, 0.23, 0.68]) for (const s of [-1, 1]) { g.tube([x, h - 0.03, s * (d / 2 + 0.04)], [x, 0, s * (d / 2 + (s > 0 ? 0.13 : 0.09))], 0.0028, ROPE, false, 3); if (s < 0) g.box(0.012, 0.03, 0.012, x, 0, s * (d / 2 + 0.09), C.darkwood); }
    g.cyl(0.016, 0.016, 0.22, 6, 0.52, 0.5, -0.12, IRON); g.cone(0.028, 0.02, 6, 0.52, 0.73, -0.12, IRON); K.smoke(g.X(0.52, -0.12), 0.78, g.Z(0.52, -0.12), 0); for (const x of [-0.12, 0.02, 0.62]) { const c = g.sub(x, 0, x * 2 - 0.4); c.ball(0.022, 0, top + 0.022, 0, DARK, false, 0.8, 0.8, 1.4); c.ball(0.013, 0, top + 0.044, 0.024, DARK); c.box(0.005, 0.005, 0.018, 0, top + 0.04, 0.04, GOLD); } }
  // les lits qu'on a dû sortir : six malades au teint vert, chacun sa cuvette
  for (let k = 0; k < 6; k++) { const x = -0.88 + k * 0.2, g = cot(f, x, -0.13 + (k % 2) * 0.012, -PI / 2, 0, null, 0x5a6270); g.shell('b', 0.045, 0.014, 0.07, -0.07, 0.048, 0, WHITE); g.shell('b', 0.034, 0.032, 0.032, -0.056, 0.056, 0, SICK); g.shell('b', 0.014, 0.034, 0.036, -0.074, 0.056, 0, [0x4a3426, 0x2a2a2e, 0x8a5a30, 0xd8b060][k % 4]); g.ball(0.036, 0.004, 0.066, 0, BL, false, 1, 0.75, 0.95); g.shell('b', 0.12, 0.026, 0.066, 0.028, 0.048, 0, BL); for (const s of [-1, 1]) g.box(0.03, 0.014, 0.014, -0.004, 0.086, s * 0.018, SICK); if (k % 2) pot(f, x + 0.075, 0, -0.03, 0.014, 0.022, 0.024, 0xf0f0ec); }
  // la sœur, sa cuillère et son flacon géant d'huile de ricin ; celui qui serre les dents
  { const g = sister(K, f, 0.28, -0.12, -PI / 2 - 0.1, SISTER, { L: [-0.05, 0.12, 0.03], R: [0.02, 0.15, 0.07], work: { s: 1, amp: 0.25, freq: 0.7, tool: (h, m) => { h.tube(m, [m[0], m[1] + 0.004, m[2] + 0.06], 0.003, STEEL, false, 3); h.ball(0.013, m[0], m[1] + 0.006, m[2] + 0.068, STEEL, false, 1, 0.5, 1.3); } } }); g.cyl(0.026, 0.026, 0.07, 7, -0.07, 0.07, 0.03, 0x9a6a2a); g.cyl(0.011, 0.02, 0.022, 6, -0.07, 0.14, 0.03, 0x9a6a2a); g.plate(0.034, 0.03, 0.004, -0.07, 0.09, 0.056, CREAM); }

  // la marmite : le foyer de pierres, les flammes, le trépied de troncs, la chaîne ; l'os, la botte et l'arête qui dépassent
  for (let k = 0; k < 9; k++) { const a = (k * PI * 2) / 9; f.ball(0.055, PX + Math.sin(a) * 0.25, 0.02, PZ + Math.cos(a) * 0.25, dk(0xa8a098, 0.85 + H(k, 25) * 0.3), false, 1.1, 0.8, 1); } for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; flames(f, PX + Math.sin(a) * 0.15, 0.01, PZ + Math.cos(a) * 0.15, 0.75, 3, k); }
  cauldron(f, 14); { const T: V3 = [PX, 1.08, PZ]; for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.55; limb(f, [PX + Math.sin(a) * 0.37, 0, PZ + Math.cos(a) * 0.37], [PX - Math.sin(a) * 0.035, 1.16, PZ - Math.cos(a) * 0.035], 0.022, 0.015, C.wood, 6); } f.cyl(0.04, 0.04, 0.05, 7, PX, 1.055, PZ, ROPE); for (let k = 0; k < 6; k++) f.add(new THREE.TorusGeometry(0.018, 0.005, 3, 6).scale(0.75, 1.3, 1).rotateY((k % 2) * PI / 2), PX, 1.03 - k * 0.04, PZ, IRON); for (const s of [-1, 1]) f.tube([PX, 0.82, PZ], [PX + s * PR * 1.02, PY + PH + 0.01, PZ], 0.007, IRON, false, 4); void T; }
  { const y = PY + PH - 0.008; for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.04 + H(k, 26) * 0.15; f.ball(0.018 + H(k, 27) * 0.018, PX + Math.sin(a) * r, y, PZ + Math.cos(a) * r, k % 3 ? 0xb8f05a : 0x7ab82a, 'neon', 1, 0.8, 1); } limb(f, [PX + 0.09, y - 0.02, PZ + 0.12], [PX + 0.13, y + 0.075, PZ + 0.13], 0.011, 0.011, 0xf0e8d0, 5); for (const s of [-1, 1]) f.ball(0.015, PX + 0.13 + s * 0.01, y + 0.08, PZ + 0.13, 0xf0e8d0);
    { const g = f.sub(PX + 0.1, PZ - 0.08, 0.7); g.cyl(0.024, 0.024, 0.075, 7, 0, y - 0.01, 0, 0x5a3a28); g.box(0.045, 0.024, 0.08, 0, y + 0.06, 0.02, 0x5a3a28); g.box(0.047, 0.008, 0.084, 0, y + 0.084, 0.02, DARK); }
    for (const [a, h] of [[0.5, 0.16], [1.35, 0.1], [2.1, 0.13], [-0.3, 0.09]]) { f.box(0.03, h, 0.014, PX + Math.sin(a) * PR * 1.06, y + 0.024 - h, PZ + Math.cos(a) * PR * 1.06, STEW, 'neon', 0, a); f.ball(0.016, PX + Math.sin(a) * PR * 1.06, y + 0.022 - h, PZ + Math.cos(a) * PR * 1.06, STEW, 'neon'); } }
  K.smoke(PX - 0.06, PY + PH + 0.04, PZ, 0); K.smoke(PX + 0.1, PY + PH + 0.04, PZ + 0.06, 0);
  // le cuisinier, ravi, sur son estrade : sa toque, sa moustache, sa rame ; les médailles qu'il s'est données
  { const x = PX - 0.37, z = PZ + 0.1; for (let k = 0; k < 3; k++) f.box(0.15, 0.07, 0.13 + (2 - k) * 0.05, x, k * 0.07, z + (2 - k) * 0.025, k % 2 ? dk(C.wood, 0.9) : C.wood); const g = up(f, 0.21).sub(x, z, 1.35, 1.35);
    const n = folk(K, g, 0, 0, 0, WHITE, { skin: 0xf0b090, legs: 0x4a4a54, apron: 0xc8d8a0, L: [-0.03, 0.115, 0.06], R: [0.02, 0.165, 0.065], beard: [0x3a2418, 0.01, 0.05], work: { s: 1, amp: 0.22, freq: 0.6, tool: (h, m) => { h.tube([m[0], m[1] + 0.09, m[2] - 0.05], [m[0], m[1] - 0.08, m[2] + 0.13], 0.006, C.wood, false, 5); h.add(new THREE.BoxGeometry(0.035, 0.07, 0.008), m[0], m[1] - 0.1, m[2] + 0.15, C.wood, false, 0, -0.85); } } });
    n.ball(0.04, 0, 0.09, 0.012, WHITE, false, 0.95, 0.9, 0.85); n.cyl(0.021, 0.02, 0.05, 8, 0, 0.178, 0, WHITE); n.ball(0.034, 0, 0.238, 0, WHITE, false, 1, 0.7, 1); for (const d of [-0.012, 0.004]) n.plate(0.01, 0.014, 0.004, d + 0.02, 0.118, 0.034, GOLD); }

  // la cabane au cœur, son rouleau, ceux qui n'en peuvent plus
  { const g = f.sub(-0.76, 0.34, 0.35); g.box(0.24, 0.02, 0.24, 0, 0, 0, C.darkwood); g.shell('b', 0.2, 0.36, 0.2, 0, 0.02, 0, PAINT); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) g.sub(0, 0, (s * PI) / 4 + PI / 4).plate(0.005, 0.36, 0.004, -0.05 + k * 0.05, 0.02, 0.1, dk(PAINT, 0.78)); g.add(new THREE.BoxGeometry(0.27, 0.016, 0.27), 0, 0.42, 0, dk(C.darkwood, 1.1), false, 0, 0.18);
    g.plate(0.13, 0.27, 0.012, 0, 0.022, 0.1, dk(PAINT, 1.22)); for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.015, 7), s * 0.011, 0.232, 0.114, 0xfff0b0, true); g.add(new THREE.CircleGeometry(0.026, 3).rotateZ(-PI / 2), 0, 0.218, 0.1145, 0xfff0b0, true); g.ball(0.008, 0.048, 0.15, 0.114, GOLD); g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.034, 8).rotateX(PI / 2), -0.085, 0.15, 0.118, WHITE); g.box(0.034, 0.06, 0.003, -0.085, 0.09, 0.133, WHITE); g.box(0.02, 0.04, 0.03, 0.085, 0.33, 0.115, LIT, true); }
  cramp(K, f, -0.62, 0.62, PI + 0.6, 0); cramp(K, f, -0.52, 0.76, PI + 0.6, 1.2); cramp(K, f, -0.38, 0.84, PI + 0.9, 2.4); poilu(S, f, -0.34, 0.4, -1.5, { skin: SICK, step: 0.045, L: [-0.012, 0.09, 0.034], R: [0.05, 0.11, -0.03] }); f.box(0.036, 0.018, 0.036, -0.24, 0, 0.44, 0x2a2e40);
  // la soupe est servie : ceux qu'on pousse, celui qui l'a donnée au cochon, et le cochon qui n'en veut pas
  { poilu(S, f, 0.58, 0.76, 2.9, { L: [-0.03, 0.11, 0.055], R: [0.03, 0.11, 0.055] }).cyl(0.03, 0.022, 0.018, 8, 0, 0.115, 0.07, STEEL); poilu(K, f, 0.7, 0.82, -2.6, { L: [-0.03, 0.14, 0.06], R: [0.012, 0.15, 0.055], work: { s: 1, amp: 0.3, freq: 1.3 } }); poilu(S, f, 0.82, 0.72, -2.2, { body: team(TEAM_A, 0.8), L: [-0.06, 0.2, 0.02], R: [0.05, 0.14, 0.06], beard: [0x5a3a24, 0.012, 0.04] }); }
  { const g = f.sub(0.12, 0.76, 0.5); g.box(0.16, 0.035, 0.07, 0, 0, 0, C.darkwood); g.box(0.14, 0.004, 0.05, 0, 0.035, 0, STEW, 'neon'); const q = f.sub(0.12, 0.92, 2.7), P = 0xe8a8a0; q.box(0.13, 0.07, 0.075, 0, 0.03, 0, P); q.box(0.05, 0.055, 0.056, 0.08, 0.055, 0, P, false, 0.3); q.box(0.016, 0.026, 0.03, 0.112, 0.08, 0, dk(P, 0.8), false, 0.3); for (const s of [-1, 1]) { for (const d of [-0.045, 0.045]) q.box(0.018, 0.032, 0.018, d, 0, s * 0.025, dk(P, 0.85)); q.box(0.012, 0.022, 0.014, 0.07, 0.11, s * 0.02, dk(P, 0.85)); } }
  poilu(S, f, -0.1, 0.76, 1.4, { L: [-0.05, 0.05, 0.05], R: [0.045, 0.1, 0.05] }).cyl(0.028, 0.02, 0.018, 8, 0.045, 0.092, 0.065, STEEL);
  // le général a voulu goûter ; son aide de camp cherche un seau. Derrière la tente, on se vend du saucisson en cachette
  { const g = f.sub(0.02, 0.56, 0.5, 1.18), n = poilu(S, g, 0, 0, 0, { body: 0x2a3a6a, legs: 0xc8453c, skin: SICK, hat: undefined, beard: [0xe8e4da, 0.014, 0.05], L: [-0.012, 0.1, 0.034], R: [0.06, 0.13, 0.05] }); n.box(0.1, 0.026, 0.022, 0, 0.18, 0, DARK); n.box(0.06, 0.016, 0.02, 0, 0.206, 0, DARK); n.box(0.012, 0.03, 0.008, 0.02, 0.2, 0.012, WHITE); for (const s of [-1, 1]) n.box(0.026, 0.01, 0.036, s * 0.032, 0.138, 0, GOLD); for (let k = 0; k < 3; k++) n.plate(0.009, 0.012, 0.004, -0.016 + k * 0.012, 0.115, 0.018, [GOLD, RED, GOLD][k]); n.tube([0.06, 0.13, 0.05], [0.075, 0.15, 0.1], 0.003, STEEL, false, 3); n.ball(0.012, 0.077, 0.153, 0.106, STEW); }
  { const g = f.sub(-0.4, -0.96, PI); poilu(S, g, -0.12, -0.04, 1.5, { L: [-0.03, 0.12, 0.06], R: [0.02, 0.12, 0.06] }); folk(S, g, 0.06, -0.04, -1.5, 0x8a6a48, { hat: 'brim', hatColor: 0x5a4432, legs: 0x4a4034, L: [-0.02, 0.13, 0.06], R: [0.03, 0.13, 0.05] }); g.tube([-0.04, 0.125, -0.02], [0.02, 0.135, -0.02], 0.012, 0xa84a3a, false, 6); g.box(0.12, 0.07, 0.07, 0.18, 0, -0.02, C.wood); for (let k = 0; k < 3; k++) g.tube([0.14, 0.08 + k * 0.012, -0.03 + k * 0.012], [0.22, 0.08 + k * 0.012, -0.02 + k * 0.012], 0.011, [0xa84a3a, 0xb8584a, 0x984034][k], false, 5); }
  // les gamelles rendues pleines, la cuillère rongée ; le chien se sauve
  { const g = f.sub(0.3, 0.86, 0.2); for (let k = 0; k < 6; k++) { const x = (k % 3) * 0.06 - 0.06, y = k > 2 ? 0.02 : 0; g.cup(0.028, 0.02, 0.02, 8, x + (k > 2 ? 0.02 : 0), y, k > 2 ? 0.01 : 0, STEEL); g.cyl(0.024, 0.024, 0.003, 7, x + (k > 2 ? 0.02 : 0), y + 0.018, k > 2 ? 0.01 : 0, STEW, 'neon'); } }
  // la réserve : choux d'un âge certain, sacs, tonneau de sel ; le pavois, la bannière, les réverbères
  { const g = f.sub(0.86, -0.12, -0.3); g.box(0.16, 0.1, 0.12, 0, 0, 0, C.wood); g.box(0.164, 0.01, 0.124, 0, 0.05, 0, C.darkwood); for (let k = 0; k < 5; k++) g.ball(0.034, -0.045 + (k % 3) * 0.045, 0.115 + (k > 2 ? 0.035 : 0), (k > 2 ? 0 : -0.015), [0x8a9a5a, 0xa8a860, 0x7a8a4a][k % 3]); barrel(g, 0.0, 0, 0.14, 0.045, 0.1); for (const [x, z] of [[-0.02, -0.14], [0.06, -0.12]]) g.ball(0.055, x, 0.04, z, 0xc8b088, false, 1, 0.9, 0.8); }
  mast(f, 0.66, -0.78, 0.9); { const g = f.sub(-0.93, 0.02); g.cyl(0.007, 0.009, 0.5, 5, 0, 0, 0, IRON); g.box(0.17, 0.12, 0.005, 0.09, 0.37, 0, WHITE); cross(g, 0.09, 0.43, 0.003, 0.085, RED); cross(g.sub(0.09, -0.003, PI), 0, 0.43, 0, 0.085, RED); }
  lampPost(f, 0.46, -0.3, 0.32); lampPost(f, -0.13, 0.6, 0.32); lampPost(f, 0.93, 0.5, 0.32); tree(f, 0.9, -0.62, 0.9, 0x86a860); for (let k = 0; k < 4; k++) f.box(0.09, 0.02, 0.02, 0.76 + (k % 2) * 0.03, 0.0 + (k >> 1) * 0.02, 0.36 + (k % 2) * 0.03, C.darkwood, false, 0, 0.3);
}
function far3(q: Parts, v: number) {
  const f = new Lean(q), TENT = [0xf0e8d4, 0xe4e6dc, 0xf0e0c0][v], PAINT = [0x6a8a5a, 0x5a7a9a, 0xa8604a][v], BL = [0xb8a878, 0x9aa8b0, 0xb89a80][v];
  { const g = ridgeTent(f, -0.28, -0.62, 1.36, 0.56, 0.24, 0.66, TENT, 2), sl = Math.atan2(0.42, 0.28); for (const x of [-0.4, 0.4]) roofCross(g, x, 0.46, 0.146, 0.24, sl); for (const x of [-0.46, 0, 0.46]) g.plate(0.15, 0.21, 0.006, x, 0, 0.284, 0xffdf9c, true); g.sub(0.68, 0, PI / 2).plate(0.16, 0.3, 0.006, 0, 0, 0.002, 0xffdf9c, true); g.box(0.03, 0.24, 0.03, 0.52, 0.5, -0.12, IRON); }
  for (let k = 0; k < 6; k++) { const x = -0.88 + k * 0.2; f.box(0.09, 0.06, 0.2, x, 0, -0.13, k % 2 ? BL : dk(BL, 0.9)); f.box(0.07, 0.034, 0.06, x, 0.05, -0.2, SICK); }
  cauldron(f, 9); f.cyl(0.24, 0.29, 0.13, 7, PX, 0, PZ, 0xff9a3a, true); for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.55; limb(f, [PX + Math.sin(a) * 0.37, 0, PZ + Math.cos(a) * 0.37], [PX - Math.sin(a) * 0.035, 1.16, PZ - Math.cos(a) * 0.035], 0.022, 0.015, C.wood, 4); } f.box(0.014, 0.5, 0.014, PX, 0.56, PZ, IRON);
  f.box(0.15, 0.21, 0.18, 0.13, 0, 0.4, C.wood); f.box(0.1, 0.16, 0.08, 0.13, 0.21, 0.4, WHITE); f.box(0.045, 0.045, 0.045, 0.13, 0.37, 0.4, 0xe8b094); f.box(0.06, 0.11, 0.06, 0.13, 0.415, 0.4, WHITE);
  { const g = f.sub(-0.76, 0.34, 0.35); g.box(0.2, 0.4, 0.2, 0, 0, 0, PAINT); g.box(0.27, 0.02, 0.27, 0, 0.41, 0, C.darkwood); g.plate(0.05, 0.05, 0.01, 0, 0.21, 0.1, 0xfff0b0, true); }
  for (const [x, z] of [[-0.62, 0.62], [-0.52, 0.76], [-0.38, 0.84], [-0.34, 0.4], [0.58, 0.76], [0.7, 0.82], [0.82, 0.72], [-0.04, 0.86]]) blob(f, x, z, 0.04, TEAM_A); blob(f, 0.28, -0.12, 0.03, SISTER); f.box(0.14, 0.1, 0.08, 0.24, 0, 0.92, 0xe8a8a0);
  f.box(0.012, 0.9, 0.012, 0.66, 0, -0.78, 0xe4e2da); f.box(0.24, 0.14, 0.006, 0.785, 0.77, -0.78, TEAM_FLAG); f.box(0.18, 0.12, 0.14, 0.86, 0, -0.12, C.wood); f.box(0.03, 0.14, 0.03, 0.9, 0, -0.62, C.darkwood); f.ball(0.11, 0.9, 0.22, -0.62, 0x86a860);
}

// ---------- Époque moderne : la tente trop gonflée ----------

const TENT4 = [0xf2eee2, 0xdfe2c8, 0xf0dcb8], TX = -0.12, TY = 0.93, TZ = -0.42, TILT = 0.15;
/** Point de la tente envolée (x le long du faîte, y en haut) dans le repère du modèle */
const aloft = (x: number, y: number, z: number): V3 => [TX + x * Math.cos(TILT) - y * Math.sin(TILT), TY + x * Math.sin(TILT) + y * Math.cos(TILT), TZ + z];
/** La tente gonflable : `n` boudins, la croix rouge peinte sur ses pans de devant ; `win` : un hublot au milieu d'un pan */
function balloon(h: Lean, n: number, c: number, per: number, win: boolean) {
  const rings: [number, number, number, number, number][] = [[0, 0, -0.66, 0.2, 0.15]], N = n * per; for (let i = 0; i <= N; i++) { const t = (i / N) * 2 - 1, b = per > 1 && i % per === 0 ? 0.9 : 1, e = 1 - 0.16 * t ** 6; rings.push([0, 0, t * 0.6, 0.37 * b * e, 0.285 * b * e]); } rings.push([0, 0, 0.66, 0.2, 0.15]);
  const mid = (N + 2) / 2, w = per > 1 ? 1 : 0.5, red = (i: number, k: number) => { const d = Math.abs(i + 0.5 - mid); return (d < w && k >= 8 && k <= 10) || (d < w * 3 && k === 9); };
  const pan = loft(h, rings, 12, (i, k) => (red(i, k) ? RED : k >= 3 && k <= 7 ? dk(c, 0.72) : dk(c, Math.floor((i - 1) / per) % 2 ? 0.93 : 1)));
  if (win) for (const [i, k] of [[2, 8], [N - 1, 8], [2, 2], [6, 2], [N - 1, 2]]) { const q = pan(i, k), a = pan(i + 1, k), m = [0, 1, 2].map((d) => (q[2][d] + q[3][d]) / 2) as V3, n0 = new THREE.Vector3(...a[2]).sub(new THREE.Vector3(...q[1])).cross(new THREE.Vector3(...q[0]).sub(new THREE.Vector3(...q[1]))).normalize(), rot = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n0); for (const [r, u, col, g] of [[0.062, 0.006, CREAM, false], [0.05, 0.01, LIT, true]] as [number, number, number, boolean][]) h.add(new THREE.CircleGeometry(r, 10).applyQuaternion(rot), m[0] + n0.x * u, m[1] + n0.y * u, m[2] + n0.z * u, col, g); }
}
/** Infirmier au calot blanc, tenue de campagne */
const medic = (K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO & { body?: number } = {}) => { const g = soldier(K, f, x, z, ry, { body: OLIVE, beret: false, ...o }), y = (o.y ?? 0) + (o.sit ? 0.012 : 0.07); g.ball(0.025, 0, y + 0.106, 0, WHITE, false, 1, 0.8, 1); g.plate(0.014, 0.006, 0.004, 0, y + 0.108, 0.022, RED); g.plate(0.006, 0.014, 0.004, 0, y + 0.104, 0.022, RED); return g; };
/** Le chien du poste, qui bondit après les bottes de ceux qui s'envolent */
function hound4(g: Lean, x: number, z: number) { const c = 0xa8703c; g.add(new THREE.BoxGeometry(0.09, 0.034, 0.032), x, 0.09, z, c, false, 0.9); g.box(0.036, 0.03, 0.028, x + 0.035, 0.135, z, c, false, 0.6); g.box(0.022, 0.016, 0.016, x + 0.052, 0.155, z, dk(c, 0.6), false, 0.6); for (const s of [-1, 1]) { g.box(0.01, 0.055, 0.01, x - 0.02, 0, z + s * 0.01, c); g.box(0.034, 0.009, 0.009, x + 0.045, 0.1, z + s * 0.011, c, false, 0.5); g.box(0.008, 0.016, 0.006, x + 0.026, 0.158, z + s * 0.01, dk(c, 0.6)); } g.box(0.034, 0.008, 0.008, x - 0.045, 0.052, z, dk(c, 0.7), false, -0.5); }
/** Pendu à une corde accrochée en `a` : les mains à la hauteur `y`, les jambes dans le vide ; `more` : ce qui pend avec lui */
function dangler(K: ModelKit, f: Lean, a: V3, y: number, ry: number, phase: number, draw: (S: ModelKit, g: Lean) => void) {
  const pv = f.w(...a), d = (q: Parts) => { const g = f.on(q, [0, 0, 0]); g.tube(a, [a[0], y - 0.02, a[2]], 0.0045, ROPE, false, 4); draw(still(K), g); }; if (K.fan) K.fan(d, pv, [Math.sin(ry + 0.6), 0, Math.cos(ry + 0.6)], 0.09, 0.32, phase); else d(f.p);
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), T = TENT4[v], SHEET = [0x8a9468, 0x7a8a94, 0xa08a68][v], PUMP = [0xf2b83a, 0xe8743a, 0x4a9ac0][v];
  for (const [x, z, r] of [[-0.7, 0.62, 0.2], [0.6, 0.62, 0.22], [0.1, 0.7, 0.2], [-0.3, -0.5, 0.24], [0.3, -0.5, 0.22], [0.8, 0.1, 0.18]]) dirt(f, x, z, r); for (let k = 0; k < 11; k++) tuft(f, -0.95 + H(k, 28) * 1.9, (k % 2 ? 0.82 : -0.97) + H(k, 29) * 0.14, k);
  // la tente qui s'envole, un bout en l'air ; la porte où l'infirmière s'accroche, l'échelle de corde
  tilted(f, TX, TY, TZ, 0, TILT, (g) => { const h = g.sub(0, 0, PI / 2); balloon(h, 6, T, 2, true);
    h.plate(0.17, 0.2, 0.004, 0, -0.12, 0.662, LIT, true); for (const s of [-1, 1]) h.box(0.02, 0.23, 0.02, s * 0.092, -0.13, 0.664, RED); h.box(0.2, 0.02, 0.02, 0, 0.09, 0.664, RED); h.box(0.24, 0.016, 0.1, 0, -0.146, 0.69, dk(T, 0.8));
    const n = folk(S, h, -0.03, 0.7, 0.2, 0x9ac0dc, { y: -0.13, skirt: WHITE, long: true, hair: 0x9a5a30, L: [-0.075, 0.03, 0.0], R: [0.06, 0.07, 0.03] }); n.shell('b', 0.036, 0.018, 0.016, 0, 0.05, 0.004, WHITE);
    // le sparadrap géant sur la fuite, à l'arrière du flanc
    for (const s of [-1, 1]) g.add(new THREE.BoxGeometry(0.2, 0.05, 0.008), -0.44, -0.03, 0.352, 0xe8b890, false, s * 0.7, 0.1); g.add(new THREE.BoxGeometry(0.045, 0.045, 0.01), -0.44, -0.03, 0.354, 0xf4d4b4, false, 0.7, 0.1); });
  { const a = aloft(0.68, -0.15, 0.03), g = f.sub(a[0] + 0.02, a[2]); for (const s of [-1, 1]) g.tube([0, a[1], s * 0.03], [0.02, 0.44, s * 0.03], 0.003, ROPE, false, 3); for (let k = 0; k < 9; k++) g.box(0.006, 0.006, 0.064, 0.018 - k * 0.002, 0.45 + k * 0.052, 0, C.wood); }
  // la pompe qui tourne toute seule, son cadran dans le rouge, le tuyau ; le préposé qui dort dessus
  { const g = f.sub(-0.72, 0.36, 0.35); g.box(0.32, 0.15, 0.19, 0, 0.045, 0, PUMP); g.box(0.325, 0.02, 0.195, 0, 0.06, 0, DARK); g.box(0.3, 0.012, 0.17, 0, 0.195, 0, dk(PUMP, 0.8)); for (const s of [-1, 1]) for (const d of [-0.1, 0.1]) g.add(new THREE.CylinderGeometry(0.038, 0.038, 0.026, 9).rotateX(PI / 2), d, 0.038, s * 0.1, DARK); for (let k = 0; k < 4; k++) g.plate(0.1, 0.01, 0.005, -0.07, 0.1 + k * 0.02, 0.096, DARK); g.tube([0.17, 0.09, 0], [0.27, 0.05, 0], 0.008, IRON, false, 4);
    lying(g, 0.0, 0.207, 0.0, 0, OLIVE, { hair: 0x8a5a30 }); g.box(0.045, 0.014, 0.045, -0.05, 0.25, 0, TEAM_A); g.tube([0.07, 0.23, 0.02], [0.1, 0.16, 0.1], 0.012, OLIVED, false, 4); g.box(0.022, 0.018, 0.04, 0.104, 0.142, 0.106, DARK);
    { const h = g.sub(0.09, 0.02); h.cyl(0.008, 0.008, 0.05, 5, 0.06, 0.2, -0.06, IRON); h.add(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 14).rotateX(PI / 2), 0.06, 0.31, -0.06, IRON); h.add(new THREE.CircleGeometry(0.058, 14), 0.06, 0.31, -0.043, 0xfffaec, true); h.add(new THREE.RingGeometry(0.038, 0.056, 6, 1, -0.35, 1.3), 0.06, 0.31, -0.041, 0xff4a3a, true); h.box(0.006, 0.05, 0.004, 0.06, 0.308, -0.039, DARK, false, -1.35); }
    const a = aloft(-0.6, -0.2, 0.08), c = g.w(-0.16, 0.1, -0.02), pts = new THREE.CatmullRomCurve3([new THREE.Vector3(c[0], c[1] - f.base, c[2]), new THREE.Vector3(-0.97, 0.12, 0.2), new THREE.Vector3(-0.95, 0.34, -0.12), new THREE.Vector3(...a)]).getPoints(9); for (let k = 0; k < 9; k++) f.tube(pts[k].toArray() as V3, pts[k + 1].toArray() as V3, 0.021, k % 2 ? 0x3a4048 : 0x4a525c, false, 6); }

  // les cordes : ceux qui s'y sont accrochés et ne touchent plus terre, la grappe humaine, les piquets arrachés
  dangler(K, f, aloft(-0.34, -0.24, 0.2), 0.56, 0.2, 0, (Q, g) => { const [x, , z] = aloft(-0.34, -0.24, 0.2); medic(Q, g, x, z, 0.4, { y: 0.31, L: [-0.012, 0.55, 0.012], R: [0.012, 0.52, 0.012], step: 0.03 }); medic(Q, g, x + 0.004, z + 0.01, 0.4, { y: 0.075, L: [-0.018, 0.32, 0.0], R: [0.018, 0.32, 0.0], step: -0.035 }); });
  dangler(K, f, aloft(0.1, -0.26, 0.2), 0.52, -0.3, 1.6, (Q, g) => { const [x, , z] = aloft(0.1, -0.26, 0.2); soldier(Q, g, x, z, -0.1, { y: 0.27, L: [-0.012, 0.51, 0.012], R: [0.07, 0.37, 0.03], step: 0.045 }); });
  dangler(K, f, aloft(0.5, -0.24, -0.18), 0.52, -0.3, 2.6, (Q, g) => { const [x, , z] = aloft(0.5, -0.24, -0.18); soldier(Q, g, x, z, 0.9, { y: 0.27, L: [-0.012, 0.51, 0.012], R: [0.012, 0.48, 0.012], step: 0.04 }); });
  { const a = aloft(0.36, -0.2, 0.27), b: V3 = [0.55, 0.142, 0.42]; f.tube(a, b, 0.0045, ROPE, false, 4); const g = f.sub(0.55, 0.42, -0.5); g.tube([0, 0.142, 0], [0.2, 0.142, 0], 0.0045, ROPE, false, 4); hauler(K, g, 0.03, 0, 1, OLIVE, 0, { legs: OLIVED, hat: 'cap', hatColor: OLIVED }); hauler(K, g, 0.19, 0, 1, WHITE, 0.3, { legs: OLIVED, hair: 0x8a5a30 }); }
  for (const [x, z, a] of [[-0.56, -0.02, 0.5], [0.2, 0.02, -0.4], [0.5, -0.85, 0.3], [-0.6, -0.9, 0.7]]) { f.box(0.012, 0.05, 0.012, x, 0.01, z, IRON, false, a); f.add(new THREE.CircleGeometry(0.03, 6).rotateX(-PI / 2), x, -0.004, z, 0x8a6a48); }
  // les malades n'ont pas bougé : le tapis de sol, celui qui bronze, celui qui lit, celui qui suit la tente à la jumelle
  f.box(0.94, 0.006, 0.42, -0.02, -0.007, 0.24, SHEET); for (const s of [-1, 1]) f.box(0.94, 0.005, 0.012, -0.02, 0, 0.24 + s * 0.2, dk(SHEET, 1.25));
  const bx = [-0.36, -0.14, 0.08, 0.3]; bx.forEach((x, k) => cot(f, x, 0.26, -PI / 2, 0, k === 1 || k === 0 ? [0x9ac0dc, KHAKI][k] : null, STEEL, { bandage: k === 1 }));
  { const g = f.sub(bx[0], 0.26, -PI / 2); g.box(0.012, 0.01, 0.034, -0.052, 0.081, 0, DARK); f.cyl(0.004, 0.004, 0.32, 4, bx[0] - 0.09, 0, 0.12, WHITE); for (let k = 0; k < 8; k++) f.add(new THREE.ConeGeometry(0.15, 0.055, 2, 1, true, (k * PI) / 4, PI / 4), bx[0] - 0.09, 0.33, 0.12, k % 2 ? WHITE : TEAM_A); }
  { const y = 0.05; folk(S, f, bx[2], 0.2, 0, 0x9ac0dc, { sit: true, y, legs: 0x9ac0dc, L: [-0.018, y + 0.08, 0.055], R: [0.018, y + 0.08, 0.055] }).box(0.05, 0.036, 0.006, 0, y + 0.075, 0.062, 0xe85a4a, false, 0, 0); f.shell('b', 0.07, 0.02, 0.1, bx[2], 0.048, 0.3, 0x9ac0dc); }
  { const y = 0.05, g = folk(S, f, bx[3], 0.24, PI - 0.5, 0xf0c8d0, { y, legs: 0xf0c8d0, L: [-0.018, y + 0.175, 0.035], R: [0.018, y + 0.175, 0.035] }); g.add(new THREE.BoxGeometry(0.034, 0.014, 0.04), 0, y + 0.165, 0.04, DARK, false, 0, -0.3); }
  for (const x of [-0.25, 0.19]) { f.cyl(0.004, 0.004, 0.26, 4, x, 0, 0.13, STEEL); f.box(0.05, 0.005, 0.005, x, 0.255, 0.13, STEEL); f.box(0.026, 0.04, 0.012, x + 0.02, 0.21, 0.13, 0xd8f0f0); for (const s of [-1, 1]) f.box(0.05, 0.005, 0.005, x, 0, 0.13, STEEL, false, 0, s * 0.8); }
  // le colonel a une idée : une épingle grande comme lui ; l'infirmière le retient par la veste
  { const x = 0.5, z = 0.1, y = 0.24; for (const s of [-1, 1]) for (const d of [-1, 1]) f.tube([x + s * 0.05, 0, z + d * 0.07], [x + s * 0.035, y, z + d * 0.016], 0.006, C.wood, false, 4); for (let k = 1; k < 4; k++) f.box(0.085, 0.008, 0.012, x, k * 0.06, z + 0.07 - k * 0.0135, C.wood); f.box(0.09, 0.012, 0.07, x, y, z, C.wood);
    soldier(K, f, x, z, PI + 0.75, { y: y + 0.012, body: 0x5a5a3c, beard: [0xe8e4da, 0.008, 0.044], L: [-0.03, y + 0.21, 0.04], R: [0.02, y + 0.24, 0.05], work: { s: 1, amp: 0.12, freq: 0.8, tool: (h, m) => { h.tube([m[0], m[1] - 0.06, m[2] - 0.02], [m[0], m[1] + 0.17, m[2] + 0.06], 0.0045, 0xdfe4ea, false, 4); h.ball(0.024, m[0], m[1] - 0.075, m[2] - 0.025, 0xe84a5a); } } });
    folk(S, f, x + 0.1, z + 0.14, PI + 0.5, WHITE, { skirt: 0x9ac0dc, long: true, hair: 0x4a3426, L: [-0.03, 0.19, 0.055], R: [0.02, 0.2, 0.055] }); }
  // la jeep de la croix rouge, soulevée par l'arrière ; son chauffeur court derrière
  { tilted(f, 0.92, 0, -0.5, -0.12, -0.62, (g) => { const j = jeep(g, -0.17, 0, PI / 2, OLIVE); for (const s of [-1, 1]) { const h = j.sub(s * 0.077, 0.08, (s * PI) / 2); h.plate(0.05, 0.05, 0.004, 0, 0.045, 0, WHITE); cross(h, 0, 0.07, 0.004, 0.038, RED); } }); f.tube(aloft(0.4, -0.25, 0), [0.63, 0.235, -0.46], 0.0045, ROPE, false, 4); f.box(0.09, 0.016, 0.05, 0.94, 0, -0.42, C.darkwood, false, 0, 0.5); }
  // le sergent hurle dans son porte-voix, un soldat arrive avec un filet à papillons ; deux pigeons ont adopté le dirigeable
  { const g = soldier(K, f, 0.14, 0.6, PI + 0.1, { L: [-0.03, 0.16, 0.06], R: [0.075, 0.17, 0.05], beard: [0x4a2a18, 0.008, 0.034], work: { s: 1, amp: 0.4, freq: 1 } }); g.add(new THREE.CylinderGeometry(0.03, 0.01, 0.07, 7, 1, true).rotateX(PI / 2 - 0.35), 0, 0.166, 0.07, WHITE); g.add(new THREE.CylinderGeometry(0.029, 0.009, 0.069, 7, 1, true).scale(-1, 1, 1).rotateX(PI / 2 - 0.35), 0, 0.166, 0.071, RED); }
  { const g = soldier(S, f, 0.84, 0.16, -1.9, { step: 0.045, L: [-0.02, 0.17, 0.05], R: [0.03, 0.14, 0.05] }); g.tube([0.04, 0.1, 0.02], [-0.04, 0.26, 0.12], 0.005, C.wood, false, 4); g.add(new THREE.TorusGeometry(0.05, 0.004, 3, 10).rotateY(0.5), -0.06, 0.31, 0.14, IRON); g.add(new THREE.ConeGeometry(0.048, 0.12, 7, 1, true).rotateX(-PI / 2).rotateY(0.5), -0.09, 0.3, 0.085, WHITE); }
  for (const [x, c] of [[-0.3, 0x9aa2b4], [-0.18, 0xd8d4cc]]) { const a = aloft(x, 0.285, 0), g = up(f, a[1]).sub(a[0], a[2], 0.6 + x * 6, 1.25); g.ball(0.024, 0, 0.026, 0, c, false, 0.8, 0.8, 1.35); g.ball(0.014, 0, 0.052, 0.024, dk(c, 0.8)); g.box(0.005, 0.005, 0.014, 0, 0.048, 0.04, GOLD); }
  { const g = f.sub(-0.34, -0.12, 0.5); hound4(g, -0.09, 0.05); }
  // derrière : l'herbe jaunie où était la tente, et ceux qui courent avec un matelas, le nez en l'air ; les autres matelas
  for (const [w, d, x, z] of [[1.0, 0.02, -0.12, -0.72], [1.0, 0.02, -0.12, -0.16], [0.02, 0.56, -0.61, -0.44], [0.02, 0.56, 0.37, -0.44]]) mark(f, x, z, w, d, 0xc8b878, -0.004);
  { const g = f.sub(-0.12, -0.74, 0.25); g.shell('', 0.34, 0.03, 0.14, 0, 0.115, 0, 0x9ac0dc); for (let k = 0; k < 4; k++) g.shell('fb', 0.012, 0.031, 0.141, -0.12 + k * 0.08, 0.1155, 0, WHITE); medic(S, g, -0.22, 0, PI / 2, { step: 0.035, L: [-0.045, 0.12, 0.055], R: [0.045, 0.12, 0.055] }); soldier(S, g, 0.22, 0, PI / 2, { step: -0.035, L: [-0.05, 0.12, -0.05], R: [0.05, 0.12, -0.05] }); }
  for (let k = 0; k < 5; k++) { f.box(0.28, 0.03, 0.14, 0.42 + (k % 2) * 0.014, k * 0.031, -0.86, [0x9ac0dc, WHITE, KHAKI][k % 3], false, 0, (k % 3 - 1) * 0.05); }
  // devant : la borne à la croix, les caisses de pansements, les sacs de sable, le mât, les projecteurs
  mast(f, -0.9, 0.86, 0.86); { const g = f.sub(-0.42, 0.78, 0.2); for (const s of [-1, 1]) g.box(0.012, 0.2, 0.012, s * 0.08, 0, 0, C.darkwood); g.box(0.2, 0.13, 0.012, 0, 0.13, 0.004, WHITE); cross(g, 0, 0.195, 0.011, 0.095, RED); }
  for (const [x, z, y, r] of [[-0.14, 0.76, 0, 0.1], [0.02, 0.78, 0, -0.2], [-0.07, 0.77, 0.08, 0.3]]) { const g = up(f, y).sub(x, z, r); g.box(0.13, 0.08, 0.1, 0, 0, 0, 0x7a8a58); g.plate(0.05, 0.05, 0.003, 0, 0.015, 0.051, WHITE); cross(g, 0, 0.04, 0.053, 0.036, RED); }
  for (let k = 0; k < 7; k++) f.add(new THREE.CylinderGeometry(0.026, 0.026, 0.1, 6).rotateZ(PI / 2), 0.5 + (k % 4) * 0.105 + (k > 3 ? 0.05 : 0), 0.022 + (k > 3 ? 0.04 : 0), 0.84, dk(KHAKI, 0.92 + (k % 3) * 0.07));
  for (const [x, z] of [[-0.93, -0.3], [0.93, 0.62], [0.24, 0.62]]) lampPost(f, x, z, 0.34, OLIVED); tree(f, -0.88, -0.78, 0.85);
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), T = TENT4[v], SHEET = [0x8a9468, 0x7a8a94, 0xa08a68][v], PUMP = [0xf2b83a, 0xe8743a, 0x4a9ac0][v];
  tilted(f, TX, TY, TZ, 0, TILT, (g) => { const h = g.sub(0, 0, PI / 2); balloon(h, 7, T, 1, false); h.plate(0.17, 0.2, 0.004, 0, -0.12, 0.664, LIT, true); g.box(0.1, 0.1, 0.01, 0.42, -0.02, 0.356, LIT, true); });
  { const g = f.sub(-0.72, 0.36, 0.35); g.box(0.32, 0.2, 0.19, 0, 0, 0, PUMP); g.box(0.2, 0.05, 0.07, 0, 0.2, 0, OLIVE); g.box(0.12, 0.12, 0.03, 0.15, 0.25, -0.04, 0xfffaec, true); } const a = aloft(-0.6, -0.2, 0.08); f.tube([-0.88, 0.12, 0.36], [-0.95, 0.32, -0.08], 0.022, 0x3a4048, false, 4); f.tube([-0.95, 0.32, -0.08], a, 0.022, 0x3a4048, false, 4);
  f.box(0.94, 0.006, 0.42, -0.02, -0.007, 0.24, SHEET); [-0.36, -0.14, 0.08, 0.3].forEach((x, k) => f.box(0.09, 0.06, 0.22, x, 0, 0.26, k < 2 ? [0x9ac0dc, KHAKI][k] : WHITE)); f.add(new THREE.ConeGeometry(0.15, 0.055, 8, 1, true), -0.45, 0.33, 0.12, TEAM_A);
  for (const [x, y, z] of [aloft(-0.34, -0.24, 0.2), aloft(0.1, -0.26, 0.2)]) { f.box(0.008, y - 0.45, 0.008, x, 0.45, z, ROPE); blob(f, x, z, 0.32, OLIVE); } f.box(0.09, 0.24, 0.12, 0.5, 0, 0.1, C.wood); blob(f, 0.5, 0.1, 0.25, 0x5a5a3c); blob(f, 0.6, 0.24, 0.05, 0x9ac0dc); blob(f, 0.6, 0.45, 0.05, OLIVE); blob(f, 0.76, 0.52, 0.05, WHITE); blob(f, 0.08, 0.2, 0.05, 0x9ac0dc); blob(f, 0.3, 0.24, 0.07, 0xf0c8d0);
  tilted(f, 0.92, 0, -0.5, -0.12, -0.62, (g) => { g.box(0.3, 0.09, 0.15, -0.17, 0.03, 0, OLIVE); g.box(0.06, 0.05, 0.13, -0.24, 0.12, 0, KHAKI); });
  f.box(0.012, 0.86, 0.012, -0.9, 0, 0.86, 0xe4e2da); f.box(0.24, 0.14, 0.006, -0.775, 0.73, 0.86, TEAM_FLAG); f.box(0.2, 0.13, 0.02, -0.42, 0.13, 0.78, WHITE, false, 0, 0.2); f.box(0.28, 0.1, 0.1, -0.06, 0, 0.77, 0x7a8a58); f.box(0.42, 0.07, 0.05, 0.68, 0, 0.84, KHAKI); f.box(0.03, 0.14, 0.03, -0.88, 0, -0.78, C.darkwood); f.ball(0.1, -0.88, 0.21, -0.78, 0x6a9a48);
}

// ---------- Âge futuriste : la machine à laver ----------

const MUD = 0x7a5636, FOAM = 0xf4fbff, MW = 0.92, MH = 0.9, MD = 0.6, DR = 0.285, DY = 0.41;
/** La façade percée de sa grande porte ronde */
const facade = (seg: number) => { const s = new THREE.Shape([[-MW / 2, 0], [MW / 2, 0], [MW / 2, MH], [-MW / 2, MH]].map(([a, b]) => new THREE.Vector2(a, b))), h = new THREE.Path(); h.absarc(0, DY, DR, 0, PI * 2, true); s.holes.push(h); return new THREE.ShapeGeometry(s, seg); };
/** Mousse : des boules blanches en tas */
function foam(f: Lean, x: number, y: number, z: number, w: number, d: number, n: number, r: number, seed: number) { for (let k = 0; k < n; k++) f.ball(r * (0.6 + H(k, seed) * 0.6), x + (H(k, seed + 1) - 0.5) * w, y + H(k, seed + 2) * r * 0.5, z + (H(k, seed + 3) - 0.5) * d, k % 4 ? FOAM : 0xd4eefc, false, 1, 0.85, 1); }
/** Soldat crotté, des pieds à la tête */
const muddy = (K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO & { body?: number; beret?: boolean } = {}) => { const g = trooper(K, f, x, z, ry, { body: MUD, legs: dk(MUD, 0.8), hair: dk(MUD, 0.7), beret: false, ...o }), y = (o.y ?? 0) + 0.07; g.box(0.03, 0.02, 0.006, -0.01, y + 0.045, 0.018, dk(MUD, 0.7)); g.box(0.035, 0.012, 0.035, 0, y + 0.098, 0.002, dk(MUD, 0.75)); return g; };
/** Robot infirmier : la cloche blanche, son anneau de lumière, le visage rond, la coiffe à la croix ; rend son repère */
export function droid(f: Lean, x: number, z: number, ry: number, T: (typeof TOWN5)[0], y: number): Lean {
  const g = up(f, y).sub(x, z, ry); g.cup(0.045, 0.058, 0.1, 8, 0, 0.014, 0, T.hull); g.wall(0.059, 0.059, 0.012, 8, 0, 0.022, 0, T.neon, 'neon'); g.ball(0.052, 0, 0.155, 0, T.hull, false, 1, 0.85, 1, 1); g.add(new THREE.CircleGeometry(0.036, 10).scale(1.15, 0.8, 1), 0, 0.152, 0.05, DARK);
  for (const s of [-1, 1]) g.box(0.01, 0.018, 0.004, s * 0.015, 0.144, 0.052, T.neon, 'neon'); g.box(0.044, 0.022, 0.03, 0, 0.192, 0, WHITE); g.plate(0.02, 0.006, 0.003, 0, 0.2, 0.015, RED); g.plate(0.006, 0.018, 0.003, 0, 0.194, 0.015, RED); return g;
}
/** Le tapis roulant : du sol (devant, à gauche) au sommet de la machine */
const BX = -0.83, B0: V3 = [BX, 0.05, 0.8], B1: V3 = [BX, 0.98, -0.2];
function belt(f: Lean, hull: number, far: boolean) {
  const L = Math.hypot(B1[1] - B0[1], B1[2] - B0[2]), a = Math.atan2(B1[1] - B0[1], B0[2] - B1[2]), y = (B0[1] + B1[1]) / 2, z = (B0[2] + B1[2]) / 2;
  f.add(new THREE.BoxGeometry(0.15, 0.03, L), BX, y, z, DARK, false, 0, a); for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.016, 0.07, L), BX + s * 0.083, y + 0.012, z, hull, false, 0, a); if (far) return;
  for (let k = 0; k < 13; k++) { const t = (k + 0.5) / 13; f.add(new THREE.BoxGeometry(0.146, 0.01, 0.014), BX, B0[1] + (B1[1] - B0[1]) * t + 0.022, B0[2] + (B1[2] - B0[2]) * t, 0x5a626c, false, 0, a); }
}
function washer(f: Lean, T: (typeof TOWN5)[0], seg: number, far: boolean) {
  const m = f.sub(-0.24, -0.42), z = MD / 2; m.shell('f', MW, MH, MD, 0, 0.02, 0, T.hull); m.add(facade(seg), 0, 0.02, z, T.hull); m.box(MW + 0.03, 0.035, MD + 0.03, 0, MH + 0.02, 0, dk(T.hull, 1.04)); m.box(MW - 0.04, 0.022, MD - 0.04, 0, 0, 0, T.joint);
  m.add(new THREE.TorusGeometry(DR + 0.012, 0.03, far ? 3 : 6, seg * 2), 0, DY + 0.02, z + 0.006, STEEL); m.add(new THREE.TorusGeometry(DR + 0.046, 0.009, 3, seg * 2), 0, DY + 0.02, z + 0.006, T.neon, 'neon');
  // le tambour, vu par la porte : la paroi, le fond, l'eau du bas
  m.add(new THREE.CylinderGeometry(DR, DR * 0.96, 0.34, seg, 1, true).scale(-1, 1, 1).rotateX(PI / 2), 0, DY + 0.02, z - 0.17, 0xaeb8c2); m.add(new THREE.CircleGeometry(DR * 0.97, seg), 0, DY + 0.02, z - 0.335, 0x8fcbe2, 'neon');
  { const s = new THREE.Shape(); const a = 0.42; s.absarc(0, 0, DR * 0.985, PI + a, PI * 2 - a, false); m.add(new THREE.ShapeGeometry(s, 5), 0, DY + 0.02, z - 0.05, 0x6ac0e8); }
  // le bandeau : la croix de lumière, l'écran, le gros bouton, le tiroir à lessive
  m.plate(MW - 0.06, 0.13, 0.006, 0, 0.77, z, T.joint); m.plate(0.09, 0.028, 0.008, -0.34, 0.821, z + 0.002, 0xff5a5a, 'neon'); m.plate(0.028, 0.09, 0.008, -0.34, 0.79, z + 0.002, 0xff5a5a, 'neon'); m.plate(0.2, 0.075, 0.006, 0.0, 0.8, z + 0.002, 0x1c2c3c); m.add(new THREE.CylinderGeometry(0.045, 0.05, 0.03, far ? 8 : 12).rotateX(PI / 2), 0.24, 0.836, z + 0.016, STEEL);
  return m;
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), S = still(K), T = TOWN5[v], z = MD / 2;
  f.box(1.86, 0.006, 0.86, 0, -0.009, 0.5, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.92, T.neon, 'neon'); for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) mark(f, x, 0.5, 0.005, 0.84, dk(T.ground, 0.88), -0.002); for (const q of [0.3, 0.6]) mark(f, 0, q, 1.84, 0.005, dk(T.ground, 0.88), -0.002);
  const m = washer(f, T, 12, false);
  // les soldats qui tournent dans le tambour avec la mousse
  { const c = m.w(0, DY + 0.02, z - 0.16), g = m.on(K.turn(c, [0, 0, 1], -0.09), c); for (let k = 0; k < 3; k++) { const a = (k * PI * 2) / 3, q = new Parts(), h = new Lean(q, 0, 0, 0, 1, 0); trooper(S, h, 0, 0, 0, { y: -DR + 0.012, beret: k === 1, body: [SUIT, MUD, SUIT][k], legs: [SUITS, dk(MUD, 0.8), SUITS][k], L: [-0.07, -DR + 0.18, 0.02], R: [0.07, -DR + 0.2, 0.0] }); for (const b of q.body) { b.rotateZ(a); g.p.body.push(b); } } for (let k = 0; k < 12; k++) { const a = k * 0.52 + 0.2, r = DR * 0.84; g.ball(0.026 + H(k, 33) * 0.02, Math.cos(a) * r, DY + 0.02 + Math.sin(a) * r, z - 0.16 + (k % 2) * 0.1, k % 3 ? FOAM : 0xc4e8fa); } }
  // la poignée, l'écran (le programme « très sale »), les boutons, les aérations du flanc, la prise d'eau ; l'écoutille du dessus
  m.box(0.03, 0.12, 0.04, DR + 0.075, DY - 0.04, z + 0.02, STEEL); { const w = [0.03, 0.055, 0.02, 0.06, 0.035, 0.05]; w.forEach((h, k) => m.plate(0.016, h, 0.004, -0.07 + k * 0.028, 0.807, z + 0.006, T.neon, 'neon')); } m.box(0.008, 0.045, 0.006, 0.247, 0.832, z + 0.03, RED, false, -0.6); for (let k = 0; k < 6; k++) { const a = k * 0.62 - 1.55; m.plate(0.01, 0.01, 0.004, 0.24 + Math.sin(a) * 0.066, 0.832 + Math.cos(a) * 0.05, z + 0.006, k < 5 ? LIT : 0xff5a5a, 'neon'); } for (let k = 0; k < 3; k++) m.add(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 7).rotateX(PI / 2), 0.35 + (k % 2) * 0.04, 0.81 + (k >> 1) * 0.045, z + 0.01, [0xf2c84b, RED, T.neon][k]);
  { const r = m.sub(MW / 2, 0, PI / 2); for (let k = 0; k < 5; k++) r.plate(0.3, 0.014, 0.006, 0, 0.16 + k * 0.035, 0, T.joint); r.plate(0.24, 0.24, 0.006, 0, 0.46, 0, 0xf6f8f8); cross(r, 0, 0.58, 0.004, 0.19, 0xe0443c); const b = m.sub(0, -MD / 2, PI); for (const s of [-1, 1]) { b.tube([s * 0.2, 0.6, 0.0], [s * 0.2, 0.55, 0.06], 0.02, s > 0 ? RED : 0x4a8ad8, false, 6); b.tube([s * 0.2, 0.55, 0.06], [s * 0.24, 0, 0.08], 0.02, dk(T.hull, 0.7), false, 6); } b.plate(0.4, 0.2, 0.008, 0, 0.18, 0, T.joint); for (let k = 0; k < 5; k++) b.plate(0.34, 0.012, 0.01, 0, 0.2 + k * 0.034, 0.004, dk(T.hull, 0.8)); }
  { const y = MH + 0.055; m.wall(0.13, 0.09, 0.09, 10, -0.28, y, 0.0, T.joint); m.cyl(0.115, 0.115, 0.004, 10, -0.28, y + 0.055, 0.0, 0xbfe8f8, true); m.wall(0.132, 0.132, 0.01, 10, -0.28, y + 0.08, 0, T.neon, 'neon'); f.box(0.24, 0.02, 0.16, -0.72, 0.975, -0.26, T.hull); foam(m, -0.28, y + 0.075, 0.0, 0.16, 0.16, 8, 0.04, 34); K.smoke(m.X(-0.28, 0), y + 0.16, m.Z(-0.28, 0), 0);
    // le robot infirmier et son bidon de vitamines, au bord du tiroir ; la lampe qui clignote, la sirène
    const g = droid(m, 0.04, 0.16, 0.6, T, y); for (const q of [-1, 1]) g.tube([q * 0.05, 0.1, 0], [q * 0.035, 0.12, 0.09], 0.01, T.joint, false, 4); g.add(new THREE.BoxGeometry(0.08, 0.1, 0.05), 0, 0.14, 0.12, 0xf2a03a, false, 0, 0.9); g.add(new THREE.BoxGeometry(0.03, 0.03, 0.03), 0, 0.11, 0.18, WHITE, false, 0, 0.9);
    m.cyl(0.012, 0.016, 0.16, 5, 0.36, y, -0.18, STEEL); m.ball(0.022, 0.36, y + 0.18, -0.18, 0xff5a4a, 'neon'); mast(f, 0.68, -0.88, 0.9); }

  // le tapis roulant et ses soldats crottés, les mouches qui les suivent ; le dernier dans sa flaque
  belt(f, T.hull, false); for (const t of [0.35, 0.65, 0.95]) { const zz = B0[2] + (B1[2] - B0[2]) * t, y = B0[1] + (B1[1] - B0[1]) * t; f.box(0.02, y - 0.02, 0.02, BX - 0.083, 0, zz, T.joint); f.box(0.02, y - 0.02, 0.02, BX + 0.083, 0, zz, T.joint); } for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(0.004, 0.012, 1.36), BX + s * 0.093, 0.525, 0.3, T.neon, 'neon', 0, 0.749);
  [0.14, 0.4, 0.66, 0.9].forEach((t, k) => muddy(S, f, BX + (k % 2 ? 0.02 : -0.02), B0[2] + (B1[2] - B0[2]) * t, k === 1 ? 0.5 : PI, { y: B0[1] + (B1[1] - B0[1]) * t + 0.026, step: 0.018, ...(k === 1 ? { R: [0.06, 0.62, 0.02] as V3 } : k === 3 ? { L: [-0.06, 1.12, 0.03] as V3, R: [0.06, 1.12, 0.03] as V3 } : {}) }));
  f.add(new THREE.CircleGeometry(0.12, 9).rotateX(-PI / 2).scale(1.2, 1, 0.9), -0.56, -0.001, 0.76, dk(MUD, 0.85)); muddy(K, f, -0.56, 0.76, -0.5, { L: [-0.05, 0.1, 0.03], R: [0.04, 0.19, 0.03], work: { s: 1, amp: 0.4, freq: 0.9 } }); for (let k = 0; k < 4; k++) f.box(0.007, 0.007, 0.007, -0.6 + k * 0.03, 0.25 + H(k, 35) * 0.06, 0.74 + H(k, 36) * 0.06, DARK); for (let k = 0; k < 5; k++) mark(f, -0.9 + k * 0.02, 0.92 - k * 0.001, 0.02, 0.012, MUD, -0.001);
  // la mousse qui déborde de la porte, le canard, celui qui en sort tout neuf
  foam(f, -0.26, 0.012, 0.0, 0.5, 0.18, 13, 0.055, 37); foam(f, -0.2, 0.01, 0.14, 0.3, 0.14, 7, 0.036, 38); { const g = f.sub(-0.12, 0.2, 0.6); g.ball(0.03, 0, 0.026, 0, 0xf6cc3a, false, 0.9, 0.75, 1.2); g.ball(0.019, 0, 0.058, 0.018, 0xf6cc3a); g.box(0.016, 0.006, 0.016, 0, 0.052, 0.038, 0xf28a3a); }

  // le fil à linge : quatre soldats propres, pendus par les épaules, qui se balancent au vent
  const A: V3 = [0.3, 0.5, 0.36], B: V3 = [0.92, 0.5, -0.2], ry = Math.atan2(B[0] - A[0], B[2] - A[2]) - PI / 2; for (const q of [A, B]) { f.cyl(0.012, 0.016, 0.52, 6, q[0], 0, q[2], T.hull); f.ball(0.02, q[0], 0.53, q[2], T.neon, 'neon'); f.cyl(0.04, 0.045, 0.014, 8, q[0], 0, q[2], T.joint); } f.tube(A, B, 0.004, 0xf4f4f0, false, 4);
  for (let k = 0; k < 4; k++) { const t = 0.15 + k * 0.235, x = A[0] + (B[0] - A[0]) * t, zz = A[2] + (B[2] - A[2]) * t, pink = k === 2, draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]), n = trooper(S, g, x, zz, ry, { y: 0.31, body: pink ? 0xf49ac0 : SUIT, legs: pink ? 0xf0b0cc : SUITS, beret: k !== 1, ...(k === 1 ? { R: [0.075, 0.49, 0.03] as V3 } : k === 3 ? { L: [-0.012, 0.42, 0.04] as V3, R: [0.012, 0.41, 0.04] as V3 } : {}) }); for (const s of [-1, 1]) { n.box(0.01, 0.046, 0.012, s * 0.03, 0.448, 0, 0xf2c23a); } }; if (K.fan) K.fan(draw, f.w(x, 0.5, zz), [Math.cos(ry), 0, -Math.sin(ry)], 0.17, 0.42, k * 1.3); else draw(p); }
  for (const t of [0.15, 0.385, 0.62, 0.855]) f.add(new THREE.CircleGeometry(0.05, 7).rotateX(-PI / 2).scale(1.3, 1, 0.8), A[0] + (B[0] - A[0]) * t, 0, A[2] + (B[2] - A[2]) * t, 0x8ac8e0);
  // celui qui a rétréci au lavage, son béret trop grand ; le robot qui n'y est pour rien, la notice à la main
  { const g = f.sub(0.2, 0.68, 0.25, 0.55); trooper(K, g, 0, 0, 0, { beret: false, L: [-0.05, 0.12, 0.03], R: [0.06, 0.22, 0.02], work: { s: 1, amp: 0.5, freq: 1.3 } }); g.shell('b', 0.075, 0.024, 0.075, 0.008, 0.166, 0, TEAM_A, false, -0.16); trooper(S, f, 0.36, 0.74, -1.0, { L: [-0.03, 0.09, 0.05], R: [0.012, 0.15, 0.035] }); trooper(S, f, 0.06, 0.8, 1.7, { L: [-0.05, 0.1, 0.02], R: [0.045, 0.06, 0.06] });
    const r = droid(f, 0.46, 0.5, -0.35, T, 0); for (const q of [-1, 1]) r.tube([q * 0.05, 0.1, 0], [q * 0.095, 0.14, 0.02], 0.009, T.joint, false, 4); r.box(0.05, 0.036, 0.004, 0.1, 0.13, 0.03, WHITE); }
  // celui qui étend : sa corbeille de pinces, une chaussette rouge oubliée au bout du fil ; les bulles qui s'envolent
  { const x = 0.82, zz = 0.12, r = droid(f, x, zz, ry + PI + 0.2, T, 0); r.tube([0.05, 0.1, 0], [0.06, 0.19, 0.05], 0.009, T.joint, false, 4); r.tube([-0.05, 0.1, 0], [-0.06, 0.09, 0.06], 0.009, T.joint, false, 4); r.box(0.016, 0.05, 0.004, 0.06, 0.18, 0.06, 0xf2c23a); r.cup(0.034, 0.026, 0.03, 7, -0.06, 0.055, 0.08, 0xb0885a); for (let k = 0; k < 3; k++) r.box(0.008, 0.028, 0.006, -0.07 + k * 0.01, 0.075, 0.08, 0xf2c23a, false, 0.3 * (k - 1)); }
  for (let k = 0; k < 4; k++) { const x = -0.44 + k * 0.17, zz = 0.12 + (k % 2) * 0.16, y = 0.36 + (k * 5 % 4) * 0.12, d = (q: Parts) => f.on(q, [0, 0, 0]).ball(0.03 + (k % 2) * 0.012, x, y, zz, [0xd4f2ff, 0xf0d8ff][k % 2], false, 1, 1, 1, 1); if (K.fan) K.fan(d, f.w(x, y - 0.3, zz), [0, 0, 1], 0.12, 0.13 + k * 0.02, k * 2, 0.07); else d(p); }
  // le paquet de lessive géant, la corbeille de bérets propres, l'arbre, les bornes
  { const g = up(f, MH + 0.055).sub(0.02, -0.52, 0.12, 0.82); g.box(0.3, 0.42, 0.16, 0, 0, 0, [0x3a8ad8, 0xe8743a, 0x4aa868][v]); g.plate(0.302, 0.1, 0.006, 0, 0.02, 0.08, WHITE); g.add(new THREE.CircleGeometry(0.105, 14), 0, 0.255, 0.083, 0xffd84a); g.add(new THREE.CircleGeometry(0.08, 12), 0, 0.255, 0.086, WHITE); cross(g, 0, 0.255, 0.088, 0.1, RED); g.add(new THREE.BoxGeometry(0.12, 0.006, 0.16), -0.09, 0.45, 0, WHITE, false, 0.9); foam(g, 0.07, 0.42, 0, 0.1, 0.1, 5, 0.03, 39); }
  { const g = f.sub(0.84, 0.66, 0.2); g.cup(0.085, 0.065, 0.07, 9, 0, 0, 0, T.hull); for (let k = 0; k < 5; k++) g.shell('b', 0.05, 0.014, 0.05, (k % 3 - 1) * 0.04, 0.062 + (k % 2) * 0.012, (k > 2 ? 0.03 : -0.015), TEAM_A, false, 0.2 * (k % 3 - 1)); }
  for (const [x, zz] of [[0.92, 0.36], [-0.32, 0.84]]) { f.cyl(0.018, 0.024, 0.2, 7, x, 0, zz, T.hull); f.wall(0.019, 0.019, 0.03, 7, x, 0.15, zz, T.neon, 'neon'); f.ball(0.022, x, 0.2, zz, T.joint, false, 1, 0.5, 1); } tree(f, 0.88, -0.62, 0.75, 0x7ab868); for (let k = 0; k < 5; k++) tuft(f, -0.9 + H(k, 40) * 1.4, -0.95 + H(k, 42) * 0.1, k);
}
const SUITS = 0x5a6450;
function far5(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN5[v]; f.box(1.86, 0.006, 0.86, 0, -0.009, 0.5, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.92, T.neon, 'neon');
  const m = washer(f, T, 7, true), y = MH + 0.055; m.sub(MW / 2, 0, PI / 2).plate(0.24, 0.24, 0.006, 0, 0.46, 0, 0xf6f8f8); cross(m.sub(MW / 2, 0, PI / 2), 0, 0.58, 0.004, 0.19, 0xe0443c); m.cup(0.13, 0.09, 0.09, 7, -0.28, y, 0, T.joint); m.box(0.1, 0.17, 0.1, 0.04, y, 0.16, T.hull); f.box(0.014, 0.9, 0.014, 0.68, 0, -0.88, 0xe4e2da); f.box(0.24, 0.14, 0.006, 0.807, 0.77, -0.88, TEAM_FLAG);
  belt(f, T.hull, true); for (const t of [0.14, 0.4, 0.66, 0.9]) blob(f, BX, B0[2] + (B1[2] - B0[2]) * t, B0[1] + (B1[1] - B0[1]) * t + 0.05, MUD); blob(f, -0.56, 0.76, 0.05, MUD);
  f.box(0.5, 0.06, 0.2, -0.24, 0, 0.03, FOAM); const A: V3 = [0.3, 0.5, 0.36], B: V3 = [0.92, 0.5, -0.2], g = f.sub((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, Math.atan2(B[0] - A[0], B[2] - A[2]) - PI / 2); g.box(0.84, 0.01, 0.01, 0, 0.5, 0, WHITE); for (const s of [-1, 1]) g.box(0.026, 0.54, 0.026, s * 0.418, 0, 0, T.hull); for (let k = 0; k < 4; k++) { const x = 0.292 - k * 0.196; g.box(0.05, 0.08, 0.04, x, 0.31, 0, k === 2 ? 0xf0b0cc : SUITS); blob(g, x, 0, 0.375, k === 2 ? 0xf49ac0 : SUIT); }
  { const h = up(f, MH + 0.055).sub(0.02, -0.52, 0.12, 0.82); h.box(0.3, 0.42, 0.16, 0, 0, 0, [0x3a8ad8, 0xe8743a, 0x4aa868][v]); h.plate(0.19, 0.19, 0.008, 0, 0.16, 0.08, WHITE); cross(h, 0, 0.255, 0.086, 0.1, RED); } for (const [x, z] of [[0.36, 0.74], [0.06, 0.8]]) blob(f, x, z, 0.05, SUIT); for (const [x, z] of [[0.46, 0.5], [0.82, 0.12]]) f.box(0.09, 0.19, 0.09, x, 0, z, T.hull); f.box(0.03, 0.12, 0.03, 0.88, 0, -0.62, C.darkwood); f.ball(0.09, 0.88, 0.18, -0.62, 0x7ab868);
}

/** L'infirmerie de campagne, âges 2 à 5, et sa version de loin si le kit la prend */
export function infirmaryModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3, a = Math.max(2, Math.min(5, age)) - 2;
  [age2, age3, age4, age5][a](p, K, vv);
  if (K.far) [far2, far3, far4, far5][a](K.far(), vv);
}
