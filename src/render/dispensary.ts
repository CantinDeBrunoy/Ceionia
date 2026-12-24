import * as THREE from 'three';
import { Parts } from './parts';
import type { ModelKit, V3 } from './frame';
import { Lean, H, ROPE, IRON, dk, garland, ladder, parasol } from './maquette';
import { folk, type FolkO } from './barber';
import { cobbles, mark } from './police';
import { ground, tilted, tufts } from './stable';
import { cross, still } from './health';
import { up } from './fire';
import { facet, hen, soup } from './models/mahina/pieces';
import { ally, bob, dress, farWing, pupil } from './commonschool';
import { allyWing, hipRoof, lamp, pal, tree, twoFlags, type ConcessionKit } from './models/concession';
import type { People } from '../world/archipelago';

/**
 * Le dispensaire (2 × 2) façon maquette (lot 9c, 24 déc. 2026), âges 3 à 5, de -1 à 1, façade vers +z. Ce n'est pas un hôpital :
 * c'est un départ. Des réserves, des brancards et des médecins des deux peuples, prêts à partir au premier malheur. Trop prêts :
 * la charrette où l'on a tout mis, au cas où ; l'arrêt au stand du camion ; et les secours du Futur, arrivés avant l'accident
 */
const PI = Math.PI, WHITE = 0xf6f4ee, RED = 0xd8302a, OURS = 0x3a5a9a, WOOD = 0xa9744a, NIGHT = 0xffdca0, STEEL = 0xb8bec6;

/** Un secouriste : des nôtres (blouse blanche, casquette bleue) ou des leurs (leur robe, un tablier), la croix sur la poitrine */
function medic(K: ModelKit, f: Lean, x: number, z: number, ry: number, mine: boolean, people: People, age: number, o: FolkO = {}): Lean {
  const y = o.y ?? 0, g = mine ? folk(K, f, x, z, ry, WHITE, { legs: OURS, hat: 'cap', hatColor: OURS, ...o, L: o.L && [o.L[0], o.L[1] + y, o.L[2]], R: o.R && [o.R[0], o.R[1] + y, o.R[2]] }) : ally(K, f, x, z, ry, people, age, { apron: WHITE, ...o });
  cross(g, 0, y + (o.sit ? 0.05 : 0.106), mine ? 0.018 : 0.0225, 0.024, RED); return g;
}
/** Une caisse à croix, liseré de fer */
function crate(g: Lean, x: number, y: number, z: number, w: number, h: number, d: number, c: number, sign = true) { g.shell('', w, h, d, x, y, z, c); g.plate(w * 1.01, 0.012, 0.004, x, y + h - 0.018, z + d / 2, dk(c, 0.72)); g.plate(w * 1.01, 0.012, 0.004, x, y + 0.006, z + d / 2, dk(c, 0.72)); if (sign) cross(g, x, y + h / 2, z + d / 2 + 0.002, Math.min(w, h) * 0.5, RED); }
/** Une sacoche de médecin, sa poignée, son fermoir */
function satchel(g: Lean, x: number, y: number, z: number, ry: number, c: number, s = 1) { const h = up(g, y).sub(x, z, ry, s); h.shell('', 0.1, 0.05, 0.05, 0, 0, 0, c); h.shell('b', 0.1, 0.014, 0.026, 0, 0.05, 0, dk(c, 0.8)); h.add(new THREE.TorusGeometry(0.02, 0.004, 3, 5, PI), 0, 0.062, 0, dk(c, 0.55)); cross(h, 0, 0.026, 0.026, 0.028, WHITE); }
/** Un brancard : deux perches, la toile ; `c` : la toile */
function litter(g: Lean, x: number, y: number, z: number, ry: number, c: number) { const h = up(g, y).sub(x, z, ry); for (const s of [-1, 1]) h.tube([-0.2, 0, s * 0.045], [0.2, 0, s * 0.045], 0.0055, WOOD, false, 4); h.shell('', 0.26, 0.008, 0.088, 0, -0.004, 0, c); return h; }
/** Le dépôt : trois murs ouverts sur la cour, des étagères pleines, éclairées dedans */
function store(p: Parts, f: Lean, x: number, z: number, w: number, d: number, h: number, people: People, a: number, SACK: number, seed: number) {
  const c = pal(people, a), zb = z - d / 2; f.shell('b', w, h, 0.03, x, 0, zb, c.wall); for (const s of [-1, 1]) f.shell('b', 0.03, h, d, x + s * (w / 2 - 0.015), 0, z, c.wall); f.plate(w - 0.06, h - 0.03, 0.004, x, 0.02, zb + 0.016, NIGHT, true); f.shell('b', w, 0.01, d, x, 0, z, c.ground2);
  for (let r = 0; r < 3; r++) { const y = 0.02 + r * (h / 3.1); f.shell('l', w - 0.05, 0.014, 0.15, x, y, zb + 0.1, c.wood); for (let k = 0; k < 5; k++) { const u = x - w / 2 + 0.07 + k * ((w - 0.14) / 4), q = H(k + r * 5, seed); if (q < 0.4) f.shell('b', 0.07, 0.06, 0.09, u, y + 0.014, zb + 0.1, [0xc8a878, 0xb8906a, WHITE][k % 3]); else if (q < 0.7) f.cup(0.024, 0.028, 0.07, 6, u, y + 0.014, zb + 0.1, [SACK, 0x7a9ab8, 0xc8553d][k % 3]); else f.ball(0.036, u, y + 0.044, zb + 0.1, 0xe0d2b0, false, 1, 0.9, 1); } }
  if (people === 'orient' || a === 4) { f.shell('b', w + 0.08, 0.03, d + 0.12, x, h, z + 0.02, c.trim); if (a >= 5) f.shell('tb', w + 0.09, 0.012, d + 0.13, x, h + 0.01, z + 0.02, c.neon, 'neon'); } else hipRoof(p, w + 0.16, d + 0.16, 0.14, x, h + 0.012, z, c.roof, 0, { lod: true, rows: 0, step: 0.2, hips: false });
}

// ---------- Âge 3 : au cas où ----------

const TILT = 0.47, AX = 0.13;
/** L'âne, debout dans ses brancards, tourné vers +x ; `t` : l'inclinaison du repère, pour que ses pattes pendent droit */
function donkey(g: Lean, t: number, c: number) {
  const d = (x: number, L: number, k = 0): [number, number] => [x - Math.sin(t + k) * L, -0.05 - Math.cos(t + k) * L];
  g.shell('', 0.19, 0.08, 0.078, 0, -0.05, 0, c); g.shell('t', 0.15, 0.014, 0.07, 0, -0.056, 0, 0xe0d6c8);
  g.add(new THREE.BoxGeometry(0.052, 0.12, 0.046), 0.112, 0.055, 0, c, false, -0.62); g.add(new THREE.BoxGeometry(0.1, 0.05, 0.05), 0.178, 0.096, 0, c, false, -0.62); g.add(new THREE.BoxGeometry(0.042, 0.054, 0.054), 0.222, 0.064, 0, 0xe8dfd2, false, -0.62); g.add(new THREE.BoxGeometry(0.014, 0.12, 0.014), 0.088, 0.075, 0, dk(c, 0.45), false, -0.62);
  for (const s of [-1, 1]) { g.add(new THREE.ConeGeometry(0.013, 0.09, 4).translate(0, 0.045, 0), 0.142, 0.118, s * 0.018, dk(c, 0.8), false, 0.35, s * 0.35); g.box(0.008, 0.012, 0.004, 0.192, 0.098, s * 0.026, 0x2a2420); for (const [x, k] of [[0.07, 0.25], [-0.07, -0.2]]) { const e = d(x, 0.12, k * s); g.tube([x, -0.045, s * 0.026], [e[0], e[1], s * 0.026], 0.011, c, false, 4); g.ball(0.013, e[0], e[1], s * 0.026, 0x3a3430); } }
  { const e = d(-0.1, 0.07); g.tube([-0.094, 0.01, 0], [e[0], e[1] + 0.04, 0], 0.005, c, false, 3); g.ball(0.014, e[0], e[1] + 0.03, 0, dk(c, 0.45)); }
  g.shell('tb', 0.03, 0.09, 0.09, 0.05, -0.055, 0, 0x7a3a2a); g.shell('b', 0.1, 0.012, 0.086, -0.01, 0.03, 0, 0xc8553d);
}
/** Roue de charrette dans le plan x-y : jante, six rais, moyeu */
function cartwheel(g: Lean, x: number, y: number, z: number, r: number, c: number) { g.add(new THREE.TorusGeometry(r, 0.012, 4, 12), x, y, z, c); for (let k = 0; k < 3; k++) { const a = (k / 3) * PI; g.tube([x - Math.cos(a) * r, y - Math.sin(a) * r, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], 0.007, dk(c, 1.25), false, 3); } g.ball(0.022, x, y, z, dk(c, 0.7)); }
/** Tout ce qu'on a mis dans la charrette, repère du plateau (x vers l'âne, y vers le haut) */
function heap(g: Lean, C1: number, SACK: number) {
  for (let k = 0; k < 3; k++) crate(g, -0.21 + k * 0.145, 0.03, 0, 0.138, 0.12, 0.24, [C1, dk(C1, 0.88), dk(C1, 1.1)][k]);
  for (let k = 0; k < 6; k++) g.shell('', 0.075, 0.05, 0.26, -0.255 + k * 0.075, 0.152, 0, k % 2 ? 0x6a8ab8 : WHITE);
  for (const x of [-0.21, -0.1]) { g.add(new THREE.CylinderGeometry(0.052, 0.052, 0.22, 8).rotateX(PI / 2), x, 0.254, 0, 0x8a5a3a); g.add(new THREE.CylinderGeometry(0.054, 0.054, 0.02, 8, 1, true).rotateX(PI / 2), x, 0.254, 0.08, IRON); }
  g.shell('', 0.16, 0.1, 0.2, 0.05, 0.202, 0, 0x8a3a2a); for (const u of [-0.05, 0.05]) g.plate(0.014, 0.1, 0.004, 0.05 + u, 0.202, 0.1, 0xd9b24a); g.box(0.12, 0.05, 0.12, 0.05, 0.302, 0.0, SACK);
  // la baignoire, ses pieds, un canard ; la pendule ; une porte
  g.shell('', 0.44, 0.014, 0.17, -0.09, 0.31, 0, 0x4f7a5a); g.wall(0.075, 0.055, 0.09, 8, -0.2, 0.33, 0, WHITE); g.wall(0.075, 0.055, 0.09, 8, -0.12, 0.33, 0, WHITE); g.shell('b', 0.09, 0.09, 0.14, -0.16, 0.33, 0, WHITE); g.ball(0.02, -0.14, 0.43, 0.02, 0xf2c23a); g.ball(0.013, -0.126, 0.45, 0.02, 0xf2c23a);
  g.shell('b', 0.07, 0.2, 0.06, 0.03, 0.352, 0, 0x6a4028); g.add(new THREE.CircleGeometry(0.026, 9), 0.03, 0.51, 0.032, 0xf6f0e0, true); g.cone(0.045, 0.04, 4, 0.03, 0.552, 0, 0x5a3420);
  // les tapis roulés, la cage et son oiseau, un gros coussin
  for (const [x, q] of [[-0.24, 0x8a3a5a], [-0.14, 0x3a6a8a]] as const) { g.add(new THREE.CylinderGeometry(0.048, 0.048, 0.24, 8).rotateX(PI / 2), x, 0.478, 0, q); g.add(new THREE.RingGeometry(0.014, 0.024, 7), x, 0.478, 0.122, WHITE); } g.shell('', 0.1, 0.09, 0.15, -0.045, 0.43, 0, SACK);
  { const h = up(g, 0.302).sub(0.13, 0.03); h.cup(0.045, 0.045, 0.01, 8, 0, 0, 0, 0xd9b24a); for (let k = 0; k < 7; k++) { const an = (k / 7) * PI * 2; h.tube([Math.cos(an) * 0.042, 0, Math.sin(an) * 0.042], [Math.cos(an) * 0.036, 0.09, Math.sin(an) * 0.036], 0.0025, 0xd9b24a, false, 3); } h.cone(0.044, 0.035, 7, 0, 0.09, 0, 0xd9b24a); h.ball(0.016, 0, 0.045, 0, 0x3a94b8); h.cone(0.005, 0.012, 3, 0.016, 0.045, 0, 0xe89a2a); }
  // la barque, au cas où il y aurait de l'eau ; dedans, grand-mère dans son fauteuil, sous l'ombrelle
  { const h = up(g, 0.527), a: V3[] = [[-0.36, 0.075, 0], [-0.26, 0.06, 0.075], [-0.06, 0.06, 0.075], [0.03, 0.075, 0]], b: V3[] = [[-0.32, 0, 0], [-0.25, 0, 0.045], [-0.08, 0, 0.045], [-0.01, 0, 0]]; for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const q = (v: V3): V3 => [v[0], v[1], v[2] * s]; facet(h, [q(b[k]), q(b[k + 1]), q(a[k + 1]), q(a[k])], k % 2 ? 0xd8843a : 0xc8742e, true); } h.shell('', 0.24, 0.008, 0.09, -0.165, 0.012, 0, 0x9a6a3a); h.tube([-0.38, 0.09, 0.05], [0.02, 0.04, 0.09], 0.005, 0xe0c088, false, 3); }
  { const h = up(g, 0.547); h.shell('b', 0.09, 0.035, 0.085, -0.17, 0, 0, 0xa83a4a); h.shell('b', 0.022, 0.12, 0.085, -0.215, 0, 0, 0xa83a4a); h.box(0.06, 0.06, 0.05, -0.165, 0.036, 0, 0x6a5a8a); h.box(0.06, 0.03, 0.05, -0.13, 0.03, 0, 0x5a4a78); h.box(0.034, 0.034, 0.034, -0.165, 0.098, 0, 0xf0c8a4); h.box(0.04, 0.018, 0.038, -0.169, 0.124, 0, 0xe8e4dc); h.ball(0.014, -0.184, 0.148, 0, 0xe8e4dc); for (const s of [-1, 1]) h.tube([-0.15, 0.08, s * 0.026], [-0.105, 0.07, s * 0.012], 0.008, 0x6a5a8a, false, 3); h.box(0.03, 0.03, 0.03, -0.1, 0.05, 0, SACK); parasol(h, -0.2, 0, 0.24, 0.15, WHITE, SACK, 1); }
  // ce qui pend dehors : la casserole, la lanterne, l'ancre, l'échelle, les deux cordes qui tiennent tout
  ladder(g.p, g.w(-0.27, 0.05, 0.135), g.w(0.1, 0.5, 0.115), 7, WOOD);
  g.ball(0.022, -0.315, 0.2, 0.09, NIGHT, true); g.tube([-0.3, 0.29, 0.09], [-0.315, 0.21, 0.09], 0.003, IRON, false, 3); g.wall(0.032, 0.026, 0.024, 7, 0.155, 0.2, 0.09, 0xc87a3a); g.tube([0.155, 0.224, 0.09], [0.13, 0.32, 0.08], 0.003, IRON, false, 3); g.tube([0.17, 0.1, -0.06], [0.17, 0.2, -0.06], 0.007, IRON, false, 4); g.add(new THREE.TorusGeometry(0.04, 0.007, 3, 6, PI).rotateZ(PI), 0.17, 0.13, -0.06, IRON);
  for (const x of [-0.25, 0.09]) { g.tube([x, 0.03, 0.125], [x * 0.8, 0.36, 0.11], 0.005, ROPE, false, 3); g.tube([x * 0.8, 0.36, 0.11], [x * 0.75 - 0.03, 0.56, 0.03], 0.005, ROPE, false, 3); }
}

function justInCase(p: Parts, a: number, people: People, K: ConcessionKit, v: number) {
  const f = new Lean(p), c = pal(people, a), S = still(K), d = dress(people, a), C1 = [0xc89a62, 0xb8a070, 0xc08858][v], SACK = [0xc8553d, 0x4f8a7a, 0xd8a03a][v], CART = 0x9a6238;
  ground(f, 0, 0.26, 0.96, 0.7, c.ground, 9061, -0.006, 24, 7); cobbles(f, -0.92, 0.92, -0.36, 0.92, 12, 8, c.ground2, 9062, 0.5);
  // la maison des secours, sa croix ; le dépôt ouvert sur la cour
  allyWing(p, people, a, -0.32, -0.66, 1.1, 0.52, { floors: 1, fh: 0.42, door: 0.3, win: 4, band: true, back: true }); { const g = f.sub(-0.32, -0.4); g.add(new THREE.CircleGeometry(0.1, 14), -0.1, 0.27, 0.014, WHITE, true); cross(g, -0.1, 0.27, 0.016, 0.13, RED); g.plate(0.26, 0.02, 0.1, 0.3, 0.27, 0.0, c.wood); }
  store(p, f, 0.62, -0.64, 0.6, 0.46, 0.4, people, a, SACK, 9063);
  // la charrette a basculé : le tas penche d'un côté, l'âne monte de l'autre
  const cx = 0.06, cz = 0.26; for (const s of [-1, 1]) cartwheel(f, cx, AX, cz + s * 0.16, AX - 0.004, CART);
  const load = (q: Lean, k: ModelKit) => {
    tilted(q, cx, AX, cz, 0, TILT, (g) => { g.shell('', 0.5, 0.025, 0.25, -0.05, 0.005, 0, CART); for (const s of [-1, 1]) { g.tube([-0.3, 0.016, s * 0.1], [0.66, 0.016, s * 0.055], 0.009, dk(CART, 0.8), false, 4); } heap(g, C1, SACK); donkey(g.sub(0.5, 0), TILT, 0x9a8c80); g.shell('', 0.012, 0.03, 0.13, 0.62, 0.0, 0, 0x7a3a2a); });
    // pendus aux brancards, un des nôtres, un des leurs : ça ne suffit pas
    medic(k, q, cx + 0.33, cz + 0.115, PI, true, people, a, { y: 0.1, step: 0.03, L: [-0.012, 0.235, 0], R: [0.012, 0.235, 0] }); medic(k, q, cx + 0.33, cz - 0.115, 0, false, people, a, { y: 0.1, step: 0.03, L: [-0.012, 0.235, 0], R: [0.012, 0.235, 0] });
  };
  if (K.fan) K.fan((q) => load(f.on(q, [0, 0, 0]), S), f.w(cx, AX, cz), [0, 0, 1], 0.045, 0.28, 0, 0); else load(f, S);
  // ceux qui retiennent le tas ; le petit et sa carotte ; celui qui apporte encore une cuillère
  medic(S, f, -0.5, 0.32, PI / 2, true, people, a, { step: 0.045, L: [-0.03, 0.2, 0.07], R: [0.03, 0.2, 0.07] }); medic(S, f, -0.46, 0.18, PI / 2, false, people, a, { step: 0.045, L: [-0.03, 0.19, 0.07], R: [0.03, 0.21, 0.07] });
  pupil(K, f, 0.76, 0.3, -PI / 2, true, people, { L: [-0.04, 0.07, 0.02], R: [0.03, 0.2, 0.04], work: { s: 1, amp: 0.3, freq: 0.7, tool: (h, m) => { h.add(new THREE.ConeGeometry(0.014, 0.07, 5), m[0], m[1] + 0.04, m[2], 0xf08a2a); h.ball(0.012, m[0], m[1] + 0.08, m[2], 0x5a9a3a); } } });
  folk(K, f, -0.2, 0.62, 2.6, 0x8a6a9a, { skirt: 0x8a6a9a, hair: 0x4a3426, long: true, apron: WHITE, L: [-0.04, 0.08, 0.03], R: [0.03, 0.24, 0.05], work: { s: 1, amp: 0.18, freq: 1.1, tool: (h, m) => { h.tube(m, [m[0], m[1] + 0.055, m[2]], 0.004, STEEL, false, 3); h.ball(0.012, m[0], m[1] + 0.062, m[2], STEEL, false, 1, 1.4, 0.5); } } });
  // leur intendant et sa liste : elle descend de ses mains et traverse la cour
  { ally(K, f, 0.42, 0.66, 0.35, people, a, { L: [-0.04, 0.13, 0.06], R: [0.045, 0.15, 0.06], beard: [0xe8e4dc, 0.05], work: { s: 1, amp: 0.25, freq: 2.1, tool: (h, m) => h.tube(m, [m[0] - 0.02, m[1] + 0.05, m[2] - 0.02], 0.003, WHITE, false, 3) } });
    const P: [number, number, number][] = [[0.43, 0.145, 0.735], [0.44, 0.03, 0.745], [0.47, 0.004, 0.79], [0.3, 0.004, 0.86], [0.08, 0.005, 0.79], [-0.12, 0.004, 0.85], [-0.33, 0.006, 0.78], [-0.52, 0.004, 0.86], [-0.6, 0.04, 0.84]], pos: number[] = []; for (let k = 0; k + 1 < P.length; k++) { const A = P[k], B = P[k + 1], n = k < 2 ? [0.032, 0, 0] : [0, 0, 0.032], q = (o: [number, number, number], s: number): V3 => [o[0] + n[0] * s, o[1], o[2] + n[2] * s]; const L = [q(A, -1), q(A, 1), q(B, 1), q(B, -1)]; for (const t of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) for (const i of t) pos.push(...L[i]); } soup(f, pos, 0, 0, 0, WHITE);
    for (let k = 0; k < 9; k++) mark(f, 0.24 - k * 0.095, 0.835 - (k % 2) * 0.02, 0.05, 0.006, 0x5a5048, 0.0095, 0.25 * (k % 2 ? 1 : -1)); hen(f, -0.52, 0.8, 0.4, 0xd8c0a0); }
  // un brancard, deux porteurs : chacun part de son côté, le volontaire croise les bras
  { const g = f.sub(-0.68, 0.04, 0.5); litter(g, 0, 0.12, 0, 0, WHITE); g.box(0.1, 0.03, 0.05, 0.02, 0.124, 0, 0x7a8a5a); g.box(0.05, 0.07, 0.045, -0.04, 0.124, 0, 0x7a8a5a); g.box(0.032, 0.034, 0.032, -0.04, 0.196, 0, 0xe8b894); g.box(0.035, 0.013, 0.035, -0.04, 0.226, 0, 0x4a3426); g.box(0.02, 0.018, 0.07, -0.008, 0.155, 0, dk(0x7a8a5a, 0.85)); medic(S, g, -0.225, 0, -PI / 2, false, people, a, { step: 0.05, L: [-0.045, 0.12, -0.03], R: [0.045, 0.12, -0.03] }); medic(S, g, 0.225, 0, PI / 2, true, people, a, { step: 0.05, L: [-0.045, 0.12, -0.03], R: [0.045, 0.12, -0.03] }); }
  // le piano attend son tour, l'un des leurs le pousse, le chat est resté dessus
  { const g = f.sub(-0.56, 0.56, 0.2), P = 0x4a2e22; g.box(0.24, 0.17, 0.07, 0, 0.015, -0.03, P); g.shell('', 0.26, 0.014, 0.09, 0, 0.185, -0.03, dk(P, 1.3)); g.shell('', 0.24, 0.022, 0.06, 0, 0.09, 0.035, P); g.shell('b', 0.21, 0.005, 0.04, 0, 0.112, 0.04, WHITE); for (let k = 0; k < 7; k++) g.shell('b', 0.012, 0.004, 0.024, -0.09 + k * 0.03, 0.117, 0.032, 0x1e1a18); for (const s of [-1, 1]) g.box(0.018, 0.09, 0.018, s * 0.105, 0, 0.055, dk(P, 0.8));
    ally(K, g, -0.2, -0.02, PI / 2, people, a, { step: 0.055, L: [-0.03, 0.13, 0.07], R: [0.03, 0.13, 0.07] }); const h = up(g, 0.199).sub(0.05, -0.03, 0.4); h.ball(0.028, 0, 0.014, 0, 0x3a3640, false, 1.4, 0.7, 0.9); h.ball(0.016, 0.036, 0.022, 0.008, 0x3a3640); for (const s of [-1, 1]) h.cone(0.005, 0.012, 3, 0.038, 0.034, 0.008 + s * 0.008, 0x3a3640); h.tube([-0.035, 0.012, 0], [-0.05, -0.05, 0.03], 0.005, 0x3a3640, false, 3); }
  // les sacoches prêtes, en rang sur leur banc ; les brancards roulés debout contre le dépôt
  { const g = f.sub(0.74, 0.72, -0.35); g.box(0.4, 0.016, 0.08, 0, 0.07, 0, WOOD); for (const s of [-1, 1]) g.box(0.016, 0.07, 0.07, s * 0.16, 0, 0, dk(WOOD, 0.75)); for (let k = 0; k < 3; k++) satchel(g, -0.13 + k * 0.13, 0.086, 0, 0, k % 2 ? d.flag : OURS); satchel(g, 0.02, 0, 0.1, 0.3, 0x7a4a2a); }
  for (let k = 0; k < 3; k++) { const x = 0.3 + k * 0.03; f.tube([x, 0, -0.36], [x - 0.01, 0.38, -0.44], 0.013, k % 2 ? 0xe0d2b0 : WHITE, false, 5); }
  twoFlags(p, K, people, -0.82, 0.62, 0.6, 0.16, 0x6a5a4a, 0.95); tree(p, people, 0.9, -0.16, 0.56, 2); lamp(p, people, a, 0.62, 0.92, 0.3); lamp(p, people, a, -0.86, 0.9, 0.3);
  tufts(f, [[0.93, 0.86], [-0.93, 0.3], [-0.94, -0.3]]);
}

// ---------- Âge 4 : l'arrêt au stand ----------

/** Une roue de camion, dans le plan x-y : le pneu, la jante, sa bande blanche */
function tyre(g: Lean, x: number, y: number, z: number, c = STEEL, r = 0.062, seg = 10) { g.add(new THREE.CylinderGeometry(r, r, 0.045, seg).rotateX(PI / 2), x, y, z, 0x2a2a2e); g.add(new THREE.CircleGeometry(r * 0.62, seg - 2), x, y, z + 0.0235, c); g.add(new THREE.RingGeometry(r * 0.78, r * 0.9, seg), x, y, z + 0.0235, 0xe8e4dc); }
/** Le chronomètre géant : le boîtier, le cadran allumé, ses traits, le bouton ; l'aiguille tourne */
function chrono(f: Lean, K: ModelKit | null, x: number, y: number, z: number, r: number, c: number, seg = 18) {
  f.add(new THREE.CylinderGeometry(r * 1.12, r * 1.12, 0.1, seg).rotateX(PI / 2), x, y, z, c); f.add(new THREE.CircleGeometry(r, seg), x, y, z + 0.052, 0xf6f0e0, true); f.box(0.07, 0.06, 0.06, x, y + r * 1.1, z, dk(c, 0.8)); f.box(0.1, 0.04, 0.08, x, y + r * 1.1 + 0.06, z, RED); f.add(new THREE.BoxGeometry(0.05, 0.07, 0.05), x + r * 0.86, y + r * 0.9, z, dk(c, 0.8), false, -0.75);
  if (!K) return; for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; f.add(new THREE.PlaneGeometry(k % 3 ? 0.008 : 0.016, k % 3 ? 0.025 : 0.045).translate(0, r * 0.86, 0).rotateZ(a), x, y, z + 0.055, k % 3 ? 0x5a5a60 : 0x1e1e24); }
  f.add(new THREE.CircleGeometry(r * 0.97, 5, PI / 2 - 0.9, 0.9), x, y, z + 0.054, 0xf0a090); const t = new Lean(K.turn(f.w(x, y, z + 0.066), [0, 0, 1], -0.16), 0, 0, 0, 1, 0); t.shell('', 0.018, r * 0.86, 0.008, 0, -0.03, 0, RED); t.ball(0.024, 0, 0, 0, 0x2a2a2e);
}
/** Un mécanicien de l'écurie : combinaison à nos couleurs ou aux leurs, casque */
const pit = (K: ModelKit, f: Lean, x: number, z: number, ry: number, mine: boolean, flag: number, o: FolkO = {}) => { const c = mine ? OURS : flag, y = o.y ?? 0, g = folk(K, f, x, z, ry, c, { legs: dk(c, 0.75), hat: 'helmet', hatColor: mine ? WHITE : 0xf2c23a, ...o }); g.shell('tb', 0.058, 0.012, 0.038, 0, y + (o.sit ? 0.03 : 0.09), 0, WHITE); return g; };

function pitStop(p: Parts, a: number, people: People, K: ConcessionKit, v: number) {
  const f = new Lean(p), c = pal(people, a), S = still(K), flag = pal(people, 3).flag, CASE = [0xd8b04a, 0x8a96a2, 0xc87a4a][v], RIM = [STEEL, 0xd8a03a, 0xe8e4dc][v], LANE = 0x5c5e64;
  ground(f, 0, 0.26, 0.97, 0.7, c.ground, 9071, -0.006, 20, 9); f.box(1.86, 0.004, 0.86, 0, -0.006, 0.31, LANE);
  for (const z of [-0.07, 0.7]) f.shell('b', 1.86, 0.002, 0.02, 0, 0.0, z, WHITE); for (let k = 0; k < 16; k++) mark(f, 0.74 + (k % 2) * 0.05, -0.02 + Math.floor(k / 2) * 0.1, 0.05, 0.05, WHITE, 0.001); for (let k = 0; k < 16; k++) mark(f, 0.74 + (k % 2) * 0.05, 0.03 + Math.floor(k / 2) * 0.1, 0.05, 0.05, 0x1e1e22, 0.001); for (const [x, w] of [[-0.33, 0.012], [0.43, 0.012]]) f.shell('b', w, 0.002, 0.46, x, 0, 0.3, 0xf2c23a); for (const z of [0.07, 0.53]) f.shell('b', 0.77, 0.002, 0.012, 0.05, 0, z, 0xf2c23a);
  // la maison des secours, et le chronomètre grand comme sa façade ; le garage aux réserves
  allyWing(p, people, a, -0.32, -0.66, 1.16, 0.52, { floors: 2, fh: 0.3, door: 0.4, win: 5, band: false, back: true }); chrono(f, K, -0.4, 0.42, -0.31, 0.27, CASE); for (const s of [-1, 1]) f.box(0.04, 0.2, 0.05, -0.4 + s * 0.13, 0, -0.33, dk(CASE, 0.7)); cross(f.sub(0.14, -0.4), 0, 0.5, 0.014, 0.12, RED, true);
  store(p, f, 0.63, -0.64, 0.6, 0.46, 0.42, people, a, [0xc8553d, 0x4f8a7a, 0xd8a03a][v], 9073); f.shell('b', 0.62, 0.09, 0.02, 0.63, 0.34, -0.38, flag); for (let k = 0; k < 6; k++) f.plate(0.05, 0.045, 0.006, 0.38 + k * 0.1, 0.34 + (k % 2) * 0.045, -0.37, WHITE);
  // le camion sur ses crics, sans ses roues : blanc, bande rouge, croix, gyrophare
  { const g = up(f, 0.075).sub(0.05, 0.3); g.shell('', 0.4, 0.235, 0.22, -0.11, 0.05, 0, WHITE); g.shell('l', 0.15, 0.13, 0.21, 0.165, 0.05, 0, WHITE); g.shell('lb', 0.11, 0.085, 0.2, 0.145, 0.18, 0, WHITE); g.shell('b', 0.4, 0.022, 0.2, 0.0, 0.03, 0, 0x2e2e34); g.add(new THREE.PlaneGeometry(0.17, 0.1).rotateY(PI / 2), 0.2, 0.222, 0, 0x8fb8c8, true, 0.42);
    for (const s of [-1, 1]) { const h = s > 0 ? g : g.sub(0, 0, PI), m = s; h.plate(0.4, 0.035, 0.004, -0.11 * m, 0.1, 0.11, RED); cross(h, -0.11 * m, 0.215, 0.111, 0.11, RED); h.plate(0.09, 0.07, 0.004, 0.15 * m, 0.185, 0.1, 0x8fb8c8, true); }
    g.shell('b', 0.16, 0.025, 0.03, 0.13, 0.265, 0, 0x3a7ac8, true); g.box(0.02, 0.03, 0.03, 0.24, 0.09, 0.07, NIGHT, true); g.box(0.02, 0.03, 0.03, 0.24, 0.09, -0.07, NIGHT, true); g.shell('', 0.03, 0.03, 0.22, 0.245, 0.045, 0, 0x4a4a50); for (const x of [-0.21, 0.16]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8).rotateX(PI / 2), x, 0.035, s * 0.1, STEEL);
    // l'aileron que les autres ont ajouté : « tant qu'on y était »
    for (const s of [-1, 1]) g.box(0.03, 0.07, 0.012, -0.28, 0.285, s * 0.08, flag); g.box(0.07, 0.012, 0.25, -0.29, 0.355, 0, flag); }
  for (const [x, z] of [[-0.28, 0.2], [-0.28, 0.4], [0.27, 0.2], [0.27, 0.4]]) { f.tube([x - 0.03, 0, z], [x + 0.03, 0.105, z], 0.007, 0xe89a2a, false, 4); f.tube([x + 0.03, 0, z], [x - 0.03, 0.105, z], 0.007, 0xe89a2a, false, 4); }
  // devant, les nôtres à l'arrière du camion, les leurs à l'avant : dévisser, apporter, remettre
  const gun = (h: Lean, m: V3) => { h.box(0.022, 0.03, 0.07, m[0], m[1] - 0.01, m[2] + 0.03, 0xe8a02a); h.tube([m[0], m[1], m[2] + 0.06], [m[0], m[1], m[2] + 0.1], 0.006, STEEL, false, 4); };
  tyre(f, -0.16, 0.11, 0.44, RIM); pit(K, f, -0.2, 0.55, PI - 0.25, true, flag, { sit: true, y: 0.03, L: [-0.03, 0.11, 0.05], R: [0.03, 0.12, 0.05], work: { s: 1, amp: 0.05, freq: 6, tool: gun } }); pit(S, f, -0.07, 0.56, PI + 0.35, true, flag, { sit: true, y: 0.03, L: [-0.04, 0.12, 0.08], R: [0.04, 0.12, 0.08] });
  pit(K, f, 0.24, 0.57, PI + 0.1, false, flag, { sit: true, y: 0.03, L: [-0.03, 0.11, 0.05], R: [0.03, 0.12, 0.05], work: { s: 1, amp: 0.05, freq: 6, phase: 0.3, tool: gun } });
  bob(K, f, 0.39, 0, 0.64, 0.02, 1.6, 0, (g, k) => { pit(k, g, 0.4, 0.66, -PI / 2 - 0.5, false, flag, { step: 0.05, L: [-0.035, 0.12, 0.08], R: [0.035, 0.12, 0.08] }); tyre(g.sub(0.32, 0.62, -0.5), 0, 0.14, 0, RIM); });
  // la roue qui s'est sauvée passe la ligne la première ; son mécanicien court derrière
  { for (let k = 0; k < 6; k++) mark(f, 0.28 + k * 0.075, 0.77 + Math.sin(k * 0.9) * 0.012, 0.045, 0.014, 0x3a3a3e, 0.003, -0.1); tyre(f.sub(0.86, 0.8, 0.12), 0, 0.066, 0, RIM); pit(K, f, 0.58, 0.8, PI / 2, true, flag, { step: 0.07, L: [-0.05, 0.17, 0.06], R: [0.05, 0.17, 0.07] }); }
  // l'homme au panneau, devant le capot ; les feux de départ ; le ravitaillement du chauffeur
  { const g = pit(S, f, 0.56, 0.3, -PI / 2, false, flag, { L: [-0.03, 0.15, 0.05], R: [0.03, 0.12, 0.05] }); g.tube([0, 0.1, 0.055], [0, 0.32, 0.08], 0.006, 0xe8e4dc, false, 4); g.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 10).rotateX(PI / 2), 0, 0.37, 0.085, RED); g.box(0.075, 0.018, 0.016, 0, 0.361, 0.085, WHITE); }
  { const g = f.sub(0.88, -0.16, -0.5); g.tube([0, 0, 0], [0, 0.6, 0], 0.012, 0x4a4a50, false, 5); g.box(0.085, 0.3, 0.05, 0, 0.42, 0, 0x26262a); [RED, RED, 0xd8a03a, 0x3aa050].forEach((q, k) => g.add(new THREE.CircleGeometry(0.026, 8), 0, 0.685 - k * 0.07, 0.027, q, 'neon')); }
  { const g = ally(S, f, 0.27, 0.08, 0.1, people, a, { y: 0.08, apron: WHITE, L: [-0.04, 0.09, 0.03], R: [0.03, 0.2, 0.08] }); g.cup(0.018, 0.014, 0.03, 6, 0.03, 0.27, 0.085, 0xf0883a); g.box(0.12, 0.08, 0.1, 0, 0, 0, 0xc89a62); }
  // derrière, les brancardiers partent déjà, le malade casqué sur le brancard ; les vieux pneus où dort le chien, les bidons
  { const g = f.sub(-0.62, 0.24, -0.08); litter(g, 0, 0.13, 0, 0, WHITE); g.box(0.14, 0.032, 0.06, 0.03, 0.134, 0, 0x6a8ac8); g.box(0.04, 0.034, 0.032, -0.07, 0.134, 0, 0xe8b894); g.ball(0.026, -0.082, 0.154, 0, 0xf2c23a); medic(S, g, -0.23, 0, PI / 2, true, people, a, { step: 0.06, L: [-0.045, 0.13, 0.03], R: [0.045, 0.13, 0.03] }); medic(S, g, 0.235, 0, PI / 2, false, people, a, { step: 0.06, L: [-0.045, 0.13, -0.03], R: [0.045, 0.13, -0.03] }); }
  for (const [x, z, n] of [[-0.8, 0.62, 3], [-0.64, 0.68, 2]]) { for (let k = 0; k < n; k++) f.cup(0.066, 0.066, 0.042, 9, x + (k % 2) * 0.008, k * 0.044, z, 0x2a2a2e); f.add(new THREE.RingGeometry(0.036, 0.056, 9).rotateX(-PI / 2), x, n * 0.044 + 0.001, z, 0xe8e4dc); }
  { const g = up(f, 0.09).sub(-0.64, 0.68, 0.5); g.ball(0.042, 0, 0.02, 0, 0xe0c8a0, false, 1.2, 0.6, 0.9); g.ball(0.022, 0.05, 0.034, 0.01, 0xe0c8a0); for (const s of [-1, 1]) g.box(0.01, 0.022, 0.008, 0.045, 0.03, s * 0.022, 0x9a7a52); }
  for (let k = 0; k < 3; k++) f.box(0.05, 0.075, 0.035, -0.4 + k * 0.06, 0, 0.8, [RED, 0x3a7ac8, 0xe8a02a][k], false, 0, k * 0.3);
  // deux petits font pareil avec le fauteuil roulant de grand-père, sur cales lui aussi
  { const g = f.sub(-0.1, 0.83, 0.15); g.shell('', 0.1, 0.014, 0.09, 0, 0.09, 0, 0x3a4a6a); g.shell('', 0.1, 0.1, 0.012, 0, 0.1, -0.045, 0x3a4a6a); for (const s of [-1, 1]) { g.tube([s * 0.05, 0.15, -0.04], [s * 0.05, 0.15, 0.04], 0.005, STEEL, false, 3); g.box(0.02, 0.09, 0.03, s * 0.035, 0, 0, 0xc89a62); } folk(S, g, 0, -0.005, 0, 0x8a6a4a, { y: 0.104, sit: true, hair: 0xe8e4dc, beard: [0xe8e4dc, 0.03], hat: 'cap', hatColor: 0x5a6a4a, L: [-0.05, 0.16, 0.02], R: [0.05, 0.26, 0.02] });
    for (const s of [-1, 1]) { pupil(S, g, s * 0.17, 0.0, -s * PI / 2, s < 0, people, { step: 0.02, L: [-0.025, 0.09, 0.07], R: [0.025, 0.09, 0.07] }); g.add(new THREE.TorusGeometry(0.042, 0.007, 3, 9).rotateY(PI / 2), s * 0.105, 0.075, 0, 0x2a2a2e); g.box(0.004, 0.08, 0.006, s * 0.105, 0.035, 0, STEEL); g.box(0.004, 0.006, 0.08, s * 0.105, 0.072, 0, STEEL); } }
  // la responsable, montre en main : deux écuries, un seul temps
  medic(K, f, -0.02, -0.17, 0.2, true, people, a, { L: [-0.03, 0.14, 0.06], R: [0.05, 0.22, 0.02], work: { s: 1, amp: 0.4, freq: 0.9, tool: (h, m) => { h.tube(m, [m[0], m[1] + 0.09, m[2]], 0.003, WOOD, false, 3); for (let k = 0; k < 6; k++) h.box(0.022, 0.018, 0.004, m[0] + 0.012 + (k % 3) * 0.022, m[1] + 0.05 + Math.floor(k / 3) * 0.018, m[2], (k + Math.floor(k / 3)) % 2 ? 0x1e1e22 : WHITE); } } });
  garland(f, [0.2, 0.62, -0.38], [0.9, 0.55, -0.38], 6, 9074, 0.05); twoFlags(p, K, people, -0.84, -0.18, 0.72, 0.16, c.metal, 0.95); tree(p, people, -0.9, 0.86, 0.5, 2); lamp(p, people, a, 0.3, 0.93, 0.32); lamp(p, people, a, -0.3, 0.93, 0.32);
  tufts(f, [[0.95, 0.9], [-0.95, 0.4], [-0.95, -0.4]]);
}

// ---------- Âge 5 : en avance ----------

const SX = 0.06, SZ = 0.42;
/** Un matelas de secours, son liseré */
const mat = (f: Lean, x: number, z: number, ry: number, c: number, y = 0) => { const g = up(f, y).sub(x, z, ry); g.shell('b', 0.26, 0.05, 0.16, 0, 0, 0, c); g.shell('b', 0.262, 0.014, 0.162, 0, 0.018, 0, WHITE); g.shell('b', 0.07, 0.018, 0.12, -0.085, 0.05, 0, WHITE); };
/** La trousse volante : une sacoche de médecin grande comme une maison, son fermoir, sa poignée, quatre anneaux qui la portent */
function flyer(f: Lean, x: number, y: number, z: number, ry: number, c: number, neon: number, near: boolean) {
  const g = up(f, y).sub(x, z, ry), n = near ? 10 : 6; g.shell('', 0.62, 0.24, 0.3, 0, 0, 0, c); g.add(new THREE.CylinderGeometry(0.15, 0.15, 0.62, n, 1, false, 0, PI).rotateZ(PI / 2), 0, 0.24, 0, dk(c, 0.94)); cross(g, 0, 0.14, 0.151, 0.18, RED); g.plate(0.62, 0.02, 0.006, 0, 0.225, 0.15, 0xd9b24a); g.add(new THREE.TorusGeometry(0.1, 0.018, near ? 5 : 3, near ? 8 : 5, PI), 0, 0.37, 0, 0x7a4a34);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { g.add(new THREE.TorusGeometry(0.075, 0.014, 3, near ? 12 : 7).rotateX(PI / 2), s * 0.3, 0.0, t * 0.15, near ? 0xdfe6ea : neon, near ? false : 'neon'); if (near) g.add(new THREE.CircleGeometry(0.066, 10).rotateX(PI / 2), s * 0.3, 0.0, t * 0.15, neon, 'neon'); if (near) g.add(new THREE.CircleGeometry(0.066, 10).rotateX(-PI / 2), s * 0.3, 0.002, t * 0.15, neon, 'neon'); }
  if (!near) return g; for (const s of [-1, 1]) { for (const t of [-1, 1]) g.plate(0.1, 0.09, 0.006, s * 0.2, 0.1, 0.15 * t, 0xffe2a0, true, 0, t < 0 ? PI : 0); g.shell('', 0.045, 0.05, 0.02, s * 0.06, 0.25, 0.148, 0xd9b24a); g.shell('', 0.012, 0.24, 0.31, s * 0.305, 0, 0, dk(c, 0.82)); } g.plate(0.62, 0.016, 0.005, 0, 0.012, 0.15, dk(c, 0.7)); cross(g.sub(0, 0, PI), 0, 0.14, 0.151, 0.18, RED); return g;
}

function early(p: Parts, a: number, people: People, K: ConcessionKit, v: number) {
  const f = new Lean(p), c = pal(people, a), S = still(K), flag = pal(people, 3).flag, BAG = [0xf2efe8, 0xc88a58, 0xe8c8b8][v], MAT = [[0x4a8ac8, 0xe88a5a, 0x6ab07a], [0x7a6ac0, 0xe0b040, 0x4aa8a8], [0xd8606a, 0x5a9ac0, 0xe0c060]][v], ORB = [0x5a3ab8, 0x2a58b8, 0x1f7f74][v], PEEL = 0xf6d020;
  ground(f, 0, 0.26, 0.96, 0.7, c.ground, 9081, -0.006, 24, 8); cobbles(f, -0.92, 0.92, -0.34, 0.92, 7, 5, c.ground2, 9082, 0.3);
  // la maison des secours ; sur le toit, la boule qui voit venir : on y voit déjà les assiettes tomber
  const top = allyWing(p, people, a, -0.32, -0.66, 1.14, 0.52, { floors: 1, fh: 0.42, door: 0.36, win: 4, roof: false, back: true }), hx = -0.62, r = 0.2; cross(f.sub(-0.32, -0.4), -0.06, 0.36, 0.014, 0.11, RED, true); if (people !== 'orient') hipRoof(p, 0.4, 0.28, 0.1, 0.04, 0.27, -0.32, c.roof, 0, { lod: true, rows: 0, step: 0.2, hips: false });
  { const g = up(f, top).sub(hx, -0.62); g.wall(0.12, 0.17, 0.07, 12, 0, 0, 0, 0xd9b24a); g.wall(0.15, 0.12, 0.04, 12, 0, 0.07, 0, dk(0xd9b24a, 0.8)); g.ball(r, 0, 0.07 + r * 0.94, 0, ORB, 'neon', 1, 1, 1, 1);
    const m = new Lean(K.turn(f.w(hx, top + 0.07 + r * 0.94, -0.62), [0, 1, 0], 0.09), 0, 0, 0, 1, 0); for (let k = 0; k < 3; k++) { const q = m.sub(0, 0, (k / 3) * PI * 2), z = r * 0.95; for (let i = 0; i < 4; i++) q.shell('b', 0.055, 0.01, 0.02, (i - 1.5) * 0.028, 0.055 - i * 0.026 - (i % 2) * 0.012, z, WHITE, false, 0.5 - i * 0.45); q.box(0.03, 0.045, 0.02, -0.03, -0.075, z, 0x2a2a34, false, 0.7); q.box(0.02, 0.02, 0.02, -0.06, -0.05, z, 0xf0c8a4, false, 0.7); } }
  store(p, f, 0.63, -0.64, 0.6, 0.46, 0.38, people, a, 0x6ab0c8, 9083);
  // le serveur : une pile d'assiettes plus haute que lui, une peau de banane devant le pied
  { const draw = (g: Lean, k: ModelKit) => { const w = folk(k, g, SX, SZ, 1.75, 0x2a2a34, { step: 0.055, hair: 0x4a3426, apron: WHITE, L: [-0.035, 0.12, 0.075], R: [0.035, 0.12, 0.075] }); const N = 22, X = (i: number) => Math.sin(i * 0.6) * 0.016 + i * i * 0.00022; for (let i = 0; i < N; i++) w.cup(0.072, 0.06, 0.013, 8, X(i), 0.125 + i * 0.027, 0.09 + X(i) * 0.3, i % 4 === 2 ? 0x8ab4d4 : i % 4 === 0 ? 0xf0c8b0 : WHITE); for (let i = 0; i < N - 1; i += 3) w.tube([X(i), 0.13 + i * 0.027, 0.09 + X(i) * 0.3], [X(Math.min(i + 3, N - 1)), 0.13 + Math.min(i + 3, N - 1) * 0.027, 0.09 + X(Math.min(i + 3, N - 1)) * 0.3], 0.046, 0xc8c4bc, false, 6); w.cup(0.03, 0.02, 0.035, 7, X(N - 1), 0.125 + N * 0.027 - 0.014, 0.09 + X(N - 1) * 0.3, 0xe8a02a); }; if (K.fan) K.fan((q) => draw(f.on(q, [0, 0, 0]), S), f.w(SX, 0, SZ), [0.2, 0, 1], 0.05, 0.55, 0, 0); else draw(f, S); }
  { const g = f.sub(SX + 0.17, SZ + 0.03); for (let k = 0; k < 5; k++) { const an = (k / 5) * PI * 2 + 0.3, C = Math.cos(an), D = Math.sin(an); facet(g, [[0, 0.03, 0], [C * 0.03 - D * 0.013, 0.022, D * 0.03 + C * 0.013], [C * 0.07, 0.004, D * 0.07], [C * 0.03 + D * 0.013, 0.022, D * 0.03 - C * 0.013]], k % 2 ? PEEL : dk(PEEL, 0.88), true); } g.cone(0.008, 0.026, 4, 0, 0.026, 0, 0x8a6a2a); g.add(new THREE.RingGeometry(0.1, 0.115, 16).rotateX(-PI / 2), 0, 0.004, 0, RED, 'neon'); for (const s of [0, 1, 2]) mark(g, Math.sin(s * 2.09) * 0.135, Math.cos(s * 2.09) * 0.135, 0.014, 0.05, RED, 0.004, s * 2.09, 'neon'); }
  // les matelas, déjà en rond ; ceux qui tendent les bras
  const N = 7; for (let k = 0; k < N; k++) { const an = -0.75 + (k / (N - 1)) * 4.1, R1 = 0.4; mat(f, SX + 0.08 + Math.sin(an) * R1, SZ + 0.08 + Math.cos(an) * R1 * 0.74, an + PI / 2 + PI / 2, MAT[k % 3]); }
  const arms: FolkO = { L: [-0.05, 0.13, 0.08], R: [0.05, 0.13, 0.08] }; medic(K, f, SX - 0.01, SZ + 0.25, -3.0, true, people, a, { ...arms, step: 0.02 }); medic(K, f, SX - 0.2, SZ + 0.18, 2.2, false, people, a, arms); medic(S, f, SX + 0.4, SZ - 0.09, -1.5, false, people, a, arms); medic(S, f, SX - 0.22, SZ, 1.5, true, people, a, { ...arms, step: 0.02 });
  // la trousse volante au-dessus ; un des nôtres au bout de l'échelle, un coussin tout prêt ; une des leurs passe la tête
  const BY = 0.98, bx = 0.36, bz = -0.02; { const g = flyer(f, bx, BY, bz, -0.32, BAG, c.neon, true); medic(S, g, 0.17, 0.05, 0.1, false, people, a, { y: 0.36, L: [-0.05, 0.19, 0.04], R: [0.05, 0.17, 0.05] });
    for (const s of [-1, 1]) g.tube([-0.12 + s * 0.03, 0.02, 0.16], [-0.12 + s * 0.03, -0.32, 0.17], 0.004, ROPE, false, 3); for (let k = 0; k < 6; k++) g.tube([-0.15, -0.04 - k * 0.055, 0.165], [-0.09, -0.04 - k * 0.055, 0.165], 0.004, WOOD, false, 3);
    medic(S, g, -0.12, 0.2, 0.1, true, people, a, { y: -0.4, step: 0.03, L: [-0.028, 0.23, -0.02], R: [0.06, 0.1, 0.09] }); g.shell('', 0.12, 0.035, 0.09, -0.05, -0.32, 0.31, MAT[1]); }
  // le brancard attend, le pansement est déjà coupé, le rapport déjà écrit ; un client applaudit d'avance, l'autre finit sa banane
  { const g = f.sub(-0.66, 0.52, 0.6); g.shell('', 0.34, 0.02, 0.13, 0, 0.13, 0, WHITE); g.shell('b', 0.08, 0.02, 0.11, -0.12, 0.15, 0, 0xc8e0ec); g.shell('b', 0.17, 0.012, 0.132, 0.07, 0.15, 0, MAT[0]); g.add(new THREE.RingGeometry(0.03, 0.05, 10).rotateX(PI / 2), -0.1, 0.08, 0, c.neon, 'neon'); g.add(new THREE.RingGeometry(0.03, 0.05, 10).rotateX(PI / 2), 0.1, 0.08, 0, c.neon, 'neon'); medic(K, g, 0.02, -0.17, 0, false, people, a, { L: [-0.03, 0.12, 0.06], R: [0.04, 0.12, 0.06], work: { s: 1, amp: 0.2, freq: 2.3, tool: (h, m) => h.tube(m, [m[0], m[1] + 0.05, m[2] - 0.02], 0.003, 0x3a3a40, false, 3) } }).box(0.06, 0.004, 0.05, -0.02, 0.125, 0.075, 0x9fd8e6, 'neon'); }
  { const g = f.sub(0.76, 0.5, -0.5); g.wall(0.012, 0.02, 0.1, 6, 0, 0, 0, STEEL); g.cup(0.1, 0.1, 0.012, 10, 0, 0.1, 0, WHITE); for (const s of [-1, 1]) { g.cup(0.04, 0.03, 0.055, 7, s * 0.16, 0, 0, s < 0 ? OURS : flag); } folk(K, g, -0.16, 0, PI / 2, 0x8aa05a, { y: 0.055, sit: true, hair: 0xe0dcd4, L: [-0.012, 0.13, 0.07], R: [0.03, 0.13, 0.06], work: { s: 1, amp: 0.25, freq: 2.6, axis: [0, 1, 0] } }); const h = ally(S, g, 0.16, 0, -PI / 2, people, a, { y: 0.055, sit: true, L: [-0.04, 0.05, 0.05], R: [0.02, 0.1, 0.05] }); h.tube([0.02, 0.16, 0.052], [0.026, 0.2, 0.05], 0.009, 0xfaf0c0, false, 4); for (const s of [-1, 1]) facet(h, [[0.02, 0.165, 0.052], [0.02 + s * 0.02, 0.15, 0.06], [0.02 + s * 0.03, 0.13, 0.06]], PEEL, true); g.cup(0.014, 0.01, 0.03, 6, -0.03, 0.112, 0.02, 0xc8553d); }
  // le balayeur attend, sa pelle à ses pieds, les assiettes de rechange sont livrées ; le chat du service a déjà pris le large
  { const g = f.sub(-0.34, 0.14, 0.7); folk(K, g, 0, 0, 0, 0x6a7a5a, { hair: 0x8a5a30, hat: 'brim', hatColor: 0xd8c090, L: [-0.03, 0.12, 0.05], R: [0.035, 0.16, 0.05], work: { s: 1, amp: 0.12, freq: 1.4, tool: (h, m) => h.tube([m[0], m[1] + 0.05, m[2]], [m[0] + 0.005, 0.03, m[2] + 0.02], 0.005, WOOD, false, 4) } }); g.box(0.07, 0.03, 0.022, 0.04, 0, 0.07, 0xe0b040); g.shell('', 0.07, 0.008, 0.06, -0.06, 0.002, 0.08, RED); g.box(0.012, 0.05, 0.012, -0.06, 0.01, 0.05, RED);
    crate(g, -0.17, 0, -0.03, 0.17, 0.07, 0.15, 0xc8a878, false); for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) g.cup(0.034, 0.026, 0.014, 7, -0.21 + k * 0.08, 0.07 + i * 0.016, -0.03, i % 2 ? 0x8ab4d4 : WHITE); }
  { const g = f.sub(0.5, 0.86, 1.2); g.ball(0.026, 0, 0.034, 0, 0xe8a050, false, 1.5, 0.8, 0.8); g.ball(0.017, 0.044, 0.052, 0, 0xe8a050); for (const s of [-1, 1]) { g.cone(0.005, 0.012, 3, 0.046, 0.064, s * 0.008, 0xe8a050); for (const u of [-0.024, 0.024]) g.tube([u, 0.03, s * 0.01], [u + s * 0.014, 0, s * 0.01], 0.004, 0xe8a050, false, 3); } g.tube([-0.036, 0.04, 0], [-0.06, 0.09, 0], 0.004, 0xe8a050, false, 3); }
  twoFlags(p, K, people, -0.84, 0.84, 0.6, 0.16, c.metal, 0.95); tree(p, people, 0.92, -0.14, 0.52, 2); tree(p, people, -0.9, 0.06, 0.46, 3); lamp(p, people, a, 0.5, 0.93, 0.34); lamp(p, people, a, -0.4, 0.93, 0.34); tufts(f, [[0.94, 0.88], [-0.94, 0.4], [-0.94, -0.36]]);
}

// ---------- De loin ----------

function far(p: Parts, a: number, people: People, v: number) {
  const f = new Lean(p), c = pal(people, a), flag = pal(people, 3).flag, or = people === 'orient', guy = (x: number, z: number, y: number, k: number) => { f.shell('b', 0.055, 0.13, 0.04, x, y, z, k ? WHITE : flag); f.shell('b', 0.034, 0.045, 0.034, x, y + 0.13, z, k ? OURS : 0x3a2a24); };
  ground(f, 0, 0.26, 0.95, 0.68, c.ground, 9061, 0.002, 12, 7); farWing(f, a >= 5 && !or ? 'orient' : people, a, -0.32, -0.66, 1.12, 0.52, a === 4 ? 0.64 : 0.46);
  f.shell('b', 0.6, 0.4, 0.44, 0.63, 0, -0.66, c.wall); f.plate(0.52, 0.34, 0.006, 0.63, 0.02, -0.44, NIGHT, true); if (or || a === 4) f.shell('b', 0.66, 0.03, 0.56, 0.63, 0.4, -0.62, c.trim); else f.add(new THREE.ConeGeometry(0.52, 0.16, 4).rotateY(PI / 4), 0.63, 0.47, -0.64, c.roof);
  if (a === 3) {
    const C1 = [0xc89a62, 0xb8a070, 0xc08858][v], cx = 0.06, cz = 0.26; for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(AX, AX, 0.02, 9).rotateX(PI / 2), cx, AX, cz + s * 0.16, 0x9a6238);
    tilted(f, cx, AX, cz, 0, TILT, (g) => { g.shell('', 0.96, 0.025, 0.14, 0.16, 0.005, 0, 0x7a4e2c); g.shell('', 0.42, 0.125, 0.24, -0.07, 0.03, 0, C1); g.shell('', 0.44, 0.05, 0.26, -0.07, 0.152, 0, 0xb0bccc); g.shell('', 0.26, 0.1, 0.21, -0.14, 0.2, 0, 0x8a5a3a); g.shell('', 0.16, 0.12, 0.18, 0.05, 0.2, 0, 0x8a3a2a); g.shell('', 0.2, 0.1, 0.14, -0.16, 0.33, 0, WHITE); g.shell('', 0.07, 0.24, 0.06, 0.03, 0.34, 0, 0x6a4028); g.shell('', 0.24, 0.1, 0.22, -0.14, 0.43, 0, 0x6a4a6a); g.shell('', 0.34, 0.07, 0.13, -0.17, 0.53, 0, 0xd0803a); g.shell('', 0.09, 0.13, 0.08, -0.18, 0.57, 0, 0xa83a4a); g.wall(0, 0.15, 0.06, 6, -0.2, 0.8, 0, WHITE);
      const D = 0x9a8c80; g.shell('', 0.19, 0.08, 0.078, 0.5, -0.05, 0, D); g.add(new THREE.BoxGeometry(0.06, 0.13, 0.05), 0.61, 0.055, 0, D, false, -0.62); g.add(new THREE.BoxGeometry(0.13, 0.055, 0.05), 0.69, 0.09, 0, D, false, -0.62); for (const x of [0.44, 0.56]) g.add(new THREE.BoxGeometry(0.02, 0.12, 0.06), x - 0.03, -0.1, 0, D, false, -TILT); });
    [[-0.5, 0.32, 1], [-0.46, 0.18, 0], [0.42, 0.66, 0], [-0.2, 0.62, 1], [-0.86, 0.12, 0], [-0.5, -0.04, 1]].forEach(([x, z, k]) => guy(x, z, 0, k)); guy(cx + 0.33, cz + 0.115, 0.1, 1); f.shell('b', 0.95, 0.008, 0.06, -0.06, 0, 0.82, WHITE); f.shell('b', 0.4, 0.13, 0.08, 0.74, 0, 0.72, OURS, false, 0, -0.35);
  } else if (a === 4) {
    f.shell('b', 1.84, 0.006, 0.84, 0, 0, 0.31, 0x5c5e64); chrono(f, null, -0.4, 0.42, -0.31, 0.27, [0xd8b04a, 0x8a96a2, 0xc87a4a][v], 10); const g = up(f, 0.075).sub(0.05, 0.3); g.shell('', 0.4, 0.235, 0.22, -0.11, 0.05, 0, WHITE); g.shell('l', 0.15, 0.18, 0.21, 0.165, 0.05, 0, WHITE); g.shell('rl', 0.404, 0.035, 0.224, -0.11, 0.1, 0, RED); cross(g, -0.11, 0.215, 0.111, 0.11, RED); g.shell('b', 0.16, 0.03, 0.05, 0.13, 0.235, 0, 0x3a7ac8, true); g.box(0.07, 0.014, 0.25, -0.29, 0.355, 0, flag);
    for (const [x, z] of [[-0.28, 0.3], [0.27, 0.3]]) f.shell('tb', 0.03, 0.1, 0.2, x, 0, z, 0xe89a2a); for (const [x, z, y] of [[-0.16, 0.44, 0.1], [0.86, 0.8, 0.066], [0.32, 0.62, 0.13]]) f.add(new THREE.CylinderGeometry(0.062, 0.062, 0.045, 8).rotateX(PI / 2), x, y, z, 0x2a2a2e);
    for (const [x, z, k] of [[-0.2, 0.56, 0], [0.24, 0.57, 1], [0.4, 0.66, 1], [0.58, 0.8, 0], [0.56, 0.3, 1], [-0.84, 0.24, 0], [-0.4, 0.24, 1]]) { f.shell('b', 0.06, 0.13, 0.045, x, 0, z, k ? flag : OURS); f.shell('b', 0.04, 0.045, 0.04, x, 0.13, z, k ? 0xf2c23a : WHITE); } f.shell('b', 0.3, 0.05, 0.1, -0.62, 0.12, 0.24, WHITE); f.cup(0.068, 0.068, 0.13, 7, -0.8, 0, 0.62, 0x2a2a2e); for (let k = 0; k < 5; k++) f.shell('b', 0.05, 0.004, 0.09, 0.74 + (k % 2) * 0.05, 0.005, 0.02 + k * 0.14, WHITE);
  } else {
    const BAG = [0xf2efe8, 0xc88a58, 0xe8c8b8][v], MAT = [[0x4a8ac8, 0xe88a5a, 0x6ab07a], [0x7a6ac0, 0xe0b040, 0x4aa8a8], [0xd8606a, 0x5a9ac0, 0xe0c060]][v]; flyer(f, 0.36, 0.98, -0.02, -0.32, BAG, c.neon, false); up(f, 0.54).ball(0.2, -0.62, 0.2, -0.62, [0x5a3ab8, 0x2a58b8, 0x1f7f74][v], 'neon'); f.wall(0.13, 0.17, 0.1, 7, -0.62, 0.5, -0.62, 0xd9b24a);
    for (let k = 0; k < 7; k++) { const an = -0.75 + (k / 6) * 4.1; f.shell('b', 0.26, 0.05, 0.16, SX + 0.08 + Math.sin(an) * 0.4, 0, SZ + 0.08 + Math.cos(an) * 0.296, MAT[k % 3], false, 0, an + PI); }
    guy(SX, SZ, 0, 0); f.cup(0.072, 0.066, 0.6, 7, SX + 0.06, 0.13, SZ + 0.08, WHITE); [[SX - 0.01, SZ + 0.25, 1], [SX - 0.2, SZ + 0.18, 0], [SX + 0.4, SZ - 0.09, 0], [SX - 0.22, SZ, 1]].forEach(([x, z, k]) => guy(x, z, 0, k)); guy(0.18, 0.12, 0.58, 1); f.shell('b', 0.34, 0.05, 0.13, -0.66, 0.12, 0.52, WHITE, false, 0, 0.6); f.cup(0.1, 0.1, 0.02, 7, 0.76, 0.1, 0.5, WHITE);
  }
}

// ---------- L'aiguillage ----------

/** Le dispensaire, âges 3 à 5, au style de l'allié ; `v` : une teinte de détail */
export function dispensaryModel(p: Parts, age: number, people: People, K: ConcessionKit, v = 0) {
  const a = Math.min(5, Math.max(3, age)), w = v % 3;
  [justInCase, pitStop, early][a - 3](p, a, people, K, w); const q = K.far?.(); if (q) far(q, a, people, w);
}
