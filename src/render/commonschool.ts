import * as THREE from 'three';
import { Parts } from './parts';
import type { ModelKit, V3 } from './frame';
import { Lean, H, ROPE, IRON, dk } from './maquette';
import { folk, type FolkO } from './barber';
import { cobbles, hound, mark } from './police';
import { backWin, ground, tilted, tufts } from './stable';
import { still } from './health';
import { up } from './fire';
import { facet, hen, soup } from './models/mahina/pieces';
import { P3 } from './models/mahina/kit';
import { allyWing, hipRoof, isSepti, lamp, ourTree, ours, ourWing, pal, rail, tree, troop, twoFlags, type ConcessionKit } from './models/concession';
import type { People } from '../world/archipelago';

/**
 * L'école commune (2 × 2) façon maquette (lot 9c, 24 déc. 2026), âges 3 à 5, de -1 à 1, façade vers +z : une aile à nous à
 * gauche, une aile à eux à droite, une cour au milieu. Deux façons de faire l'école qui se rencontrent, et une récréation
 * différente à chaque âge : le sol c'est la mer, la marelle jusqu'au ciel, le téléphone en boîtes de conserve.
 *
 * Chez les Mahina, notre moitié est dessinée par `K.ourSide` (`mahina/vague8.ts`) : l'aile, et devant elle, à gauche de la
 * cour, le fale des leçons (âge 3), le compas de pierres et un cocotier. La scène se pousse alors vers la droite
 */
const PI = Math.PI, CHALK = 0xf4f2ea, NIGHT = 0xffdca0;
/** Une couleur de la liste, en boucle */
const of = (a: number[], i: number) => a[((i % a.length) + a.length) % a.length];

// ---------- Les deux peuples (aussi pour le dispensaire et le centre de recherche) ----------

/** Tenue des nôtres et des leurs à un âge : habit, jambes, et la couleur qui les fait reconnaître */
export function dress(people: People, age: number) {
  const t = troop(people, age), or = people === 'orient', robe = age === 4 ? [0xe8dcc0, 0xd8503c, 0xe0a42c][or ? 0 : isSepti() ? 2 : 1] : age >= 5 ? pal(people, 5).wall : or ? 0xf2ece0 : isSepti() ? 0xe0a42c : 0x8e2a24;
  return { mine: age === 3 ? 0x2c3a5a : age === 4 ? 0x4a6a9a : 0xe8f0f4, robe, sash: or ? 0x2a9a94 : isSepti() ? 0xa8532e : age === 3 ? 0xd9b24a : 0xc0392e, coat: t.coat, flag: pal(people, 3).flag };
}
/** Les mains se donnent depuis les pieds : elles montent avec le personnage (`y`) */
const lift = (o: FolkO, y: number): FolkO => ({ ...o, y, L: o.L && [o.L[0], o.L[1] + y, o.L[2]], R: o.R && [o.R[0], o.R[1] + y, o.R[2]] });
/** Un des leurs, adulte : longue robe et sa ceinture, coiffe du pays (turban, toque ronde ou couronne de fleurs) */
export function ally(K: ModelKit, f: Lean, x: number, z: number, ry: number, people: People, age: number, o: FolkO & { robe?: number } = {}): Lean {
  const d = dress(people, age), robe = o.robe ?? d.robe, y = o.y ?? 0, g = folk(K, f, x, z, ry, robe, { skirt: o.step ? undefined : robe, legs: dk(robe, 0.8), hair: 0x2a221e, skin: people === 'orient' ? 0xc89870 : isSepti() ? 0xa87850 : 0xf0c8a4, ...lift(o, y) });
  const t = y + (o.sit ? 0.012 : 0.07); if (!o.step && !o.sit) g.shell('tb', 0.06, 0.014, 0.04, 0, t + 0.004, 0, d.sash);
  if (o.hat) return g;
  if (people === 'orient') { g.ball(0.026, 0, t + 0.116, 0, age === 3 ? d.sash : 0xf6f0e2, false, 1, 0.62, 1); }
  else if (isSepti()) { g.wall(0.022, 0.024, 0.01, 6, 0, t + 0.108, 0, 0xd8503c); g.box(0.012, 0.012, 0.01, 0.012, t + 0.11, 0.022, 0xf6d24a); }
  else { g.cup(0.018, 0.02, 0.02, 6, 0, t + 0.112, 0, d.sash); g.box(0.007, 0.007, 0.007, 0, t + 0.132, 0, 0xd9b24a); }
  return g;
}
/** Un enfant, des nôtres (blouse bleue) ou des leurs (la couleur de leur drapeau) */
export function pupil(K: ModelKit, f: Lean, x: number, z: number, ry: number, mine: boolean, people: People, o: FolkO = {}): Lean {
  const s = Math.abs(Math.round(x * 37 + z * 53)), c = mine ? of([0x3a5a9a, 0x4a72b4, 0x34508a], s) : of([pal(people, 3).flag, dk(pal(people, 3).flag, 1.25), isSepti() ? 0xe0a42c : people === 'orient' ? 0xf2ece0 : 0xe8b84a], s);
  return folk(K, f.sub(x, z, ry, 0.74), 0, 0, 0, c, { legs: mine ? 0x5a4a3c : 0xe8dcc4, hair: mine ? of([0x8a5a30, 0xd8b060, 0x4a3426], s) : 0x221c1a, skin: mine ? 0xf0c8a4 : people === 'orient' ? 0xc89870 : isSepti() ? 0xa87850 : 0xf0c8a4, long: s % 3 === 0, ...lift(o, (o.y ?? 0) / 0.74) });
}
/** Un personnage entier qui sautille (`h`) ou se dandine (`amp`) autour de (x, y, z), figé si le kit n'anime pas */
export function bob(K: ModelKit, f: Lean, x: number, y: number, z: number, h: number, freq: number, phase: number, draw: (g: Lean, K: ModelKit) => void, amp = 0.05, axis: V3 = [0, 0, 1]) {
  if (K.fan) K.fan((q) => draw(f.on(q, [0, 0, 0]), still(K)), f.w(x, y, z), axis, amp, freq, phase, h); else draw(f, K);
}
/** De loin : une aile en bloc, sa bande de fenêtres et son toit (le nôtre, le leur, ou le bleu des Mahina) */
export function farWing(f: Lean, people: People | null, age: number, x: number, z: number, w: number, d: number, h: number, mahina = false) {
  const c = people ? pal(people, age) : ours(age), or = people === 'orient', wall = mahina ? P3.lime : c.wall, roof = mahina ? P3.paintBlue : c.roof;
  f.shell('b', w, h, d, x, 0, z, wall);
  for (const y of h > 0.4 ? [0.1, 0.36] : [0.14]) for (const u of [-0.25, 0.02, 0.27]) f.plate(w * 0.16, 0.12, 0.006, x + u * w, y, z + d / 2, people ? pal(people, age).glass : ours(age).win, true);
  if (!mahina && (age >= 4 || or) && (or || !people)) { f.shell('b', w + 0.05, 0.04, d + 0.05, x, h, z, 'trim' in c ? c.trim : wall); if (age >= 5) f.shell('tb', w + 0.06, 0.015, d + 0.06, x, h + 0.01, z, c.neon, 'neon'); return; }
  f.add(new THREE.CylinderGeometry(people && !isSepti() ? 0.2 : 0.42, 1, 1, 4, 1, true).rotateY(PI / 4).scale((w + 0.18) * 0.707, people && age === 4 ? 0.12 : 0.24, (d + 0.18) * 0.707), x, h + (people && age === 4 ? 0.06 : 0.12), z, roof);
  f.shell('b', (w + 0.18) * (people && !isSepti() ? 0.2 : 0.42), 0.012, (d + 0.18) * (people && !isSepti() ? 0.2 : 0.42), x, h + (people && age === 4 ? 0.11 : 0.23), z, roof);
}
/** Le repère de la cour ; `vague8.ts` enfonce le modèle de 0,012 quand notre côté est mahina : la cour remonte d'autant */
const yard = (p: Parts, K: ConcessionKit) => new Lean(p, 0, 0, 0, 1, K.ourSide ? 0.024 : 0.012);
/** Les deux ailes : la nôtre (ou celle des Mahina), la leur */
function wings(p: Parts, K: ConcessionKit, a: number, people: People) {
  if (K.ourSide) K.ourSide(p, a); else ourWing(p, K, a, -0.54, -0.62, 0.72, 0.6, { floors: 2, fh: 0.26, door: 0.15 });
  allyWing(p, people, a, 0.54, -0.62, 0.72, 0.6, { floors: 2, fh: 0.26, door: -0.15, mash: true, back: true });
}

// ---------- Âge 3 : le sol, c'est la mer ----------

/** Un pupitre d'écolier : le plateau penché, son encrier, deux flancs, et le banc d'une pièce */
function desk(f0: Lean, x: number, z: number, ry: number, c: number, on = true) {
  const f = f0.sub(x, z, ry); for (const s of [-1, 1]) f.shell('b', 0.012, 0.085, 0.1, s * 0.062, 0, 0, dk(c, 0.72));
  f.shell('', 0.15, 0.014, 0.1, 0, 0.085, 0, c); f.shell('b', 0.15, 0.012, 0.045, 0, 0.05, 0.085, dk(c, 0.86)); if (on) f.box(0.014, 0.012, 0.014, 0.058, 0.099, -0.036, 0x2a3a6a);
}
/** Un aileron de carton, découpé dans une caisse */
const fin = (g: Lean, x: number, y: number, z: number, s: number, c: number) => { facet(g, [[x - 0.045 * s, y, z], [x + 0.045 * s, y, z], [x - 0.035 * s, y + 0.085 * s, z]], c, true); g.shell('', 0.012, 0.012, 0.004, x - 0.01 * s, y + 0.02 * s, z, dk(c, 0.6)); };
/** Un requin de la classe : à quatre pattes, tourné vers +x local, l'aileron noué dans le dos */
function shark(g: Lean, c: number, hair: number, skin: number, card: number) {
  g.box(0.08, 0.036, 0.042, 0, 0.036, 0, c); g.shell('l', 0.028, 0.028, 0.028, 0.054, 0.05, 0, skin); g.shell('b', 0.03, 0.012, 0.031, 0.052, 0.076, 0, hair);
  for (const s of [-1, 1]) { g.tube([0.03, 0.044, s * 0.018], [0.052, 0.002, s * 0.024], 0.008, c, false, 4); g.tube([-0.034, 0.04, s * 0.014], [-0.05, 0.004, s * 0.016], 0.009, 0x5a4a3c, false, 4); }
  fin(g, -0.006, 0.066, 0, 1, card);
}
/** Vaguelettes à la craie : deux arceaux posés sur la cour */
const wavelet = (f: Lean, x: number, z: number, r: number) => { for (const s of [-1, 1]) f.add(new THREE.RingGeometry(r * 0.72, r, 4, 1, 0.25, PI - 0.5).rotateX(-PI / 2), x + s * r * 0.86, 0.009, z, CHALK); };

function sea(p: Parts, a: number, people: People, K: ConcessionKit, v: number) {
  const f = yard(p, K), c = pal(people, a), o = ours(a), mh = !!K.ourSide, S = still(K), d = dress(people, a), SEA = [0x5a8fb2, 0x5f86b4, 0x4f97aa][v], CARD = [0xc89a62, 0xd0a878, 0xb88a5a][v], SAIL = [0xd84a3e, 0xe8a83a, 0x6a8a4a][v], WOOD = 0xa9744a, cx = mh ? 0.2 : 0, cz = 0.33;
  ground(f, 0, 0.27, 0.96, 0.72, c.ground, 9031, -0.006, 24, 8); cobbles(f, -0.92, 0.92, -0.3, 0.92, 12, 8, c.ground2, 9032, 0.45);
  wings(p, K, a, people);
  // la mer à la craie, son écume, ses vagues
  ground(f, cx, cz, mh ? 0.69 : 0.85, 0.47, CHALK, 9033, 0.003, 20, 3); ground(f, cx, cz, mh ? 0.66 : 0.82, 0.44, SEA, 9033, 0.006, 20, 3);
  // (des traits de craie, et le coin que le dernier artiste n'a pas fini)
  for (let k = 0; k < 13; k++) { const u = -0.84 + k * 0.14, L = 0.3 + H(k, 47) * 0.28; mark(f, cx + u * (mh ? 0.62 : 0.8), cz + (H(k, 48) - 0.5) * 0.26, 0.014, L * (1 - u * u * 0.55), dk(SEA, 1.2), 0.0075, 0.5); }
  { const g = f.sub(cx + 0.6, 0.76, 0.5); for (let k = 0; k < 5; k++) mark(g, -0.05 + k * 0.034, -0.02 + (k % 2) * 0.012, 0.018, 0.12 - k * 0.012, SEA, 0.005, 0.1); pupil(S, g, 0.13, 0.03, -PI / 2, false, people, { y: 0.008, sit: true, L: [-0.03, 0.02, 0.07], R: [0.03, 0.03, 0.09] }); g.box(0.014, 0.012, 0.03, 0.06, 0.004, 0.02, SEA); g.box(0.05, 0.03, 0.04, 0.17, 0, -0.07, 0xc89a62); for (let k = 0; k < 3; k++) g.box(0.01, 0.012, 0.03, 0.156 + k * 0.014, 0.026, -0.07, [CHALK, SEA, 0xf2c8a0][k]); }
  for (let k = 0; k < 15; k++) wavelet(f, cx + (H(k, 41) - 0.5) * (mh ? 1.05 : 1.35), cz - 0.36 + ((k * 0.382) % 1) * 0.72, 0.024 + H(k, 43) * 0.01);
  // le porche de la cloche : une moitié à nous, une moitié à eux
  f.shell('b', 0.17, 0.54, 0.4, -0.085, 0, -0.62, mh ? P3.lime : o.wall); f.shell('b', 0.17, 0.54, 0.4, 0.085, 0, -0.62, c.wall); f.plate(0.2, 0.3, 0.004, 0, 0.012, -0.42, 0x3a2a24); f.plate(0.18, 0.28, 0.005, 0, 0.014, -0.419, NIGHT, true);
  for (const s of [-1, 1]) { f.box(0.024, 0.34, 0.03, s * 0.112, 0, -0.41, s < 0 ? o.trim : c.accent); f.shell('b', 0.18, 0.03, 0.44, s * 0.09, 0.54, -0.62, s < 0 ? o.trim : c.trim); } f.plate(0.25, 0.03, 0.03, 0, 0.32, -0.42, c.trim);
  for (const s of [-1, 1]) f.box(0.02, 0.24, 0.02, s * 0.07, 0.57, -0.5, s < 0 ? o.accent : c.wood); if (people === 'orient') p.pyramid(0.25, 0.14, 0.24, 0, 0.82, -0.5, mh ? P3.paintBlue : o.roof); else hipRoof(p, 0.24, 0.2, 0.09, 0, 0.82, -0.5, mh ? P3.paintBlue : o.roof, 0, { lod: true, rows: 0, step: 0.2, hips: false });
  twoFlags(p, K, people, 0, -0.68, 0.36, 0.26, 0x8a8a86, 0.8, 0.57);
  // la corde de la cloche a trouvé un amateur : il passe d'une école à l'autre, la cloche sonne
  f.wall(0.02, 0.042, 0.06, 7, 0, 0.7, -0.5, 0xd9b24a); f.tube([0, 0.76, -0.5], [0, 0.79, -0.35], 0.007, IRON, false, 4);
  bob(K, f, 0, 0.78, -0.35, 0, 0.42, 0, (g, k) => { g.tube([0, 0.78, -0.35], [0, 0.2, -0.33], 0.0045, ROPE, false, 3); pupil(k, g, 0, -0.345, 0.2, false, people, { y: 0.26, step: 0.05, L: [-0.012, 0.24, 0.02], R: [0.012, 0.2, 0.02] }); }, 0.3);
  // les pupitres, d'une école à l'autre, et ceux qui sautent ; deux se croisent au milieu
  const ds: [number, number, number][] = mh ? [[-0.32, -0.08, 0.4], [-0.13, 0.05, -0.2], [0.36, 0.0, 0.2], [0.55, -0.1, -0.3], [0.13, -0.05, 0.1]] : [[-0.5, -0.06, 0.4], [-0.27, 0.05, -0.2], [0.0, -0.02, 0.1], [0.26, 0.05, 0.25], [0.5, -0.06, -0.3]];
  ds.forEach(([x, z, r], k) => desk(f, x, z, r, k % 2 ? dk(c.wood, 1.25) : WOOD));
  bob(K, f, ds[1][0] + 0.12, 0.17, 0.03, 0.05, 0.8, 0, (g, k) => pupil(k, g, ds[1][0] + 0.12, 0.03, PI / 2, true, people, { y: 0.17, step: 0.06, L: [-0.09, 0.15, 0.03], R: [0.09, 0.17, 0.02] }));
  bob(K, f, 0.62 * ds[3][0] + 0.04, 0.17, 0.02, 0.05, 0.8, 0.5, (g, k) => pupil(k, g, ds[3][0] - 0.13, 0.03, -PI / 2, false, people, { y: 0.17, step: 0.06, L: [-0.09, 0.17, 0.02], R: [0.09, 0.15, 0.03] }));
  pupil(S, f, ds[0][0], ds[0][1], PI / 2 - 0.3, false, people, { y: 0.099, L: [-0.05, 0.14, 0.05], R: [0.05, 0.13, 0.05] }); pupil(S, f, ds[4][0], ds[4][1], -PI / 2 + 0.2, true, people, { y: 0.099, L: [-0.08, 0.08, 0], R: [0.08, 0.1, 0] });
  // les deux maîtres sur la même chaise, dos à dos : la seule qui reste
  { const g = f.sub(cx, 0.36, 0.25); for (const s of [-1, 1]) for (const t of [-1, 1]) g.box(0.014, 0.1, 0.014, s * 0.045, 0, t * 0.045, dk(WOOD, 0.8)); g.box(0.115, 0.014, 0.115, 0, 0.1, 0, WOOD); for (const s of [-1, 1]) g.box(0.012, 0.13, 0.012, s * 0.045, 0.114, -0.052, dk(WOOD, 0.8)); g.box(0.1, 0.03, 0.01, 0, 0.2, -0.052, WOOD);
    folk(K, g, -0.022, 0.0, -PI / 2, d.mine, { y: 0.114, hat: 'top', beard: [0xd8d0c4, 0.05], L: [-0.1, 0.25, 0.02], R: [0.05, 0.31, 0.03], work: { s: 1, amp: 0.25, freq: 1.1, tool: (h, m) => h.box(0.05, 0.036, 0.012, m[0], m[1], m[2], 0x8a3a2a) } });
    ally(K, g, 0.03, 0.0, PI / 2, people, a, { y: 0.114, L: [-0.05, 0.19, 0.03], R: [0.1, 0.1, 0.02], work: { s: -1, amp: 0.25, freq: 1.3, phase: 0.4, tool: (h, m) => h.tube(m, [m[0] - 0.02, m[1] + 0.13, m[2] + 0.05], 0.004, 0xd8b070, false, 3) } }); }
  // les requins de carton tournent autour, la poule aussi
  { const t = K.turn([cx, f.base, 0.36], [0, -1, 0], 0.05), q = new Lean(t, 0, 0, 0, 1, 0), fl = pal(people, 3).flag;
    for (const [k, r] of [[0, 0.2], [1, 0.21], [2, 0.19]]) { const an = (k / 3) * PI * 2, g = q.sub(Math.cos(an) * r, Math.sin(an) * r, -an - PI / 2); if (k < 2) shark(g, k ? fl : 0x3a5a9a, k ? 0x221c1a : 0x8a5a30, k && people === 'orient' ? 0xc89870 : 0xf0c8a4, CARD); else { hen(g, 0, 0, 0, 0xf0e8d8); fin(g, -0.004, 0.034, 0, 0.72, CARD); } } }
  // le radeau : la porte de la classe, un drap pour voile ; les deux font route, l'un pagaie au balai
  { const g = f.sub(cx + 0.5, 0.52, -0.35); g.box(0.3, 0.022, 0.17, 0, 0.012, 0, dk(c.accent, 0.95)); for (const s of [-1, 1]) g.shell('b', 0.12, 0.006, 0.12, s * 0.07, 0.034, 0, dk(c.accent, 0.75)); g.ball(0.012, 0.125, 0.045, 0.05, 0xd9b24a); g.box(0.014, 0.42, 0.014, -0.02, 0.034, 0, WOOD); g.box(0.012, 0.012, 0.25, -0.02, 0.41, 0, WOOD);
    { const pos: number[] = [], n = 4, P = (i: number, j: number): V3 => [-0.012 + Math.sin((j / n) * PI) * 0.05, 0.13 + j * (0.29 / n), -0.115 + i * 0.23]; for (let j = 0; j < n; j++) pos.push(...P(0, j), ...P(1, j), ...P(1, j + 1), ...P(0, j), ...P(1, j + 1), ...P(0, j + 1), ...P(0, j), ...P(1, j + 1), ...P(1, j), ...P(0, j), ...P(0, j + 1), ...P(1, j + 1)); soup(g, pos, 0, 0, 0, CHALK); }
    for (const z of [-0.065, 0.0, 0.065]) facet(g, [[0.028, 0.19, z - 0.014], [0.028, 0.19, z + 0.014], [0.04, 0.345, z + 0.014], [0.04, 0.345, z - 0.014]].map((q) => [q[0] + 0.006, q[1], q[2]] as V3), SAIL, true);
    pupil(S, g, 0.1, 0, PI / 2, true, people, { y: 0.034, hat: 'top', hatColor: 0xf0ead8, L: [-0.03, 0.17, 0.05], R: [0.05, 0.1, 0.03] }); pupil(K, g, -0.11, 0.05, PI / 2 + 0.5, false, people, { y: 0.034, L: [-0.02, 0.1, 0.05], R: [0.05, 0.12, 0.04], work: { s: 1, amp: 0.4, freq: 0.6, tool: (h, m) => { h.tube([m[0], m[1] + 0.08, m[2] - 0.03], [m[0] + 0.03, m[1] - 0.14, m[2] + 0.05], 0.005, ROPE, false, 4); h.box(0.05, 0.04, 0.02, m[0] + 0.032, m[1] - 0.17, m[2] + 0.055, 0xd8b050); } } }); }
  // le banc des rameurs, retourné : trois à la file, une règle pour rame
  { const g = f.sub(mh ? -0.2 : -0.5, mh ? 0.66 : 0.47, mh ? 0.15 : 0.35); g.box(0.4, 0.022, 0.09, 0, 0.05, 0, dk(WOOD, 1.1)); for (const s of [-1, 1]) g.box(0.02, 0.05, 0.08, s * 0.14, 0, 0, dk(WOOD, 0.75)); facet(g, [[0.2, 0.05, -0.045], [0.2, 0.05, 0.045], [0.28, 0.1, 0]], dk(WOOD, 1.1), true);
    for (let k = 0; k < 3; k++) pupil(K, g, -0.12 + k * 0.12, 0, PI / 2, k !== 1, people, { y: 0.072, sit: true, L: [-0.05, 0.05, 0.05], R: [0.05, 0.06, 0.05], work: { s: k % 2 ? -1 : 1, amp: 0.5, freq: 0.7, phase: 0.05, axis: [1, 0, 0], tool: (h, m) => { const q = k % 2 ? -1 : 1; h.tube(m, [m[0] + q * 0.12, m[1] - 0.1, m[2] - 0.01], 0.006, 0xe8c878, false, 4); } } }); }
  // la cuisinière porte le goûter, un tabouret après l'autre ; le chien, lui, marche sur l'eau
  { const g = f.sub(cx - 0.24, 0.71, -0.1); for (const [x, y] of [[0, 0], [0.13, 0.11]]) { const h = up(g, y); h.cup(0.04, 0.036, 0.016, 7, x, 0.07, 0, WOOD); for (let k = 0; k < 3; k++) h.tube([x + Math.sin(k * 2.1) * 0.024, 0.07, Math.cos(k * 2.1) * 0.024], [x + Math.sin(k * 2.1) * 0.036, 0, Math.cos(k * 2.1) * 0.036], 0.005, dk(WOOD, 0.75), false, 3); }
    const w = ally(S, g, 0, 0, PI / 2, people, a, { y: 0.086, apron: CHALK, L: [-0.045, 0.19, 0], R: [0.03, 0.1, 0.08] }); w.cyl(0.07, 0.06, 0.012, 8, 0, 0.275, 0, 0xd8b070); for (let k = 0; k < 6; k++) w.ball(0.018, Math.sin(k) * 0.04, 0.296, Math.cos(k) * 0.04, [0xe8b45a, 0xd89a48][k % 2], false, 1, 0.7, 1); }
  hound(f, cx + 0.2, 0.68, 0.5, 0xb87a48);
  // un naufragé, une main en l'air ; ses camarades à la porte n'osent pas descendre
  { const g = f.sub(cx + 0.36, 0.22, 0.6, 0.74); g.box(0.12, 0.034, 0.056, 0, 0, 0, 0x3a5a9a); g.box(0.034, 0.034, 0.034, 0.08, 0.004, 0, 0xf0c8a4); g.box(0.014, 0.036, 0.036, 0.1, 0.004, 0, 0x4a3426); g.tube([0.04, 0.03, 0.02], [0.05, 0.13, 0.05], 0.011, 0x3a5a9a, false, 4); g.box(0.018, 0.018, 0.018, 0.05, 0.13, 0.05, 0xf0c8a4); for (const s of [-1, 1]) g.box(0.08, 0.02, 0.02, -0.1, 0, s * 0.016, 0x5a4a3c); }
  pupil(S, f, 0.39, -0.24, 0, false, people, { L: [-0.02, 0.16, 0.05], R: [0.02, 0.16, 0.05] }); pupil(S, f, 0.3, -0.27, 0.4, true, people, {}); if (!mh) pupil(S, f, -0.39, -0.24, 0.1, false, people, { R: [0.06, 0.2, 0.03] });
  for (const [x, z, q] of [[-0.23, -0.36, 0x8a3a2a], [0.2, -0.34, 0x3a5a8a], [0.14, -0.33, 0x6a4a2a], [-0.17, -0.34, 0xd8a03a]]) { f.box(0.055, 0.045, 0.026, x, 0, z, q, false, 0, x * 5); f.box(0.02, 0.01, 0.028, x, 0.02, z, 0xd9b24a, false, 0, x * 5); }
  // derrière : pendant ce temps, l'un des nôtres fait le mur aux draps noués, l'un des leurs lui tend les bras
  if (!mh) { for (const x of [-0.75, -0.54, -0.33]) for (const y of [0.09, 0.35]) backWin(f, x, y, -0.922, 0.08, 0.13, o.trim); let q: V3 = [-0.54, 0.36, -0.945]; for (let k = 1; k <= 4; k++) { const n: V3 = [-0.54 + (k % 2 ? 0.014 : -0.01), 0.36 - k * 0.072, -0.95]; f.tube(q, n, 0.011, k % 2 ? CHALK : 0xc8d4e4, false, 4); f.ball(0.015, ...n, CHALK); q = n; } pupil(S, f, -0.54, -0.975, 0, true, people, { y: 0.16, step: 0.02, L: [-0.01, 0.2, 0.02], R: [0.012, 0.15, 0.02] }); pupil(S, f, -0.4, -0.98, -1.4, false, people, { L: [-0.03, 0.15, 0.06], R: [0.03, 0.15, 0.06] }); }
  // devant : notre muret de brique, leur balustrade ; les arbres des deux îles
  if (!mh) { f.box(0.72, 0.07, 0.035, -0.56, 0, 0.93, o.wall); f.box(0.74, 0.014, 0.05, -0.56, 0.07, 0.93, o.trim); ourTree(p, -0.86, 0.72, 0.6); } rail(p, 0.72, 0.56, 0, 0.93, 0, people === 'orient' ? c.trim : c.accent, 0.09, 0.12); tree(p, people, 0.87, 0.0, 0.62, 1); lamp(p, people, a, 0.24, 0.9, 0.3); lamp(p, people, a, -0.2, 0.9, 0.3);
  tufts(f, [[0.9, 0.86], [-0.92, 0.9], [0.93, -0.28], [-0.94, -0.26]]);
}

// ---------- Âge 4 : la marelle jusqu'au ciel ----------

const ARC = 0.8, AZ = 0.3, NS = 8;
/** Un point de l'arche : `t` de 0 (au pied) à 1 (au sommet), `s` le côté (-1 le nôtre) */
const arc = (s: number, t: number): [number, number] => [s * ARC * (1 - t) + s * 0.05 * Math.sin(t * PI), 0.97 * (0.55 * t + 0.45 * Math.sin((t * PI) / 2))];
/** Un nuage de bois peint : des boules basses serrées, `d` : leur finesse */
function cloud(f: Lean, x: number, y: number, z: number, s: number, c: number, d = 1) {
  for (const [u, v, w, r] of [[0, 0.02, 0, 0.15], [-0.16, -0.01, 0.02, 0.115], [0.16, -0.01, 0.01, 0.12], [-0.07, 0, 0.1, 0.105], [0.09, 0, 0.1, 0.1], [0.03, 0, -0.1, 0.11], [-0.27, -0.03, 0, 0.07], [0.27, -0.03, 0, 0.075]]) f.ball(r * s, x + u * s, y + v * s, z + w * s, w > 0.05 ? dk(c, 0.97) : c, false, 1, 0.62, 1, d);
}

function hopscotch(p: Parts, a: number, people: People, K: ConcessionKit, v: number) {
  const f = yard(p, K), c = pal(people, a), o = ours(a), S = still(K), d = dress(people, a), RAIN = [0xe0503c, 0xf0883a, 0xf2c23a, 0x6eb04a, 0x3a94b8, 0x5a6ac8, 0xa85ab0, 0xe87aa0], TUBE = [0xf0eee6, 0xd8503c, 0xf0c040][v], MAT = [0x4a7ac0, 0xd87a3a, 0x5a9a5a][v], mh = !!K.ourSide;
  ground(f, 0, 0.27, 0.96, 0.72, c.ground, 9041, -0.006, 24, 8); cobbles(f, -0.92, 0.92, -0.3, 0.92, 9, 6, c.ground2, 9042, 0.2);
  wings(p, K, a, people);
  // le porche vitré, l'horloge des deux écoles : une seule récréation
  f.shell('b', 0.34, 0.5, 0.4, 0, 0, -0.64, o.trim); f.plate(0.28, 0.42, 0.006, 0, 0.02, -0.44, c.glass, true); for (const x of [-0.07, 0.07]) f.plate(0.01, 0.42, 0.012, x, 0.02, -0.44, c.metal); f.shell('b', 0.17, 0.05, 0.46, -0.085, 0.48, -0.62, o.accent); f.shell('b', 0.17, 0.05, 0.46, 0.085, 0.48, -0.62, c.accent);
  { const g = up(f, 0.68).sub(0, -0.44); g.add(new THREE.CylinderGeometry(0.105, 0.105, 0.05, 14).rotateX(PI / 2), 0, 0, 0, o.trim); g.add(new THREE.CircleGeometry(0.09, 14), 0, 0, 0.027, 0xf6f0e0, true); g.plate(0.01, 0.06, 0.004, 0, 0, 0.03, 0x2a2a2e); g.shell('b', 0.045, 0.01, 0.004, 0.02, -0.005, 0.03, 0x2a2a2e); f.box(0.03, 0.1, 0.03, 0, 0.5, -0.45, o.trim); }
  // l'arche : deux tubes sous les cases, leurs poteaux ; chaque case a sa couleur et ses points, une case, puis deux
  for (const s of [-1, 1]) {
    for (const z of [-0.075, 0.075]) for (let k = 0; k < 6; k++) { const A = arc(s, k / 6), B = arc(s, (k + 1) / 6); if (k) f.tube([A[0], A[1] - 0.075, AZ + z * 0.8], [B[0], B[1] - 0.075, AZ + z * 0.8], 0.012, TUBE, false, 5); else f.tube([A[0] * 0.95, 0, AZ + z * 0.8], [B[0], B[1] - 0.075, AZ + z * 0.8], 0.012, TUBE, false, 5); }
    for (const t of [0.34, 0.7]) { const A = arc(s, t); for (const z of [-0.075, 0.075]) f.tube([A[0], A[1] - 0.07, AZ + z * 0.8], [A[0] + s * 0.03, 0, AZ + z * 1.9], 0.009, dk(TUBE, 0.85), false, 4); }
    for (let k = 0; k < NS; k++) {
      const t = (k + 0.5) / NS, [x, y] = arc(s, t), two = k % 3 === 2, col = RAIN[k % 8];
      for (const z of two ? [-0.066, 0.066] : [0]) { f.shell('', 0.115, 0.018, two ? 0.122 : 0.17, x, y, AZ + z, col); f.add(new THREE.RingGeometry(two ? 0.05 : 0.058, two ? 0.06 : 0.07, 4).rotateX(-PI / 2).rotateY(PI / 4), x, y + 0.0195, AZ + z, CHALK); }
      for (let i = 0; i <= Math.min(k, 4); i++) mark(f, x + [0, -0.022, 0.022, -0.022, 0.022][i], AZ + (two ? -0.066 : 0) + [0, -0.022, 0.022, 0.022, -0.022][i], 0.011, 0.011, CHALK, y + 0.0195);
    }
    // de la porte de chaque école jusqu'au pied, les mêmes cases, à la craie
    for (let k = 0; k < 4; k++) { const x = s * (0.39 + k * 0.125), z = -0.18 + k * 0.13; mark(f, x, z, 0.125, 0.125, CHALK, 0.003, -s * 0.8); mark(f, x, z, 0.1, 0.1, RAIN[(k + 4) % 8], 0.006, -s * 0.8); }
  }
  // le ciel : un nuage, leurs drapeaux et les nôtres, ceux qui sont arrivés
  { const top = 1.0; cloud(f, 0, top, AZ, 1, 0xfaf8f4); twoFlags(p, K, people, 0, AZ - 0.08, 0.34, 0.24, c.metal, 0.9, top + 0.06);
    pupil(S, f, -0.05, AZ + 0.08, 0.3, true, people, { y: top + 0.085, sit: true, L: [-0.07, 0.13, 0.03], R: [0.04, 0.05, 0.05] }); pupil(S, f, 0.05, AZ + 0.08, -0.2, false, people, { y: top + 0.085, sit: true, L: [-0.03, 0.06, 0.06], R: [0.07, 0.14, 0.02] });
    { const g = up(f, top + 0.1).sub(0.17, AZ + 0.02, 0.4, 0.74); g.box(0.1, 0.034, 0.055, 0, 0, 0, pal(people, 3).flag); g.box(0.034, 0.034, 0.034, 0.07, 0, 0, 0xc89870); g.box(0.014, 0.036, 0.036, 0.09, 0, 0, 0x221c1a); g.box(0.075, 0.02, 0.02, -0.085, 0, 0.012, 0xe8dcc4); g.tube([-0.05, 0.02, -0.01], [-0.1, 0.075, -0.012], 0.011, 0xe8dcc4, false, 4); } }
  // ceux qui montent : à cloche-pied, chacun par son chemin
  const hop = (s: number, k: number, mine: boolean, ph: number, o2: FolkO = {}) => { const [x, y] = arc(s, (k + 0.5) / NS); bob(K, f, x, y, AZ, 0.045, 0.85, ph, (g, q) => pupil(q, g, x, AZ, -s * PI / 2, mine, people, { y: y + 0.018, step: k % 3 === 2 ? 0.02 : 0.035, L: [-0.08, 0.15, 0.02], R: [0.08, 0.14, 0.02], ...o2 })); };
  hop(-1, 1, false, 0); hop(-1, 6, true, 0.4); hop(1, 0, true, 0.2); hop(1, 6, false, 0.6); hop(1, 3, false, 0.85);
  // notre maître est resté sur un pied, case quatre : le chat dort sur la cinq
  { const [x, y] = arc(-1, 3.5 / NS), g = folk(K, f, x, AZ, PI / 2, d.mine, { y: y + 0.018, step: 0.001, legs: 0x4a4a52, bald: true, beard: [0xe8e2d8, 0.03, 0.036], L: [-0.11, y + 0.2, 0.01], R: [0.11, y + 0.16, 0.01], work: { s: 1, amp: 0.35, freq: 0.9, axis: [0, 0, 1] } }); g.tube([0.013, y + 0.09, 0.01], [0.02, y + 0.06, 0.07], 0.013, 0x4a4a52, false, 4);
    const [cx, cy] = arc(-1, 4.5 / NS), h = up(f, cy + 0.018).sub(cx, AZ, 0.6); h.ball(0.032, 0, 0.016, 0, 0xe8963a, false, 1.25, 0.6, 0.9); h.ball(0.016, 0.03, 0.02, 0.014, 0xe8963a); for (const e of [-1, 1]) h.cone(0.005, 0.012, 3, 0.03 + e * 0.007, 0.03, 0.014, 0xc8762a); h.tube([-0.036, 0.008, 0], [-0.01, 0.006, 0.036], 0.006, 0xc8762a, false, 3); }
  // leur maîtresse vise encore la case un ; la file de chaque école
  ally(K, f, 0.62, 0.62, -0.7, people, a, { L: [-0.04, 0.09, 0.03], R: [0.05, 0.16, 0.07], work: { s: 1, amp: 0.5, freq: 0.7, tool: (h, m) => h.ball(0.016, m[0], m[1] + 0.014, m[2] + 0.014, 0x6a6a72) } });
  if (!mh) { pupil(S, f, -0.9, 0.43, PI, true, people, { R: [0.05, 0.18, 0.02] }); pupil(S, f, -0.85, 0.54, PI, false, people); } pupil(S, f, 0.9, 0.46, PI, false, people, { L: [-0.05, 0.18, 0.02] }); pupil(S, f, 0.85, 0.57, PI + 0.2, true, people); pupil(S, f, -0.42, -0.16, 0.9, true, people, { step: 0.05 }); pupil(S, f, 0.44, -0.12, -0.6, false, people, { step: 0.05 });
  // sous l'arche : le gros matelas, au cas où, et celui qui l'a trouvé ; un palet dans la soupe
  { const g = f.sub(-0.02, 0.32, 0.12); g.shell('b', 0.5, 0.055, 0.32, 0, 0, 0, MAT); g.shell('b', 0.5, 0.01, 0.05, 0, 0.055, 0, CHALK); g.box(0.12, 0.034, 0.05, -0.05, 0.062, 0.06, 0x6a5a4a); g.box(0.032, 0.032, 0.032, 0.03, 0.062, 0.06, 0xe8b894); g.shell('b', 0.05, 0.008, 0.05, 0.035, 0.09, 0.06, 0x3a5a8a); hound(g, 0.14, -0.06, 2.6, 0xe8dcc8, 0.06); }
  { const g = f.sub(0.24, 0.8, 0.15); g.box(0.36, 0.014, 0.1, 0, 0.09, 0, c.wood); for (const s of [-1, 1]) g.box(0.014, 0.09, 0.09, s * 0.15, 0, 0, dk(c.wood, 0.75)); for (const [z, y] of [[0.1, 0.05], [-0.1, 0.05]]) g.box(0.36, 0.012, 0.045, 0, y, z, dk(c.wood, 1.1));
    pupil(S, g, -0.09, -0.1, 0, true, people, { y: 0.062, sit: true, L: [-0.05, 0.16, 0.02], R: [0.05, 0.16, 0.02] }); pupil(S, g, 0.09, 0.1, PI, false, people, { y: 0.062, sit: true, L: [-0.03, 0.07, 0.05], R: [0.05, 0.09, 0.04] }); for (const x of [-0.09, 0.09]) g.cup(0.024, 0.016, 0.016, 7, x, 0.104, 0, x < 0 ? 0xf2f0ea : d.flag); g.ball(0.015, -0.09, 0.124, 0, 0x6a6a72); for (let k = 0; k < 4; k++) g.box(0.008, 0.008, 0.008, -0.09 + Math.cos(k * 1.6) * 0.03, 0.13 + (k % 2) * 0.014, Math.sin(k * 1.6) * 0.03, 0xe89a3a); }
  // la guirlande d'un toit à l'autre, les arbres, les lampes, la clôture basse
  for (let k = 0; k < 7; k++) f.ball(0.022, -0.36 + k * 0.12, 0.47 - Math.sin(((k + 0.5) / 7) * PI) * 0.06, -0.24, RAIN[k], true); f.tube([-0.42, 0.5, -0.27], [0, 0.43, -0.24], 0.003, IRON, false, 3); f.tube([0, 0.43, -0.24], [0.42, 0.5, -0.27], 0.003, IRON, false, 3);
  if (!mh) { ourTree(p, -0.87, 0.78, 0.5); f.box(0.5, 0.05, 0.05, -0.46, 0, 0.92, o.accent); } tree(p, people, 0.9, -0.06, 0.6, 1); f.box(0.5, 0.05, 0.05, 0.6, 0, 0.92, c.accent); lamp(p, people, a, 0.27, 0.92, 0.34); lamp(p, people, a, -0.14, 0.92, 0.34);
  tufts(f, [[0.93, 0.88], [-0.94, 0.86], [0.95, -0.28], [-0.94, -0.26]]);
}

// ---------- Âge 5 : le téléphone ----------

/** Une boîte de conserve couchée, le fond vers -x local et l'ouverture vers +x : côtes, étiquette, rebords, l'intérieur */
function can(f: Lean, r: number, L: number, label: number, metal: number, seg = 16) {
  const ring = (a: number, b: number, x0: number, x1: number, c: number, glow: boolean | 'neon' = false) => f.add(new THREE.CylinderGeometry(a, b, x1 - x0, seg, 1, true).rotateZ(-PI / 2), (x0 + x1) / 2, r, 0, c, glow);
  ring(r, r, -L / 2, -L * 0.3, metal); ring(r * 1.012, r * 1.012, -L * 0.3, L * 0.3, label); ring(r, r, L * 0.3, L / 2, metal); for (const x of [-L / 2, L / 2 - 0.02]) ring(r * 1.05, r * 1.05, x, x + 0.02, dk(metal, 0.86));
  f.add(new THREE.CircleGeometry(r * 1.05, seg).rotateY(-PI / 2), -L / 2, r, 0, dk(metal, 0.92)); f.add(new THREE.RingGeometry(r * 0.55, r * 0.62, seg).rotateY(-PI / 2), -L / 2 - 0.002, r, 0, dk(metal, 0.7));
  f.add(new THREE.RingGeometry(r * 0.94, r * 1.05, seg).rotateY(PI / 2), L / 2, r, 0, metal); f.add(new THREE.CylinderGeometry(r * 0.94, r * 0.94, L * 0.7, seg, 1, true).rotateZ(-PI / 2).scale(-1, 1, 1), L * 0.15, r, 0, dk(metal, 0.55)); f.add(new THREE.CircleGeometry(r * 0.94, seg).rotateY(PI / 2), -L * 0.2, r, 0, NIGHT, true);
}
/** Une souris de lumière */
function mouse(g: Lean, x: number, y: number, z: number, s: number, c: number) { const h = up(g, y).sub(x, z, 0, s); h.ball(0.04, 0, 0, 0, c, 'neon', 1.3, 0.85, 0.85); h.ball(0.026, 0.055, 0.008, 0, c, 'neon'); for (const e of [-1, 1]) h.ball(0.018, 0.044, 0.034, e * 0.02, c, 'neon', 0.5, 1, 1); h.tube([-0.05, 0, 0], [-0.12, 0.04, 0], 0.005, c, 'neon', 3); }
/** Un éléphant de lumière, tourné vers +x local */
function jumbo(g: Lean, x: number, y: number, z: number, ry: number, s: number, c: number) {
  const h = up(g, y).sub(x, z, ry, s), e = dk(c, 0.72); h.ball(0.16, 0, 0.24, 0, c, 'neon', 1.25, 0.92, 0.9, 1); h.ball(0.095, 0.21, 0.3, 0, c, 'neon', 1, 1, 0.95, 1);
  for (const q of [-1, 1]) { h.ball(0.085, 0.17, 0.31, q * 0.095, e, 'neon', 0.35, 1.05, 0.8, 0); for (const u of [-0.1, 0.1]) h.wall(0.04, 0.046, 0.17, 7, u, 0, q * 0.07, c, 'neon'); h.tube([0.27, 0.25, q * 0.04], [0.36, 0.26, q * 0.05], 0.011, 0xf4f0e0, 'neon', 4); h.box(0.012, 0.02, 0.006, 0.28, 0.32, q * 0.055, 0x1a2a3a); }
  h.tube([0.28, 0.27, 0], [0.34, 0.14, 0], 0.034, c, 'neon', 6); h.tube([0.34, 0.14, 0], [0.42, 0.11, 0], 0.027, c, 'neon', 6); h.tube([0.42, 0.11, 0], [0.47, 0.17, 0], 0.02, c, 'neon', 5); h.tube([-0.19, 0.27, 0], [-0.25, 0.15, 0], 0.008, e, 'neon', 3);
}

function phone(p: Parts, a: number, people: People, K: ConcessionKit, v: number) {
  const f = yard(p, K), c = pal(people, a), o = ours(a), or = people === 'orient', S = still(K), d = dress(people, a), mh = !!K.ourSide, LINE = [0xffd24a, 0xff9a5a, 0xf0a0d0][v], HOLO = [0x3a8cbc, 0x7464c8, 0x3a9c86][v], TIN = 0xc4ccd2, flag = pal(people, 3).flag;
  ground(f, 0, 0.27, 0.96, 0.72, c.ground, 9051, -0.006, 24, 8); cobbles(f, -0.92, 0.92, -0.3, 0.92, 8, 5, c.ground2, 9052, 0.3);
  if (K.ourSide) K.ourSide(p, a); else ourWing(p, K, a, -0.54, -0.62, 0.72, 0.6, { floors: 2, fh: 0.26, door: 0.15 });
  allyWing(p, people, a, 0.54, -0.62, 0.72, 0.6, { floors: 2, fh: 0.26, door: -0.15, roof: false, back: true }); if (!or) hipRoof(p, 0.34, 0.26, 0.09, 0.39, 0.27, -0.24, c.roof, 0, { lod: true, rows: 0, step: 0.2, hips: false });
  // le porche : une porte de lumière, deux montants, un à chacun, sous nos deux drapeaux
  f.shell('b', 0.34, 0.44, 0.36, 0, 0, -0.66, o.wall); f.plate(0.26, 0.38, 0.006, 0, 0.012, -0.48, c.glass, true); for (const s of [-1, 1]) f.box(0.045, 0.46, 0.06, s * 0.15, 0, -0.47, s < 0 ? 0x3a5a9a : flag); f.shell('b', 0.36, 0.03, 0.42, 0, 0.44, -0.65, o.trim);
  twoFlags(p, K, people, 0, -0.62, 0.26, 0.2, c.metal, 0.8, 0.47);
  // les deux boîtes de conserve sur leurs cales, l'ouverture tournée vers dehors
  const RY = mh ? 0.72 : 0.6, cans: [number, number, number, number][] = [[-0.6, RY, -0.57, -2.42], [0.6, 0.6, -0.57, -0.52]];
  cans.forEach(([x, y, z, ry], i) => { const g = up(f, y).sub(x, z, ry); for (const u of [-0.12, 0.12]) g.box(0.04, 0.05, 0.3, u, -0.01, 0, dk(i ? c.accent : o.accent, 0.8)); const h = up(g, 0.03); can(h, 0.2, 0.42, i ? flag : 0x3a5a9a, TIN);
    // l'étiquette : un poisson chez nous, une grenade chez eux
    for (const an of [0.5, -0.5]) { const q = [0, 0.2 + Math.cos(an) * 0.204, Math.sin(an) * 0.204] as V3; if (i) h.ball(0.045, ...q, 0xf4e0c0, false, 1, 0.5, 1); else { h.ball(0.045, ...q, 0xf4f0e4, false, 1.3, 0.4, 0.7); h.ball(0.026, q[0] - 0.07, q[1], q[2], 0xf4f0e4, false, 0.7, 0.4, 1.2); } } });
  // le fil de lumière, qui vibre : une onde qui tourne sur elle-même
  { const A: V3 = [-0.4, RY + 0.24, -0.68], B: V3 = [0.42, 0.84, -0.68], n = 12, t = K.turn([0, (A[1] + B[1]) / 2 + f.base, -0.68], [1, 0, 0], 1.4), q = new Lean(t, 0, 0, 0, 1, 0), tilt = (B[1] - A[1]) / 2; const P = (k: number): V3 => { const u = -1 + (2 * k) / n; return [u * 0.41, u * tilt * 0.2, Math.sin(k * 1.55) * 0.06 * (1 - u * u)]; }; for (let k = 0; k < n; k++) q.tube(P(k), P(k + 1), 0.011, LINE, 'neon', 4); for (const u of [0, n]) q.ball(0.026, ...P(u), IRON); }
  // chez nous on dit « souris », chez eux il sort un éléphant
  { const y = RY, k = mh ? 0.03 : 0; f.box(0.1, 0.07, 0.1, -0.76, y - 0.02 + k, -0.33, 0xd8a03a); const g = pupil(S, f, -0.76, -0.33, PI - 0.9, true, people, { y: y + 0.05 + k, L: [-0.03, 0.14, 0.05], R: [0.03, 0.14, 0.05] }); void g; mouse(f, -0.83, y + 0.36, -0.28, 1.1, LINE); }
  jumbo(f, 0.56, 0.62, 0.05, -0.75, 1, HOLO); f.add(new THREE.RingGeometry(0.13, 0.15, 16).rotateX(-PI / 2), 0.56, 0.6, 0.05, LINE, 'neon'); f.add(new THREE.RingGeometry(0.2, 0.215, 16).rotateX(-PI / 2), 0.56, 0.57, 0.05, LINE, 'neon'); for (const [k, r] of [[0, 0.09], [1, 0.13]]) tilted(up(f, 0.83), 0.8 + k * 0.05, 0, -0.45 + k * 0.05, -0.52, 0, (g) => g.add(new THREE.TorusGeometry(r, 0.006, 3, 12).rotateY(PI / 2), 0, 0, 0, LINE), true);
  // dans la cour, le même mot de bouche à oreille : à chaque élève, il grossit
  const X0 = mh ? -0.3 : -0.62, n = mh ? 6 : 7; for (let k = 0; k < n; k++) { const t = k / (n - 1), x = X0 + t * (0.5 - X0), z = 0.16 + Math.sin(t * PI) * 0.26, r = 0.55 - t * 1.1; pupil(K, f, x, z, PI / 2 - 0.35 - r * 0.3, k % 2 === 0, people, { step: 0.02, L: [-0.02, 0.14, 0.06], R: [0.03, 0.15, 0.06], look: { amp: 0.14, freq: 0.6, phase: t } }); f.ball(0.012 + t * 0.042, x + 0.05, 0.19 + t * 0.1, z - 0.01, LINE, 'neon', 1, 1, 1, t > 0.5 ? 1 : 0); }
  // les deux maîtres au bout : le nôtre note tout, la leur n'en croit pas ses oreilles
  { const g = folk(K, f, 0.68, 0.24, -0.9, d.mine, { hair: 0xd8d0c4, long: true, skirt: 0x5a6a8a, L: [-0.02, 0.1, 0.06], R: [0.03, 0.12, 0.06], work: { s: 1, amp: 0.2, freq: 2.2 } }); g.box(0.06, 0.004, 0.044, -0.01, 0.104, 0.075, LINE, 'neon'); ally(K, f, 0.82, 0.36, -1.2, people, a, { L: [-0.05, 0.19, 0.01], R: [0.05, 0.19, 0.01] }); }
  // un petit offre une cacahuète à l'éléphant ; un autre a compris qu'il fallait courir
  pupil(S, f, 0.86, 0.08, -0.5, true, people, { L: [-0.03, 0.06, 0.02], R: [0.03, 0.2, 0.05] }).box(0.014, 0.022, 0.012, 0.03, 0.2, 0.05, 0xd8a860); pupil(S, f, 0.5, 0.66, 0.5, false, people, { step: 0.06, L: [-0.06, 0.2, 0.02], R: [0.06, 0.2, 0.02] });
  // de leur côté, celui qui écoutait a reculé d'un bond ; un chemin de lumière part de chaque porte, les deux se rejoignent
  pupil(S, f, 0.84, -0.34, -2.6, false, people, { y: 0.6, step: 0.045, L: [-0.045, 0.13, 0], R: [0.045, 0.13, 0] });
  for (const s of [-1, 1]) { const q = s < 0 ? 0x3a7ac8 : dk(flag, 1.1), x = s * 0.39; if (s < 0 && mh) continue; for (const [u, w, L, d2] of [[x, -0.02, 0.016, 0.44], [x * 0.69, 0.55, 0.016, 0.46]] as const) mark(f, u, w - (u === x ? 0.06 : 0.2), L, d2 * (u === x ? 0.85 : 0.72), q, 0.004, u === x ? 0 : -s * 0.82, 'neon'); }
  f.add(new THREE.RingGeometry(0.1, 0.118, 18, 1, PI / 2, PI).rotateX(-PI / 2), 0.03, 0.005, 0.6, mh ? dk(flag, 1.1) : 0x3a7ac8, 'neon'); f.add(new THREE.RingGeometry(0.1, 0.118, 18, 1, -PI / 2, PI).rotateX(-PI / 2), 0.03, 0.005, 0.6, dk(flag, 1.1), 'neon');
  // la bobine du fil : le robot réparateur s'y est pris, le chat aide
  { const g = f.sub(mh ? -0.12 : -0.42, 0.72, 0.4); for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.13, 0.13, 0.022, 12).rotateZ(PI / 2), s * 0.1, 0.13, 0, or ? 0xe8dcc0 : 0xe8d0a8); } g.add(new THREE.CylinderGeometry(0.095, 0.095, 0.18, 10, 1, true).rotateZ(PI / 2), 0, 0.13, 0, LINE, 'neon'); for (const x of [-0.05, 0, 0.05]) g.add(new THREE.TorusGeometry(0.096, 0.004, 3, 12).rotateY(PI / 2), x, 0.13, 0, dk(LINE, 0.7));
    const r = g.sub(0.34, 0.02, -0.5); r.box(0.07, 0.08, 0.06, 0, 0.05, 0, 0xf0f2f0); r.shell('b', 0.055, 0.045, 0.05, 0, 0.14, 0, 0xf0f2f0); r.plate(0.044, 0.024, 0.004, 0, 0.15, 0.025, 0xff7a5a, 'neon'); for (const s of [-1, 1]) { r.wall(0.014, 0.018, 0.05, 6, s * 0.02, 0, 0, 0x8a9298); r.tube([s * 0.035, 0.115, 0], [s * 0.07, 0.17, 0.03], 0.008, 0x8a9298, false, 4); } r.tube([0, 0.185, 0], [0.01, 0.21, 0], 0.003, 0x8a9298, false, 3);
    for (const [y, q] of [[0.066, 0.05], [0.09, -0.04], [0.112, 0.03], [0.165, -0.05]]) { const w = y > 0.14 ? 0.034 : 0.046; const P: V3[] = [[-w, y, w], [w, y + q * 0.3, w], [w, y, -w], [-w, y - q * 0.3, -w]]; P.forEach((A, i) => r.tube(A, P[(i + 1) % 4], 0.0045, LINE, 'neon', 3)); }
    g.tube([0.08, 0.05, 0.06], [0.2, 0.006, 0.12], 0.0045, LINE, 'neon', 3); g.tube([0.2, 0.006, 0.12], [0.3, 0.08, 0.05], 0.0045, LINE, 'neon', 3);
    const h = g.sub(0.17, 0.17, 0.6); h.ball(0.026, 0, 0.034, 0, 0x4a4650, false, 1.4, 0.9, 0.8); h.ball(0.018, 0.04, 0.056, 0, 0x4a4650); for (const e of [-1, 1]) { h.cone(0.006, 0.014, 3, 0.042, 0.068, e * 0.009, 0x4a4650); h.tube([0.03, 0.03, e * 0.01], [0.055, 0.012 + (e > 0 ? 0.03 : 0), e * 0.012], 0.005, 0x4a4650, false, 3); } h.tube([-0.03, 0.036, 0], [-0.06, 0.08, 0.01], 0.005, 0x4a4650, false, 3); }
  // le bord de la cour : un muret à chacun et son filet de lumière, les arbres des deux îles
  if (!mh) { ourTree(p, -0.87, 0.6, 0.56, 0x7fc08a); f.box(0.54, 0.06, 0.05, -0.5, 0, 0.92, o.trim); f.box(0.54, 0.01, 0.052, -0.5, 0.06, 0.92, 0x3a7ac8, 'neon'); } tree(p, people, 0.93, -0.12, 0.6, 1); f.box(0.4, 0.06, 0.05, 0.6, 0, 0.92, c.trim); f.box(0.4, 0.01, 0.052, 0.6, 0.06, 0.92, dk(flag, 1.1), 'neon'); lamp(p, people, a, 0.32, 0.92, 0.34); lamp(p, people, a, -0.16, 0.92, 0.34);
  tufts(f, [[-0.94, 0.86], [0.95, -0.28], [-0.94, -0.26]]);
}

// ---------- De loin ----------

function far(p: Parts, a: number, people: People, K: ConcessionKit, v: number) {
  const f = yard(p, K), c = pal(people, a), mh = !!K.ourSide, cx = mh ? 0.2 : 0, flag = pal(people, 3).flag, u = (k: number) => (k % 2 ? flag : 0x3a5a9a);
  ground(f, 0, 0.27, 0.95, 0.7, c.ground, 9031, 0.002, 12, 8); farWing(f, null, a, -0.54, -0.62, 0.72, 0.6, 0.56, mh); farWing(f, a >= 5 && people !== 'orient' ? 'orient' : people, a, 0.54, -0.62, 0.72, 0.6, 0.56); f.shell('b', 0.34, 0.48, 0.38, 0, 0, -0.64, c.wall); f.plate(0.2, 0.3, 0.006, 0, 0, -0.45, NIGHT, true);
  const kid = (x: number, z: number, y: number, k: number) => { f.shell('b', 0.045, 0.1, 0.035, x, y, z, u(k)); f.shell('b', 0.028, 0.03, 0.028, x, y + 0.1, z, 0xd8a480); };
  if (a === 3) {
    ground(f, cx, 0.33, mh ? 0.69 : 0.85, 0.47, CHALK, 9033, 0.003, 12, 3); ground(f, cx, 0.33, mh ? 0.66 : 0.82, 0.44, [0x5a8fb2, 0x5f86b4, 0x4f97aa][v], 9033, 0.008, 12, 3);
    for (const [x, z] of [[-0.4, -0.04], [-0.1, 0.03], [0.2, 0.03], [0.5, -0.06]]) f.shell('b', 0.16, 0.09, 0.13, x + cx * 0.5, 0, z, 0xa9744a); f.shell('b', 0.3, 0.034, 0.17, cx + 0.5, 0, 0.52, c.accent, false, 0, -0.35); f.shell('b', 0.012, 0.29, 0.23, cx + 0.48, 0.14, 0.52, CHALK, false, 0, -0.35); f.shell('b', 0.4, 0.07, 0.09, mh ? -0.2 : -0.5, 0, mh ? 0.66 : 0.47, 0xa9744a);
    [[cx, 0.36, 0.11], [cx + 0.03, 0.36, 0.11], [cx - 0.24, 0.71, 0.09], [mh ? -0.2 : -0.5, 0.47, 0.06], [-0.1 + cx * 0.5, 0.03, 0.15], [0.2 + cx * 0.5, 0.03, 0.15]].forEach(([x, z, y], k) => kid(x, z, y, k)); f.shell('b', 0.72, 0.08, 0.04, 0.56, 0, 0.93, c.accent);
  } else if (a === 4) {
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const [x, y] = arc(s, (k + 0.5) / 8); f.shell('b', 0.115, 0.022, k % 3 === 2 ? 0.25 : 0.17, x, y, AZ, [0xe0503c, 0xf0883a, 0xf2c23a, 0x6eb04a, 0x3a94b8, 0x5a6ac8, 0xa85ab0, 0xe87aa0][k]); }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const A = arc(s, k / 3), B = arc(s, (k + 1) / 3); f.tube([A[0], A[1] - 0.012, AZ], [B[0], B[1] - 0.012, AZ], 0.02, [0xf0eee6, 0xd8503c, 0xf0c040][v], false, 3); }
    cloud(f, 0, 1.0, AZ, 1, 0xfaf8f4, 0); for (const s of [-1, 1]) for (const k of [1, 6]) { const [x, y] = arc(s, (k + 0.5) / 8); kid(x, AZ, y + 0.02, k + (s > 0 ? 1 : 0)); } f.shell('b', 0.5, 0.055, 0.32, 0, 0, 0.32, [0x4a7ac0, 0xd87a3a, 0x5a9a5a][v]);
    f.shell('b', 0.2, 0.2, 0.04, 0, 0.58, -0.45, 0xf6f0e0, true);
  } else {
    const RY = mh ? 0.72 : 0.6; for (const [x, y, z, ry, col] of [[-0.6, RY, -0.57, -2.42, 0x3a5a9a], [0.6, 0.6, -0.57, -0.52, flag]]) { const g = up(f, y + 0.03).sub(x, z, ry); g.add(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 9, 1, true).rotateZ(-PI / 2), 0, 0.2, 0, 0xc4ccd2); g.add(new THREE.CylinderGeometry(0.206, 0.206, 0.25, 9, 1, true).rotateZ(-PI / 2), 0, 0.2, 0, col); g.add(new THREE.CircleGeometry(0.2, 9).rotateY(PI / 2), 0.2, 0.2, 0, NIGHT, true); g.add(new THREE.CircleGeometry(0.2, 9).rotateY(-PI / 2), -0.2, 0.2, 0, 0xa8b0b6); }
    const H0 = [0x3a8cbc, 0x7464c8, 0x3a9c86][v], g = up(f, 0.62).sub(0.56, 0.05, -0.75); g.ball(0.16, 0, 0.24, 0, H0, 'neon', 1.25, 0.92, 0.9); g.ball(0.1, 0.21, 0.3, 0, H0, 'neon'); for (const x of [-0.1, 0.1]) g.shell('tb', 0.07, 0.18, 0.2, x, 0, 0, H0, 'neon'); g.tube([0.28, 0.27, 0], [0.4, 0.1, 0], 0.03, H0, 'neon', 4);
    const X0 = mh ? -0.3 : -0.62; for (let k = 0; k < 6; k++) { const t = k / 5, x = X0 + t * (0.5 - X0), z = 0.16 + Math.sin(t * PI) * 0.26; kid(x, z, 0, k); f.ball(0.014 + t * 0.042, x + 0.05, 0.19 + t * 0.1, z, [0xffd24a, 0xff9a5a, 0xf0a0d0][v], 'neon'); } f.add(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 7).rotateZ(PI / 2), mh ? -0.12 : -0.42, 0.13, 0.72, [0xffd24a, 0xff9a5a, 0xf0a0d0][v], 'neon');
  }
}

// ---------- L'aiguillage ----------

/** L'école commune, âges 3 à 5 ; `K.ourSide` : notre moitié est dessinée par le peuple joué ; `v` : une teinte de détail */
export function commonSchoolModel(p: Parts, age: number, people: People, K: ConcessionKit, v = 0) {
  const a = Math.min(5, Math.max(3, age)), w = v % 3;
  [sea, hopscotch, phone][a - 3](p, a, people, K, w); const q = K.far?.(); if (q) far(q, a, people, K, w);
}
