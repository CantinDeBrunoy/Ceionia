import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { beret, jeep, mast } from '../../../garrison';
import { TEAM_A } from '../../../teamPaint';
import { tilted } from '../../../stable';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { basket, canoeHull, carvedPost, chips, cocoLamp, cocotier, facet, fern, gourd, hen, hullRoof, nacreShell, paepae, palmRoof, pig, pod, ribs, smokeAt, soil, solarSail, soup, starRing, stone, stump, tapaBand, tinRoof, torch, up } from '../pieces';
import { BLACK, LIT, NIGHT, REDX, SAND, WOOD, colors, disc, gasLamp, half, kid, lamp4, lamp5, nut, rope, still, troop } from './frontForge';
import { dot, elder } from './temple';
import { LAGOON } from './well';

/**
 * L'infirmerie du front des Mahina (2 × 2) façon maquette (lot 12c, 24 déc. 2026 ; âge 2 : lot 13l, 25 déc. 2026).
 * - Âge 2, le mal de terre : après des mois de mer, les marins ne dorment plus, la terre ne bouge pas assez. La guérisseuse a
 *   posé leur fare sur deux grands patins (`berth`) et on le berce à la corde. Deux enfants agitent une étoffe pour faire les
 *   vagues, un troisième fait la mouette, un autre jette l'eau au seau. Ceux qui attendent s'accrochent aux cocotiers. Tout se
 *   balance ensemble (`ROCK`) ; les lampes pendent près du centre du balancement, elles ne bougent pas, comme à bord.
 * - Âge 3, le pansement sans fin : on bat l'écorce pour en faire de la bande, et la bande ne s'arrête plus. Elle monte sur
 *   cinq grands séchoirs, passe par-dessus la cour, s'enroule sur sa bobine et finit autour d'un soldat qui tourne sur son
 *   tabouret. Il avait mal au gros orteil, c'est la seule chose qui dépasse.
 * - Âge 4, le cocotier coupable : tous les blessés du poste ont reçu une noix de coco sur la tête. Le cocotier est en état
 *   d'arrestation, enchaîné et gardé par deux soldats casqués ; un filet protège la file d'attente, le médecin a sa bosse aussi.
 * - Âge 5, les perles : on se repose dans une huître géante et on en ressort brillant comme une perle, les camarades se
 *   cachent les yeux.
 */
const PI = Math.PI, BAND = 0xfaf5e8, BANDD = 0xddd2ba, DOC = 0xf4f2ec, SORE = 0xe0604c;

// ---------- Les pièces des soins ----------

/** Croix rouge sur son carré blanc, ou son disque (`round`), debout face à +z tourné de `ry`, centrée en y. 14 à 24 triangles */
export function cross(f: Lean, x: number, y: number, z: number, s: number, ry = 0, o: { round?: boolean; glow?: boolean } = {}) {
  const g = up(f.sub(x, z, ry), y); if (o.round) { disc(g, 0, 0, 0, s * 0.74, 12, 0xfaf8f2); disc(g, 0, 0, 0, s * 0.74, 12, 0xe4dcd8, false, true); } else g.box(s * 1.3, s * 1.3, 0.014, 0, -s * 0.65, -0.0075, 0xfaf8f2);
  g.plate(s, s * 0.32, 0.005, 0, -s * 0.16, 0.003, REDX, o.glow ? 'neon' : false); g.plate(s * 0.32, s, 0.006, 0, -s * 0.5, 0.003, REDX, o.glow ? 'neon' : false);
}
/** Bande de tissu qui suit les points `P`, demi-largeur `W` en chacun, vue des deux côtés. 4 triangles par tronçon */
export function strip(f: Lean, P: V3[], W: V3[], c = BAND, c2 = BANDD) {
  const T: number[][] = [[], []];
  for (let i = 0; i + 1 < P.length; i++) { const e = (k: number, s: number): V3 => [P[k][0] + W[k][0] * s, P[k][1] + W[k][1] * s, P[k][2] + W[k][2] * s], a = e(i, -1), b = e(i, 1), d = e(i + 1, 1), g = e(i + 1, -1); T[i % 2].push(...a, ...b, ...d, ...a, ...d, ...g, ...a, ...d, ...b, ...a, ...g, ...d); }
  soup(f, T[0], 0, 0, 0, c); soup(f, T[1], 0, 0, 0, c2);
}
/** Bandeau autour d'une tête (`y` : les pieds, `sit` : assis), et la bosse qui dépasse si `bump`. 20 à 36 triangles */
export function headBand(g: Lean, y = 0, sit = false, bump = true) { const t = y + (sit ? 0.012 : 0.07); g.shell('tb', 0.039, 0.016, 0.039, 0, t + 0.09, 0, BAND); if (bump) { g.add(new THREE.OctahedronGeometry(0.016).scale(1, 1.2, 1), 0.006, t + 0.12, 0.002, SORE); g.box(0.022, 0.005, 0.008, 0.006, t + 0.13, 0.004, BAND, false, 0.7); } }
/** Blessé tout emmailloté, il n'en reste que les yeux ; `ahead` : les bras tendus devant lui ; assis, son gros orteil dépasse. 150 triangles */
export function mummy(f: Lean, x: number, z: number, ry: number, o: { y?: number; sit?: boolean; ahead?: boolean; step?: number } = {}): Lean {
  const g = f.sub(x, z, ry), y = o.y ?? 0, t = y + (o.sit ? 0.012 : 0.07);
  for (const s of [-1, 1]) if (o.sit) g.tube([s * 0.017, t + 0.004, 0.01], [s * 0.019, t + 0.01, 0.1], 0.0145, s > 0 ? BAND : BANDD, false, 5); else { g.tube([s * 0.014, t + 0.004, 0], [s * 0.015, y + 0.036, s * (o.step ?? 0) * 0.5], 0.0145, BAND, false, 5); g.tube([s * 0.015, y + 0.038, s * (o.step ?? 0) * 0.5], [s * 0.016, y, s * (o.step ?? 0)], 0.0165, BANDD, false, 5); }
  for (let k = 0; k < 4; k++) g.shell(k === 3 ? 'b' : 'tb', 0.066 - (k % 2) * 0.007, 0.0185, 0.046 - (k % 2) * 0.006, 0, t + k * 0.018, 0, k % 2 ? BANDD : BAND);
  for (let k = 0; k < 3; k++) g.shell(k === 2 ? 'b' : 'tb', 0.044 - (k % 2) * 0.006, 0.0165, 0.044 - (k % 2) * 0.008, 0, t + 0.072 + k * 0.0162, 0, k % 2 ? 0x3a2c26 : BAND); for (const s of [-1, 1]) g.plate(0.009, 0.009, 0.003, s * 0.009, t + 0.091, 0.0185, 0xfaf8f2);
  for (const s of [-1, 1]) { const a: V3 = [s * 0.038, t + 0.06, 0], b: V3 = o.ahead ? [s * 0.034, t + 0.062, 0.055] : [s * 0.043, t + 0.028, 0.006], c: V3 = o.ahead ? [s * 0.03, t + 0.066, 0.1] : [s * 0.04, t - 0.004, 0.02]; g.tube(a, b, 0.0135, BANDD, false, 5); g.tube(b, c, 0.015, BAND, false, 5); g.ball(0.0145, ...c, BAND); }
  if (o.sit) { g.ball(0.022, 0.02, t + 0.026, 0.108, SORE, false, 0.9, 1.25, 0.9); g.plate(0.018, 0.014, 0.003, 0.02, t + 0.036, 0.126, 0xf6d8cc); }
  return g;
}
/** Infirmière ou infirmier : blouse blanche, tablier, petite coiffe à la croix */
export function nurse(K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO & { body?: number } = {}): Lean {
  const g = folk(K, f, x, z, ry, o.body ?? DOC, { apron: 0xfaf8f2, legs: 0xd8d4c8, ...o }), y = (o.y ?? 0) + (o.sit ? 0.122 : 0.18); g.shell('b', 0.036, 0.016, 0.03, 0, y, 0, 0xfaf8f2); g.plate(0.014, 0.0045, 0.002, 0, y + 0.006, 0.0155, REDX); g.plate(0.0045, 0.014, 0.003, 0, y + 0.0015, 0.0155, REDX); return g;
}
/** Brancard le long de z, à la hauteur `y`. 60 triangles */
export function stretcher(f: Lean, y: number, len = 0.32) { for (const s of [-1, 1]) f.tube([s * 0.055, y, -len / 2 - 0.05], [s * 0.055, y, len / 2 + 0.05], 0.006, WOOD, false, 4); f.box(0.11, 0.007, len, 0, y - 0.001, 0, 0xf0e8d6); }

// ---------- Âge 2 : le mal de terre ----------

/** Le bercement : la place du fare, la hauteur du centre, l'amplitude, la fréquence, la phase */
const ROCK = { x: -0.02, z: -0.36, y: 0.54, amp: 0.17, freq: 0.3, phase: 0.9 }, TAN = 0xa87850, SICK = 0xa9ad6c;
/** Guerrier du pā : torse nu, pagne rouge, baudrier de tapa ; `skin: SICK` : les joues vertes de celui qui a le mal de terre */
function warrior(K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO = {}): Lean {
  const y = (o.y ?? 0) + (o.sit ? 0.012 : 0.07), g = folk(K, f, x, z, ry, TAN, { skirt: P2.lashRed, legs: TAN, ...o, skin: TAN }); if (o.skin === SICK) g.plate(0.034, 0.02, 0.003, 0, y + 0.069, 0.0185, SICK); g.box(0.012, 0.075, 0.042, 0, y + 0.002, 0, P0.tapa, false, 0.6); return g;
}
/** Dormeur sous son étoffe, la tête vers +z sur son appui de bois. 70 triangles */
function sleeper(g: Lean, x: number, c: number, c2: number) {
  g.box(0.13, 0.008, 0.36, x, 0, 0, P1.mat); g.box(0.1, 0.044, 0.23, x, 0.008, -0.045, c); g.box(0.103, 0.0445, 0.03, x, 0.009, 0.02, c2); g.box(0.103, 0.0445, 0.03, x, 0.009, -0.08, c2); for (const s of [-1, 1]) g.box(0.03, 0.03, 0.03, x + s * 0.02, 0.034, -0.15, TAN);
  g.box(0.075, 0.022, 0.022, x, 0.008, 0.125, P0.postD); g.shell('b', 0.04, 0.036, 0.042, x, 0.03, 0.122, TAN); g.box(0.043, 0.02, 0.05, x, 0.026, 0.126, 0x2a221e); for (const s of [-1, 1]) g.box(0.011, 0.002, 0.003, x + s * 0.01, 0.066, 0.13, 0x2a221e); g.box(0.012, 0.002, 0.009, x, 0.066, 0.112, 0x7a2a22);
}
/** Le fare des malades sur ses deux patins, au repos ; `far` : de loin */
function berth(g: Lean, far: boolean) {
  const Y = ROCK.y, R = Y - 0.014, n = far ? 4 : 8, at = (t: number, q = R): [number, number] => [Math.sin(t) * q, Y - Math.cos(t) * q];
  for (const z of [-0.19, 0.19]) { for (let i = 0; i < n; i++) { const a = at(-1.02 + (i / n) * 2.04), b = at(-1.02 + ((i + 1) / n) * 2.04); g.tube([...a, z], [...b, z], far ? 0.026 : 0.023, i % 2 ? P0.postD : P0.post, false, far ? 3 : 5); } if (!far) for (const s of [-1, 1]) { const e = at(s * 1.05); g.ball(0.026, e[0], e[1], z, P0.postD); for (const x of [0.12, 0.28]) { const y = Y - Math.sqrt(R * R - x * x); g.box(0.026, 0.2 - y, 0.026, s * x, y, z, P0.postD); } } }
  g.box(0.86, 0.022, 0.5, 0, 0.195, 0, P0.bamboo); if (far) { palmRoof(g, 0, 0.52, 0, 0.36, 0.3, 0.3, { far: true }); g.box(0.6, 0.05, 0.26, 0, 0.217, 0.05, P1.ochre); for (const s of [-1, 1]) for (const e of [-1, 1]) g.box(0.03, 0.31, 0.03, s * 0.38, 0.215, e * 0.2, P0.post); cross(g, 0, 0.62, 0.3, 0.15); return; }
  for (let k = 0; k < 9; k++) g.plate(0.004, 0.02, 0.003, -0.38 + k * 0.095, 0.196, 0.251, P0.postD); for (const s of [-1, 1]) { for (const z of [-0.21, 0.21]) carvedPost(g, s * 0.38, 0.217, z, 0.31, 0.016, { top: false }); g.tube([s * 0.38, 0.52, -0.25], [s * 0.38, 0.52, 0.25], 0.012, P0.postD, false, 4); g.tube([s * 0.38, 0.31, -0.21], [s * 0.38, 0.31, 0.21], 0.007, P0.bamboo, false, 3); }
  g.tube([-0.42, 0.52, 0.21], [0.42, 0.52, 0.21], 0.012, P0.postD, false, 4); palmRoof(g, 0, 0.52, 0, 0.36, 0.3, 0.3, { rows: 4, lash: [P2.lashBlack, P2.lashRed] }); g.plate(0.8, 0.26, 0.004, 0, 0.24, -0.215, P1.mat); cross(g, 0, 0.61, 0.3, 0.15);
  const u = up(g, 0.217); [[P1.ochre, P0.tapaBrown], [P0.tapa, P2.lashRed], [0x8e5a3a, P0.tapa], [P0.tapa, P0.tapaBrown]].forEach(([a, b], i) => sleeper(u.sub(0, 0.03), -0.27 + i * 0.18, a, b)); hen(up(g, 0.845), 0.1, 0, 0.3, 0xf2ece0);
  for (let k = 0; k < 5; k++) { const x = -0.3 + k * 0.15; if (k !== 2) { g.tube([x, 0.52, 0.215], [x, 0.47, 0.215], 0.002, P0.sennit, false, 3); g.cone(0.012, 0.03, 4, x, 0.445, 0.215, k % 2 ? 0x7a9a4e : 0xd8a040); } }
}
/** L'étoffe qui fait la mer : une crête tous les 0,3, sa frange d'écume ; `h` : la hauteur des vagues */
function waves(f: Lean, z: number, h: number, c: number, c2: number, ph: number, n = 14, foam = true) {
  const P: V3[] = [], W: V3[] = [], F: V3[] = [], E: V3[] = []; for (let i = 0; i <= n; i++) { const x = -0.6 + (i / n) * 1.2, y = 0.05 + h * (0.5 + 0.5 * Math.cos(x * 20 + ph)); P.push([x, y, z]); W.push([0, 0.012, -0.05]); F.push([x, y - 0.016, z + 0.06]); E.push([0, 0.007, -0.012]); } strip(f, P, W, c, c2); if (foam) strip(f, F, E, 0xf6f3ec, 0xe4e6e4);
}

function landSick(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), { x: X, z: Z, y: Y, amp, freq, phase } = ROCK, sea = [P1.nightBlue, 0x3a5a78, 0x4a4a78][v], S = still(K);
  soil(f, [[0, 0.3, 0.6], [-0.55, 0.45, 0.42], [0.55, 0.45, 0.42], [0, -0.4, 0.6]], P0.sand, 201); soil(f, [[X, 0.02, 0.34], [0.5, 0.66, 0.24]], dark(P0.sand, 0.9), 203);
  // le fare qui se balance, tout entier ; ses lampes, posées à part (une pièce animée ne luit pas) au plus près du centre
  { const draw = (q: Parts) => berth(f.on(q, [0, 0, 0]).sub(X, Z), false); if (K.fan) K.fan(draw, f.w(X, Y, Z), [0, 0, 1], amp, freq, phase); else draw(p); } for (const x of [-0.2, 0, 0.2]) { f.cup(0.027, 0.014, 0.022, 7, X + x, 0.4, Z + 0.24, 0x5a3a22); f.cone(0.019, 0.045, 5, X + x, 0.42, Z + 0.24, LIT, 'neon'); f.tube([X + x, 0.42, Z + 0.24], [X + x, 0.55, Z + 0.24], 0.0025, P0.sennit, false, 3); }
  // les deux équipes à la corde : elles se penchent quand le plancher vient à elles
  for (const s of [-1, 1]) {
    const hx = X + s * 0.8, z = Z + 0.24, pull = (q: Parts) => { const g = f.on(q, [0, 0, 0]); g.tube([hx + s * 0.1, 0.11, z], [X + s * 0.36, 0.2, z], 0.007, P0.sennit, false, 4); }; if (K.fan) K.fan(pull, f.w(hx, 0.125, z), [0, 0, 1], -1.15 * amp, freq, phase); else pull(p);
    for (const [k, d] of [[0, 0], [1, 0.13]]) { const x = hx - s * 0.06 + s * d, zz = z + (k ? -0.035 : 0.035), lean = (q: Parts) => tilted(f.on(q, [0, 0, 0]), x, 0, zz, s > 0 ? PI : 0, 0.2, (g) => { warrior(S, g, 0, 0, PI / 2, { step: 0.04, L: [-0.018, 0.115, 0.07], R: [0.018, 0.125, 0.075], hat: k ? undefined : 'brim' }); }); if (K.fan) K.fan(lean, f.w(x, 0, zz), [0, 0, 1], -0.16, freq, phase); else lean(p); }
  }
  // la mer : deux bandes d'étoffe à contretemps, un enfant à chaque bout
  ([[-0.005, 0.075, dark(sea, 0.8), sea, 0, 0.0], [0.11, 0.045, sea, dark(sea, 1.35), 2.6, PI / 2]] as number[][]).forEach(([z, h, a, b, ph, t]) => { const draw = (q: Parts) => waves(f.on(q, [0, 0, 0]).sub(X, z), 0, h, a, b, ph, 14, z > 0.05); if (K.fan) K.fan(draw, f.w(X, 0.05, z), [1, 0, 0], 0.12, freq * 2, t, 0.02); else draw(p); });
  f.box(1.18, 0.044, 0.21, X, 0.01, 0.035, dark(sea, 0.75)); for (const s of [-1, 1]) kid(K, f, X + s * 0.67, 0.06, (-s * PI) / 2, s > 0 ? P1.ochre : P0.tapa, { step: 0.03, L: [-0.05, 0.1, 0.06], R: [0.05, 0.1, 0.06], work: { s: s as 1 | -1, amp: 0.45, freq: freq * 2, phase: s } });
  // la mouette : un enfant sur sa souche, des ailes de tapa au bout des bras
  { const x = 0.64, z = 0.5, ry = -2.5; stump(f, x, z, 0.047, 0.21); const g = kid(S, up(f, 0.21), x, z, ry, P0.tapa, { L: [-0.04, 0.12, 0], R: [0.04, 0.12, 0], hair: 0x2a221e }); g.cone(0.014, 0.045, 4, 0, 0.17, 0.045, 0xe0a030); g.shell('b', 0.05, 0.02, 0.05, 0, 0.183, 0, 0xf6f3ec);
    for (const s of [-1, 1]) { const wing = (q: Parts) => { const w = g.on(q, [0, 0, 0]); facet(w, [[s * 0.03, 0.135, 0.02], [s * 0.14, 0.18, 0.012], [s * 0.25, 0.165, 0], [s * 0.17, 0.115, -0.03], [s * 0.03, 0.075, -0.02]], 0xf6f3ec, true); facet(w, [[s * 0.2, 0.178, 0.008], [s * 0.285, 0.165, -0.004], [s * 0.2, 0.138, -0.02]], 0x3a3a40, true); }; if (K.fan) K.fan(wing, g.w(s * 0.03, 0.13, 0), [Math.sin(g.ry), 0, Math.cos(g.ry)], s * 0.5, 0.9, 0); else wing(p); } }
  // le tambour qui donne la cadence, entre deux vagues
  { const g = f.sub(0.24, 0.27, PI + 0.3); g.cup(0.05, 0.04, 0.085, 8, 0, 0, 0.09, P0.post); g.add(new THREE.CircleGeometry(0.048, 8).rotateX(-PI / 2), 0, 0.0865, 0.09, P0.tapa); g.wall(0.052, 0.049, 0.014, 8, 0, 0.062, 0.09, P2.lashRed); warrior(K, g, 0, 0, 0, { L: [-0.03, 0.115, 0.075], R: [0.03, 0.16, 0.075], hat: 'brim', work: { s: 1, amp: 0.4, freq: freq * 4, phase: 0.4 } }); }
  // les embruns : la cuve d'eau de mer, le seau qui part, l'eau qui vole
  { const g = f.sub(-0.52, 0.42, -0.58); g.cup(0.085, 0.07, 0.07, 9, -0.17, 0, 0.02, P0.post); g.add(new THREE.CircleGeometry(0.08, 9).rotateX(-PI / 2), -0.17, 0.0715, 0.02, LAGOON); kid(K, g, 0, 0, PI + 0.25, 0x8e5a3a, { step: 0.05, L: [-0.03, 0.14, 0.085], R: [0.03, 0.14, 0.085] }); g.add(new THREE.CylinderGeometry(0.032, 0.024, 0.045, 7, 1, true).rotateX(-1.2), -0.02, 0.115, -0.09, P0.tapaBrown); strip(g, [[-0.025, 0.125, -0.11], [-0.05, 0.2, -0.17], [-0.08, 0.235, -0.24], [-0.11, 0.22, -0.31]], [[0.015, 0, 0], [0.03, 0.006, 0], [0.04, -0.008, 0], [0.012, 0, 0]], 0xb8d4dc, 0xe4eef0); for (const [x, y, z] of [[-0.14, 0.25, -0.33], [-0.07, 0.27, -0.29], [-0.16, 0.19, -0.36], [-0.03, 0.22, -0.3]]) g.ball(0.009, x, y, z, 0xe4eef0); }
  // la guérisseuse, sa marmite de bois et sa louche ; un verdâtre qui boit sa tisane, assis
  { const g = f.sub(-0.02, 0.5); for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2; stone(g, Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075, 0.022, k % 2 ? P0.basalt : P0.basaltL, 211 + k); } g.cone(0.062, 0.085, 6, 0, 0.0, 0, 0xff8a2a, 'neon'); g.cone(0.03, 0.07, 4, 0.045, 0.0, 0.03, 0xffc860, 'neon'); g.cup(0.066, 0.04, 0.06, 8, 0, 0.05, 0, P0.basalt); g.add(new THREE.CircleGeometry(0.06, 8).rotateX(-PI / 2), 0, 0.1115, 0, 0xc89a3a);
    elder(K, g, -0.13, 0.03, PI / 2 - 0.1, P1.ochre, { bun: true, skirt: P0.tapaBrown, long: true, L: [-0.045, 0.12, 0.05], R: [0.03, 0.15, 0.07], work: { s: 1, amp: 0.3, freq: 0.5, tool: (h, w) => { h.tube([w[0], w[1] + 0.02, w[2] - 0.01], [w[0], w[1] - 0.05, w[2] + 0.07], 0.005, P0.postD, false, 3); } } }); for (let k = 0; k < 3; k++) gourd(g, -0.12 + k * 0.05, 0, 0.17 - k * 0.012, 1.1, k % 2 ? 0xb0783a : 0x8a5a30); basket(g, -0.2, 0, 0.12, 0.034, 0xd8b04a);
    const h = warrior(K, g, 0.17, 0.09, -PI / 2 - 0.5, { sit: true, skin: SICK, L: [-0.018, 0.115, 0.05], R: [0.018, 0.115, 0.05] }); half(h, 0, 0.112, 0.055, 1.2); }
  // la file : le premier serre le cocotier, chacun serre le précédent, le dernier tient la queue du cochon
  { const x = -0.78, z = 0.72, a = 1.36, at = (d: number): [number, number] => [x + Math.sin(a) * d, z + Math.cos(a) * d]; cocotier(f, x, z, 0.78, 205, { lean: 0.02, ry: 2.6, crown: 0.2 }); [0.056, 0.14, 0.222, 0.306].forEach((d, i) => { const [u, w] = at(d); warrior(K, f, u, w, a + PI, { skin: SICK, step: i % 2 ? 0.05 : -0.05, L: [-0.034, 0.125 - (i % 2) * 0.02, 0.085], R: [0.034, 0.12 - (i % 2) * 0.02, 0.085], hat: i === 2 ? 'brim' : undefined, look: { amp: 0.25, freq: 0.3, phase: i } }); }); const [u, w] = at(0.46); pig(f, u, 0, w, a - PI / 2, 0x4a3c36, 0.9); }
  // un autre est monté plus haut ; un dernier se tient à l'herbe, à plat ventre ; le seul qui dort est dans sa pirogue
  { const x = -0.88, z = -0.42; cocotier(f, x, z, 0.92, 207, { lean: 0.03, ry: PI, crown: 0.2 }); warrior(K, f, x + 0.052, z + 0.03, -PI / 2 - 0.5, { y: 0.26, skin: SICK, L: [-0.036, 0.4, 0.07], R: [0.036, 0.385, 0.07] }); }
  tilted(f, 0.02, 0.03, 0.9, -0.1, -1.52, (g) => { warrior(S, g, 0, 0, PI / 2, { skin: SICK, L: [-0.05, 0.24, 0.02], R: [0.05, 0.235, 0.02] }); }); for (const s of [-1, 1]) fern(f, 0.27, 0.92 + s * 0.05, 0.05, 209 + s);
  { const g = f.sub(0.66, 0.74, 0.3); canoeHull(g, 0, 0.015, 0, 0.5, 0.062, 0.075, 0x8e4a2e); for (const s of [-1, 1]) g.box(0.03, 0.03, 0.13, s * 0.13, 0, 0, P0.postD); tilted(g, 0.1, 0.055, 0, PI, -1.2, (h) => { warrior(S, h, 0, 0, PI / 2, { hat: 'brim', L: [-0.02, 0.12, 0.05], R: [0.02, 0.12, 0.05] }); }); g.tube([-0.05, 0.1, 0.07], [0.22, 0.02, 0.13], 0.006, P0.bamboo, false, 4); g.box(0.07, 0.006, 0.035, 0.24, 0.014, 0.135, P0.bamboo); }
  cocoLamp(f, -0.3, 0.02, 0.66); cocoLamp(f, 0.36, 0.02, 0.62); cocoLamp(f, -0.5, 0.02, 0.86);
  // la palissade du pā, les couleurs, les torches
  for (let k = 0; k < 19; k++) { const x = -0.86 + k * 0.0955, h = 0.2 + ((k * 7) % 5) * 0.018; f.box(0.036, h, 0.036, x, 0, -0.93, k % 3 ? P2.palisade : dark(P2.palisade, 0.85)); f.cone(0.026, 0.05, 4, x, h, -0.93, dark(P2.palisade, 1.25)); } for (const y of [0.07, 0.15]) f.tube([-0.9, y, -0.905], [0.9, y, -0.905], 0.008, y > 0.1 ? P2.lashRed : P2.lashBlack, false, 3);
  for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) { const h = 0.2 + ((k * 3) % 4) * 0.02, z = -0.86 + k * 0.085; f.box(0.036, h, 0.036, s * 0.95, 0, z, k % 2 ? P2.palisade : dark(P2.palisade, 0.85)); f.cone(0.026, 0.05, 4, s * 0.95, h, z, dark(P2.palisade, 1.25)); } f.tube([s * 0.925, 0.11, -0.9], [s * 0.925, 0.11, -0.57], 0.008, P2.lashRed, false, 3); }
  colors(f, 0.78, -0.72, 0.92, 2); torch(f, 0.93, 0, 0.32, 0.3); torch(f, -0.94, 0, 0.36, 0.3); torch(f, 0.52, 0, -0.72, 0.34); torch(f, -0.5, 0, -0.72, 0.34); fern(f, 0.93, 0.95, 0.07, 213); fern(f, -0.93, 0.95, 0.06, 215);
  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0, 0.3, 0.56], [-0.5, 0.42, 0.4], [0.5, 0.42, 0.4]], P0.sand, 201); tilted(Q, X, Y, Z, 0, amp * 0.8, (g) => berth(up(g, -Y), true)); waves(Q.sub(X, 0.05), 0, 0.07, sea, dark(sea, 1.3), 0, 8); Q.box(0.46, 0.03, 0.03, X, 0.4, Z + 0.24, LIT, 'neon');
  for (const s of [-1, 1]) { for (const d of [0.74, 0.87]) dot(Q, X + s * d, 0, Z + 0.24, P2.lashRed, 0.15); Q.tube([X + s * 0.84, 0.12, Z + 0.24], [X + s * 0.4, 0.2 + s * 0.06, Z + 0.24], 0.012, P0.sennit, false, 3); } Q.cone(0.06, 0.1, 4, -0.02, 0, 0.5, 0xff9a3a, 'neon'); dot(Q, -0.15, 0, 0.53, P1.ochre); Q.box(0.1, 0.2, 0.1, 0.64, 0, 0.5, 0x8a7458); dot(Q, 0.64, 0.2, 0.5, 0xf6f3ec, 0.12); Q.box(0.36, 0.05, 0.03, 0.64, 0.28, 0.5, 0xf6f3ec, false, 0, 0.69); dot(Q, -0.52, 0, 0.42, 0x8e5a3a, 0.12); [0.06, 0.15, 0.24, 0.33].forEach((d) => dot(Q, -0.78 + 0.98 * d, 0, 0.72 + 0.21 * d, P2.lashRed, 0.14, SICK));
  cocotier(Q, -0.78, 0.72, 0.78, 205, { lean: 0.02, crown: 0.16, far: true }); cocotier(Q, -0.85, -0.42, 0.92, 207, { lean: 0.02, crown: 0.14, far: true }); dot(Q, -0.83, 0.24, -0.39, P2.lashRed, 0.14, SICK); canoeHull(Q, 0.66, 0.015, 0.74, 0.5, 0.062, 0.09, 0x8e4a2e, { ry: 0.3, far: true }); Q.shell('b', 1.84, 0.24, 0.04, 0, 0, -0.92, P2.palisade); for (const s of [-1, 1]) Q.shell('b', 0.04, 0.24, 0.3, s * 0.95, 0, -0.74, P2.palisade); dot(Q, 0.24, 0, 0.27, P2.lashRed, 0.14); Q.box(1.18, 0.03, 0.14, X, 0.012, 0.05, dark(sea, 0.7)); mast(Q, 0.7, -0.72, 0.92, 0.24, 0.16, 0.02, P1.carved);
}

// ---------- Âge 3 : le pansement sans fin ----------

function endless(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), roof = [P3.paintGreen, P3.paintBlue, P3.paintRust][v];
  soil(f, [[0.5, 0.35, 0.5], [-0.1, 0.45, 0.45], [-0.6, 0.45, 0.36], [0.5, -0.4, 0.46], [-0.5, -0.4, 0.5]], SAND, 221); soil(f, [[0.0, 0.62, 0.24], [0.62, 0.6, 0.22]], dark(SAND, 0.9), 223);
  // la case de chaux : ses murs arrondis, la galerie, le toit de tôle peinte, la grande croix
  const hx = -0.5, hz = -0.5, y0 = 0.06, h = f.sub(hx, hz), T = up(h, y0); paepae(f, hx, hz, 0.94, 0.8, y0, 227);
  pod(T, 0, 0, -0.06, 0.34, [[0.25, 0], [0.25, 0.32]], P3.lime, { segs: 6 }); pod(T, 0, 0, -0.06, 0.34, [[0.256, 0], [0.256, 0.05]], P3.limeD, { segs: 6 }); for (const [x, z] of [[-0.4, 0.24], [-0.17, 0.345], [0.17, 0.345], [0.4, 0.24], [0.54, 0], [-0.54, 0], [0.4, -0.24], [-0.4, -0.24]]) carvedPost(T, x, 0, z, 0.33, 0.014, { top: false }); for (const [a, b] of [[-0.4, -0.17], [0.17, 0.4]]) T.tube([a, 0.1, a < 0 ? 0.24 : 0.345], [b, 0.1, a < 0 ? 0.345 : 0.24], 0.008, P1.carved, false, 4); tinRoof(T, 0, 0.32, 0, 0.46, 0.43, 0.27, roof); tapaBand(T, 0, 0.275, 0.355, 0.44, 0.03);
  T.plate(0.11, 0.23, 0.006, 0, 0, 0.191, 0x5a4638); T.plate(0.09, 0.2, 0.007, 0, 0.01, 0.191, LIT, true); for (const s of [-1, 1]) { T.plate(0.08, 0.1, 0.006, s * 0.13, 0.12, 0.191, 0xfaf8f2); T.plate(0.062, 0.082, 0.007, s * 0.13, 0.129, 0.191, LIT, true); }
  cross(T, 0, 0.45, 0.335, 0.14); for (const s of [-1, 1]) T.tube([s * 0.07, 0.36, 0.33], [s * 0.05, 0.42, 0.18], 0.005, P1.carved, false, 3);
  // la galerie : le médecin-chef qui fait la sieste dans son fauteuil, un pied bandé ; les pots d'herbes, les bottes qui sèchent
  { const g = T.sub(-0.3, 0.25, 0.35); g.box(0.09, 0.05, 0.08, 0, 0, 0, P1.mat); g.shell('b', 0.09, 0.1, 0.014, 0, 0.05, -0.04, P1.mat); folk(K, g, 0, 0, 0, DOC, { sit: true, y: 0.05, hat: 'brim', beard: [0xe8e4dc, 0.03], L: [-0.03, 0.09, 0.04], R: [0.03, 0.09, 0.04] }); }
  for (let i = 0; i < 4; i++) T.wall(0.018, 0.022, 0.04, 6, 0.14 + i * 0.055, 0, 0.3 - i * 0.022, [0x8a5a3a, 0xb0683a, 0x5a6a5a, 0xc8a878][i]); for (let i = 0; i < 6; i++) { const x = -0.2 + i * 0.08; T.cone(0.016, 0.055, 4, x, 0.21, 0.33, i % 2 ? 0x7a9a4e : 0x9a7a3e); }
  // l'écorce qu'on bat sur la bille, en cadence : quatre mains, quatre battoirs ; la bande sort au bout
  const bx = 0.56, bz = 0.58; f.tube([bx - 0.2, 0.045, bz], [bx + 0.2, 0.045, bz], 0.034, 0x7a6248, false, 7); f.box(0.34, 0.012, 0.075, bx, 0.074, bz, BAND);
  for (const [x, ry, k, c] of [[bx - 0.11, 0.1, 0, 0xd8a050], [bx + 0.06, -0.1, 1, cloth(3, 2)]] as [number, number, number, number][]) folk(K, f, x, bz - 0.13, ry, c, { skirt: k ? P3.lime : P0.tapaBrown, long: true, sit: true, y: 0.035, L: [-0.05, 0.09, 0.05], R: [0.045, 0.13, 0.08], work: { s: 1, amp: 0.55, freq: 0.7, phase: k * PI, tool: (q, a) => { q.tube(a, [a[0], a[1] + 0.012, a[2] + 0.045], 0.006, P0.postD, false, 4); q.box(0.022, 0.022, 0.06, a[0], a[1] + 0.003, a[2] + 0.07, P0.post); } } });
  { const g = kid(K, f, bx + 0.31, bz + 0.05, -PI / 2 - 0.3, cloth(3, 4), { L: [-0.04, 0.16, 0.05], R: [0.04, 0.16, 0.05] }); for (let i = 0; i < 4; i++) g.tube([-0.08, 0.16 + (i % 2) * 0.02, 0.05 + i * 0.012], [0.09, 0.165 + (i % 2) * 0.02, 0.05 + i * 0.012], 0.01, i % 2 ? 0x9a7a52 : 0xb8966a, false, 4); }
  // les cinq séchoirs de bambou, de plus en plus hauts vers le fond ; la bande monte et descend, passe la cour et rejoint la bobine
  const top = [0.42, 0.58, 0.74, 0.9, 1.06], zs = [0.24, 0.0, -0.24, -0.48, -0.72], hw = 0.105, P: V3[] = [[bx, 0.09, bz - 0.03], [bx, 0.1, bz - 0.16]], W: V3[] = [[0.036, 0, 0], [0.07, 0, 0]];
  zs.forEach((z, i) => {
    for (const s of [-1, 1]) { f.tube([bx + s * 0.16, 0, z + 0.05], [bx + s * 0.13, top[i] + 0.03, z], 0.0095, P0.bamboo, false, 5); f.tube([bx + s * 0.16, 0, z - 0.06], [bx + s * 0.133, top[i] * 0.62, z], 0.007, dark(P0.bamboo, 0.85), false, 4); }
    f.tube([bx - 0.17, top[i], z], [bx + 0.17, top[i], z], 0.013, P0.bamboo, false, 6); for (const s of [-1, 1]) f.box(0.02, 0.028, 0.03, bx + s * 0.131, top[i] - 0.014, z, i % 2 ? 0x8e3a24 : BLACK);
    P.push([bx, top[i] - 0.02, z + 0.02], [bx, top[i] + 0.015, z], [bx, top[i] - 0.02, z - 0.02]); W.push([hw, 0, 0], [hw, 0, 0], [hw, 0, 0]); if (i < 4) { const m = (z + zs[i + 1]) / 2; P.push([bx, 0.15, m + 0.035], [bx, 0.115, m], [bx, 0.15, m - 0.035]); W.push([hw, 0, 0], [hw, 0, 0], [hw, 0, 0]); }
  }); strip(f, P, W);
  const rx = -0.06, rz = 0.14; strip(f, [[bx + 0.03, 1.04, -0.745], [bx - 0.12, 0.95, -0.75], [bx - 0.28, 0.89, -0.7], [bx - 0.44, 0.86, -0.6], [bx - 0.55, 0.86, -0.44], [bx - 0.6, 0.86, -0.32], [bx - 0.61, 0.8, -0.27], [rx, 0.52, -0.05], [rx, 0.3, rz - 0.02]], [[0.03, 0.1, 0], [0.02, 0.1, 0.02], [0.02, 0.085, 0.05], [0.04, 0.04, 0.085], [0.085, 0.01, 0.055], [hw, 0, 0], [hw, 0, 0], [hw, 0, 0], [hw * 0.95, 0, 0]]);
  { const x = bx - 0.6, z = -0.31; for (const s of [-1, 1]) f.tube([x + s * 0.17, 0, z - 0.04], [x + s * 0.13, 0.88, z], 0.0095, P0.bamboo, false, 5); f.tube([x - 0.17, 0.845, z], [x + 0.17, 0.845, z], 0.013, P0.bamboo, false, 6); for (const s of [-1, 1]) f.box(0.02, 0.028, 0.03, x + s * 0.131, 0.83, z, BLACK); }
  // deux sternes en haut, un petit drap plié sur l'échelle, l'homme qui décroche un pli au râteau
  for (const [x, y, z, r] of [[bx - 0.08, 1.075, -0.72, 0.4], [bx + 0.07, 1.075, -0.72, -0.5]] as [number, number, number, number][]) { const g = up(f.sub(x, z, r), y); g.ball(0.018, 0, 0.018, 0, 0xfaf8f2, false, 0.8, 0.8, 1.4); g.ball(0.011, 0, 0.034, 0.02, 0x2a2a30); g.cone(0.004, 0.02, 3, 0, 0.026, 0.033, 0xd8a040); }
  { const g = troop(K, f, bx + 0.32, -0.12, -PI / 2, { L: [-0.02, 0.19, 0.05], R: [0.03, 0.14, 0.05] }); g.tube([0.035, 0.08, 0.04], [-0.04, 0.42, 0.11], 0.005, P0.bamboo, false, 4); g.tube([-0.08, 0.42, 0.11], [0, 0.42, 0.11], 0.005, P0.bamboo, false, 3); }
  // la bobine, sa manivelle ; le soldat qui tourne sur son tabouret, l'infirmière qui guide la bande
  { const g = f.sub(rx, rz); for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.17, 0.17, 0.018, 12).rotateZ(PI / 2), s * 0.12, 0.19, 0, WOOD); g.add(new THREE.CircleGeometry(0.05, 6).rotateY((s * PI) / 2), s * 0.13, 0.19, 0, 0x8e3a24); facet(g, [[s * 0.145, 0, 0.11], [s * 0.145, 0, -0.11], [s * 0.145, 0.21, 0]], P0.postD, true); } g.add(new THREE.CylinderGeometry(0.13, 0.13, 0.222, 12, 1, true).rotateZ(PI / 2), 0, 0.19, 0, BAND); for (const x of [-0.06, 0.03]) g.add(new THREE.CylinderGeometry(0.1325, 0.1325, 0.03, 12, 1, true).rotateZ(PI / 2), x, 0.19, 0, BANDD); g.tube([-0.15, 0.19, 0], [-0.19, 0.19, 0], 0.008, BLACK, false, 4); g.tube([-0.19, 0.19, 0], [-0.19, 0.24, 0.05], 0.007, BLACK, false, 4); g.tube([-0.19, 0.24, 0.05], [-0.24, 0.24, 0.05], 0.007, P0.post, false, 4); }
  troop(K, f, rx - 0.28, rz + 0.02, 0.9, { L: [-0.02, 0.17, 0.06], R: [0.04, 0.2, 0.07], work: { s: 1, amp: 0.35, freq: 0.6 } });
  const mx = 0.0, mz = 0.66; strip(f, [[rx, 0.27, rz + 0.1], [rx, 0.2, rz + 0.2], [mx + 0.02, 0.2, mz - 0.17], [mx + 0.034, 0.19, mz - 0.02]], [[hw, 0, 0], [0.09, 0.02, 0], [0.03, 0.045, 0], [0, 0.03, 0]]);
  f.cyl(0.05, 0.075, 0.03, 8, mx, 0, mz, P0.postD); f.wall(0.014, 0.014, 0.05, 6, mx, 0.03, mz, BLACK); { const pv = f.w(mx, 0.07, mz), M = f.on(K.turn(pv, [0, 1, 0], 0.14), pv); M.cyl(0.055, 0.055, 0.016, 10, mx, 0.075, mz, WOOD); mummy(M, mx, mz, 0.4, { sit: true, y: 0.09 }); }
  nurse(K, f, mx - 0.17, mz - 0.13, 1.0, { L: [-0.01, 0.17, 0.07], R: [0.045, 0.16, 0.07], skirt: DOC, long: true });
  // la file : celui qui a une écharde, la jambe raide, l'enfant avec son cochon à l'oreille bandée sur le brancard
  { const g = f.sub(-0.56, 0.36, PI / 2 + 0.35); g.box(0.5, 0.018, 0.08, 0, 0.055, 0, WOOD); for (const s of [-1, 1]) g.box(0.02, 0.055, 0.07, s * 0.2, 0, 0, P0.postD);
    const a = troop(K, g, -0.17, 0, 0.1, { sit: true, y: 0.073, L: [-0.05, 0.11, 0.03], R: [0.03, 0.2, 0.06] }); a.ball(0.016, 0.03, 0.215, 0.064, SORE); a.add(new THREE.ConeGeometry(0.004, 0.02, 3), 0.036, 0.236, 0.066, WOOD);
    const b = troop(K, g, 0.0, 0, 0, { sit: true, y: 0.073, cap: false, L: [-0.045, 0.1, 0.03], R: [0.03, 0.2, 0.02] }); headBand(b, 0.073, true); const c = folk(K, g, 0.17, 0, -0.15, cloth(3, 0), { sit: true, y: 0.073, hat: 'brim', beard: [0xe8e4dc, 0.03], L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05] }); c.tube([0, 0, 0.1], [0, 0.135, 0.06], 0.005, P0.post, false, 4); }
  { const g = f.sub(-0.44, 0.78, PI / 2 + 0.1); stretcher(g, 0.09, 0.26); for (const s of [-1, 1]) (s < 0 ? kid(K, g, 0, s * 0.2, 0, cloth(3, 1), { step: 0.04, L: [-0.07, 0.12, 0.03], R: [0.07, 0.12, 0.03] }) : troop(K, g, 0, 0.21, 0, { step: 0.045, L: [-0.055, 0.085, -0.02], R: [0.055, 0.085, -0.02] })); pig(g, 0, 0.097, 0, PI / 2 + PI, 0x4a3c36, 0.95); g.add(new THREE.TorusGeometry(0.026, 0.009, 4, 8).rotateX(0.2), 0, 0.137, 0.045, BAND); }
  // celui qu'on a emmailloté trop haut et qui marche droit dans le cocotier, déjà bandé lui aussi ; la poule et son aile
  const cx = -0.88, cz = 0.62; cocotier(f, cx, cz, 0.86, 229, { lean: 0.05, ry: PI * 0.8, crown: 0.2 }); for (let i = 0; i < 4; i++) f.wall(0.034 - i * 0.001, 0.0345 - i * 0.001, 0.022, 7, cx - 0.004 * i, 0.12 + i * 0.024, cz + 0.002 * i, i % 2 ? BANDD : BAND); mummy(f, cx + 0.15, cz - 0.1, -PI / 2 - 0.55, { ahead: true, step: 0.03 });
  hen(f, 0.24, 0.82, 0.6, 0xa8603a); f.sub(0.24, 0.82, 0.6).box(0.03, 0.012, 0.048, -0.004, 0.03, 0, BAND);
  // la marmite où bout le linge des pansements, la femme au bâton ; les paniers de bandes roulées
  { const x = 0.12, z = -0.66; for (let i = 0; i < 3; i++) f.box(0.12, 0.016, 0.02, x, 0.004 + i * 0.004, z, WOOD, false, 0, i * 1.05); f.cone(0.05, 0.05, 6, x, 0.015, z, 0xff8a34, true); f.cup(0.09, 0.07, 0.1, 9, x, 0.05, z, 0x3a3a40); f.add(new THREE.CircleGeometry(0.08, 9).rotateX(-PI / 2), x, 0.1515, z, 0xd8dcd8); smokeAt(K, f, x, 0.18, z, 1); nurse(K, f, x - 0.02, z + 0.17, PI, { L: [-0.02, 0.18, 0.05], R: [0.025, 0.14, 0.05], work: { s: 1, amp: 0.25, freq: 0.3, axis: [0, 0, 1], tool: (q, a) => { q.tube([a[0], a[1] + 0.05, a[2] - 0.015], [a[0] + 0.01, a[1] - 0.03, a[2] + 0.1], 0.006, P0.post, false, 4); } } }); }
  for (const [x, z] of [[0.19, 0.42], [0.25, 0.5]] as [number, number][]) { basket(f, x, 0, z, 0.045, P1.mat); for (let i = 0; i < 4; i++) f.add(new THREE.CylinderGeometry(0.015, 0.015, 0.026, 6), x + Math.cos(i * 1.6) * 0.02, 0.058, z + Math.sin(i * 1.6) * 0.02, i % 2 ? BANDD : BAND); }
  gourd(f, -0.28, -0.04, 0.9); cocotier(f, 0.9, -0.62, 0.9, 231, { lean: 0.06, ry: -0.5, crown: 0.2 }); colors(f, -0.02, -0.9, 0.98, 3); gasLamp(f, -0.24, 0.92); gasLamp(f, 0.94, 0.3); fern(f, 0.36, 0.94, 0.08, 233); fern(f, 0.94, 0.86, 0.07, 235); fern(f, -0.96, 0.24, 0.07, 237); chips(f, bx, bz + 0.12, 0.12, 9, 0xb8966a, 239);
  if (!K.far) return;
  const Q = new Lean(K.far()), q = up(Q.sub(hx, hz), y0); soil(Q, [[0.4, 0.3, 0.5], [-0.5, 0.45, 0.4]], SAND, 221); paepae(Q, hx, hz, 0.94, 0.8, y0, 227, { far: true }); pod(q, 0, 0, -0.06, 0.34, [[0.25, 0], [0.25, 0.32]], P3.lime, { segs: 3 }); tinRoof(q, 0.02, 0.32, 0, 0.36, 0.41, 0.27, roof, { far: true }); cross(q, 0, 0.45, 0.335, 0.14); for (const x of [-0.2, 0.2]) q.box(0.026, 0.32, 0.026, x, 0, 0.34, P1.carved); q.plate(0.34, 0.12, 0.01, 0, 0.1, 0.19, LIT, true);
  strip(Q, zs.flatMap((z, i): V3[] => [[bx, top[i] + 0.01, z], [bx, 0.12, z - 0.12]]).slice(0, 9), Array.from({ length: 9 }, (): V3 => [hw, 0, 0])); zs.forEach((z, i) => Q.box(0.34, 0.026, 0.026, bx, top[i] - 0.013, z, P0.bamboo)); for (const s of [-1, 1]) Q.box(0.02, 1.06, 0.02, bx + s * 0.14, 0, -0.72, P0.bamboo);
  strip(Q, [[bx, 1.03, -0.74], [bx - 0.42, 0.86, -0.6], [bx - 0.6, 0.86, -0.32], [rx, 0.3, rz]], [[hw, 0, 0], [0.05, 0.02, 0.08], [hw, 0, 0], [hw, 0, 0]]); Q.box(0.26, 0.3, 0.26, rx, 0.03, rz, BAND); Q.box(0.07, 0.16, 0.07, mx, 0.06, mz, BAND); Q.box(0.36, 0.09, 0.08, bx, 0, bz, 0x9a7a52); for (const [x, z, c] of [[bx - 0.11, bz - 0.13, 0xd8a050], [mx - 0.17, mz - 0.13, DOC], [rx - 0.28, rz, NIGHT], [cx + 0.15, cz - 0.1, BAND]] as V3[]) Q.box(0.06, 0.17, 0.05, x, 0, z, c); { const g = Q.sub(-0.56, 0.36, PI / 2 + 0.35); g.box(0.42, 0.16, 0.05, 0, 0.02, 0, NIGHT); }
  cocotier(Q, -0.82, cz, 0.86, 229, { lean: 0.02, ry: PI * 0.8, crown: 0.15, far: true }); cocotier(Q, 0.83, -0.62, 0.9, 231, { lean: 0.02, ry: -0.5, crown: 0.14, far: true }); mast(Q, -0.02, -0.9, 0.98, 0.26, 0.16, 0.02, P1.carved);
}

// ---------- Âge 4 : le cocotier coupable ----------

/** Casque de coque bien enfoncé, sur un soldat debout (`y` : ses pieds) */
const helm = (g: Lean, c: number, y = 0) => { g.add(new THREE.SphereGeometry(0.03, 8, 4, 0, PI * 2, 0, PI / 2), 0, y + 0.162, 0, c); g.cyl(0.033, 0.033, 0.004, 8, 0, y + 0.16, 0, dark(c, 0.8)); };

function guilty(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), paint = [0x5e7352, 0x3e5f86, 0xa8823a][v], hull = [P4.concrete, P4.glulam, 0xd4dcd6][v], GR = 0xc4b494;
  soil(f, [[0.1, 0.3, 0.6], [-0.5, 0.3, 0.45], [0.55, 0.35, 0.42], [0.5, -0.45, 0.42]], GR, 241); soil(f, [[0.52, 0.12, 0.26]], 0xa8906a, 243);
  // le poste de secours : coque de béton, façade de verre, côtes de bois au bout, la croix sur le toit
  const hx = -0.36, hz = -0.56, W = f.sub(hx, hz), y0 = 0.03; W.shell('b', 1.1, y0, 0.7, 0, 0, 0, P4.concreteD);
  pod(W, 0, y0, -0.04, 0.5, [[0.25, 0], [0.25, 0.34]], P4.concrete, { segs: 6 }); hullRoof(W, 0, y0 + 0.32, 0, 0.52, 0.36, 0.18, { segs: 7, c: hull }); for (const x of [-0.42, -0.26, 0.26, 0.42]) W.tube([x * 1.04, y0, 0.31], [x, y0 + 0.34, 0.27], 0.012, P4.glulam, false, 5);
  W.plate(0.48, 0.2, 0.006, 0, y0 + 0.07, 0.211, P4.glass); for (const [x, w] of [[-0.17, 0.12], [0.17, 0.12]]) W.plate(w, 0.17, 0.007, x, y0 + 0.085, 0.211, 0xffe2a8, true); W.plate(0.12, 0.25, 0.008, 0, y0, 0.211, 0x3a4a5a); for (const x of [-0.24, -0.085, 0.085, 0.24]) W.plate(0.012, 0.28, 0.012, x, y0, 0.212, P4.glulam);
  cross(W, 0, y0 + 0.56, 0.12, 0.17, 0, { glow: true }); for (const s of [-1, 1]) W.tube([s * 0.07, y0 + 0.43, 0.115], [s * 0.07, y0 + 0.47, 0.115], 0.006, P4.steel, false, 4); ribs(W, 0.24, y0, -0.04, 0.33, 0.44, -1.2, 1.2, 5, { slats: 3 });
  // le cocotier, plus haut que tout, penché sur la cour, et ses noix en réserve ; enchaîné, encordé, le boulet au pied
  const cx = 0.62, cz = -0.12, ch = 1.36; { const g = f.sub(cx, cz, PI + 0.61, 1.3); cocotier(g, 0, 0, ch / 1.3, 245, { lean: 0.24, ry: 0, crown: 0.24, nuts: false }); const t: V3 = [0.24, ch / 1.3 - 0.035, 0]; for (let i = 0; i < 9; i++) { const a = i * 2.4; g.add(new THREE.OctahedronGeometry(0.028).scale(1, 1.15, 1), t[0] + Math.cos(a) * (0.03 + (i % 3) * 0.011), t[1] - (i % 3) * 0.026, t[2] + Math.sin(a) * (0.03 + (i % 3) * 0.011), i % 3 ? 0x7a8a3e : 0x6a4a2a, false, 0, 0, a); } }
  for (let i = 0; i < 3; i++) f.add(new THREE.TorusGeometry(0.043, 0.0075, 4, 9).rotateX(PI / 2 + 0.12), cx - 0.004 - i * 0.002, 0.13 + i * 0.022, cz, 0x7a8088); f.box(0.034, 0.04, 0.02, cx - 0.004, 0.13, cz + 0.05, 0xc8a040);
  for (let i = 0; i < 8; i++) f.add(new THREE.TorusGeometry(0.0115, 0.0038, 3, 6).rotateY(i % 2 ? PI / 2 : 0).rotateX(i % 2 ? 0.2 : PI / 2), cx + 0.045 + i * 0.0165, i < 4 ? 0.11 - i * 0.032 : 0.008, cz + 0.05 + i * 0.012, 0x7a8088); f.ball(0.052, cx + 0.22, 0.05, cz + 0.17, 0x2c2e34); f.ball(0.012, cx + 0.2, 0.09, cz + 0.17, 0x5a5e66);
  for (const [x, z] of [[0.96, -0.5], [0.96, 0.18]] as [number, number][]) { rope(f, [cx - 0.035, 0.62, cz], [x, 0.02, z], 0.01, 0.005); f.box(0.022, 0.05, 0.022, x, 0, z, P0.postD); }
  { const g = up(f.sub(cx - 0.02, cz + 0.055, -0.1), 0.24); g.box(0.12, 0.15, 0.008, 0, 0, 0, 0xf0e6cc); g.plate(0.012, 0.055, 0.004, 0.0, 0.03, 0.005, 0x5a4a3a); for (let i = 0; i < 4; i++) facet(g, [[0, 0.085, 0.007], [Math.cos(0.3 + i * 0.85) * 0.04, 0.09 + Math.sin(0.3 + i * 0.85) * 0.022, 0.007], [Math.cos(0.6 + i * 0.85) * 0.034, 0.1 + Math.sin(0.6 + i * 0.85) * 0.03, 0.007]], 0x4a6a34, true); for (let i = 0; i < 5; i++) g.plate(0.005, 0.15, 0.003, -0.044 + i * 0.022, 0, 0.009, 0x2a2624); g.plate(0.08, 0.014, 0.004, 0, 0.128, 0.0095, REDX); }
  // les deux sentinelles casquées, le nez en l'air ; l'officier qui lui lit ses torts, casqué d'une demi-noix de béton ; la barrière
  for (const [x, z, ry] of [[cx - 0.17, cz + 0.13, 0.15], [cx + 0.12, cz + 0.24, 0.45]] as V3[]) { const g = troop(K, f, x, z, ry, { cap: false, body: NIGHT, L: [-0.04, 0.11, 0.03], R: [0.05, 0.13, 0.04], look: { amp: 0.6, freq: 0.12, phase: x * 9 } }); helm(g, paint); g.tube([0.05, 0.02, 0.05], [0.05, 0.25, 0.035], 0.006, 0x3a3a40, false, 4); }
  { const g = troop(K, f, cx - 0.12, cz + 0.42, PI - 0.2, { cap: false, body: 0x6a6448, L: [-0.035, 0.15, 0.07], R: [0.06, 0.21, 0.05], work: { s: 1, amp: 0.4, freq: 0.5 } }); helm(g, 0xdcd8cc); strip(g, [[-0.025, 0.2, 0.065], [-0.025, 0.14, 0.078], [-0.025, 0.05, 0.07], [-0.025, 0.006, 0.09], [-0.025, 0.004, 0.17]], Array.from({ length: 5 }, (): V3 => [0.032, 0, 0])); }
  { const g = f.sub(cx + 0.06, cz + 0.62, -0.12); for (const s of [-1, 1]) { g.tube([s * 0.17, 0, 0.04], [s * 0.17, 0.1, 0], 0.007, 0xf4f0e6, false, 4); g.tube([s * 0.17, 0, -0.04], [s * 0.17, 0.1, 0], 0.007, 0xf4f0e6, false, 4); } for (let i = 0; i < 6; i++) g.box(0.07, 0.036, 0.014, -0.175 + i * 0.07, 0.085, 0, i % 2 ? 0xf4f0e6 : REDX); for (const s of [-1, 1]) g.ball(0.013, s * 0.17, 0.133, 0, 0xffb040, true); }
  // le filet tendu sur quatre mâts, ses noix prises, celle qui rebondit encore
  const nx = -0.12, nz = 0.4, nw = 0.36, nd = 0.27, C: V3[] = [[-nw, 0.6, -nd], [nw, 0.72, -nd], [nw, 0.66, nd], [-nw, 0.54, nd]], N = f.sub(nx, nz), G = 6, pt = (i: number, j: number): V3 => { const u = i / G, w = j / 4, m = (k: number) => (C[0][k] * (1 - u) + C[1][k] * u) * (1 - w) + (C[3][k] * (1 - u) + C[2][k] * u) * w; return [m(0), m(1) - 0.75 * u * (1 - u) * w * (1 - w) * 2.4, m(2)]; };
  for (const c of C) { N.tube([c[0] * 1.06, 0, c[2] * 1.1], [c[0], c[1] + 0.03, c[2]], 0.012, P4.glulam, false, 6); N.ball(0.015, c[0], c[1] + 0.035, c[2], P4.steel); }
  for (let j = 0; j <= 4; j++) for (let i = 0; i < G; i++) N.tube(pt(i, j), pt(i + 1, j), 0.0045, j % 4 ? 0xe8dcc0 : 0xb89a6a, false, 3); for (let i = 0; i <= G; i++) for (let j = 0; j < 4; j++) N.tube(pt(i, j), pt(i, j + 1), 0.0045, i % G ? 0xe8dcc0 : 0xb89a6a, false, 3);
  for (const [i, j, c] of [[3, 2, 0x6a4a2a], [2.6, 2.3, 0x7a8a3e], [3.4, 1.7, 0x6a4a2a], [2.5, 1.8, 0x6a4a2a], [3.2, 2.6, 0x7a8a3e], [2.9, 2.1, 0x6a4a2a], [2.2, 2.2, 0x7a8a3e], [3.6, 2.3, 0x6a4a2a], [2.8, 1.5, 0x7a8a3e]] as V3[]) { const q = pt(i, j); nut(N, q[0], q[1] + (i === 2.9 ? 0.035 : 0), q[2], 1.35, c); }
  if (K.fan) { const q = pt(4.2, 1.6); K.fan((w) => nut(N.on(w, [0, 0, 0]), q[0], q[1] + 0.01, q[2], 1.35, 0x7a8a3e), N.w(q[0], q[1], q[2]), [1, 0, 0], 0, 0.42, 0, 0.24); }
  // la file des bosses, chacun sa noix sous le bras ; le médecin, sa bosse aussi, qui examine la plus grosse ; le tableau du jour
  for (let i = 0; i < 4; i++) { const g = i === 2 ? folk(K, f, nx + 0.28 - i * 0.02, nz - 0.18 + i * 0.13, PI / 2 + PI, 0xd8a050, { skirt: P0.tapaBrown, long: true, hair: 0xe8e4dc, L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05] }) : troop(K, f, nx + 0.28 - i * 0.02, nz - 0.18 + i * 0.13, PI / 2 + PI + [0, 0.2, 0, -0.2][i], { cap: false, L: [-0.03, 0.12, 0.05], R: i === 1 ? [0.03, 0.2, 0.02] : [0.03, 0.12, 0.05] }); headBand(g, 0, false, i !== 2); if (i === 2) g.box(0.03, 0.02, 0.03, 0, 0.183, 0, 0xe8e4dc); nut(g, i === 1 ? -0.03 : 0, 0.1, 0.07, 1.25, i % 2 ? 0x7a8a3e : 0x6a4a2a); }
  { const g = f.sub(nx - 0.02, nz - 0.03); g.box(0.08, 0.06, 0.08, 0, 0, 0, P4.glulam); const s = troop(K, g, 0, 0, -PI / 2, { cap: false, sit: true, y: 0.06, L: [-0.045, 0.1, 0.03], R: [0.045, 0.1, 0.03] }); s.shell('tb', 0.039, 0.016, 0.039, 0, 0.162, 0, BAND); s.ball(0.03, 0.002, 0.2, 0, SORE, false, 1, 1.35, 1); s.box(0.03, 0.007, 0.01, 0, 0.226, 0.018, BAND, false, 0.7); s.box(0.03, 0.007, 0.01, 0, 0.226, 0.018, BAND, false, -0.7); }
  { const g = folk(K, f, nx - 0.19, nz - 0.03, PI / 2, DOC, { legs: 0xd8d4c8, beard: [0xe8e4dc, 0.03], L: [-0.03, 0.17, 0.09], R: [0.035, 0.13, 0.05] }); headBand(g); g.tube([0, 0.13, 0.02], [-0.03, 0.17, 0.09], 0.004, BLACK, false, 3); g.shell('b', 0.057, 0.045, 0.037, 0, 0.03, 0, DOC); g.add(new THREE.CylinderGeometry(0.02, 0.02, 0.006, 8).rotateX(PI / 2), -0.03, 0.175, 0.1, 0xc8d0d8); }
  { const g = f.sub(nx - 0.36, nz + 0.12, 0.55); for (const s of [-1, 1]) g.tube([s * 0.09, 0, 0], [s * 0.09, 0.3, 0], 0.007, P4.glulam, false, 4); g.box(0.24, 0.17, 0.012, 0, 0.13, 0, 0x2a3a34); for (let r = 0; r < 3; r++) { g.add(new THREE.CircleGeometry(0.014, 7), -0.09, 0.27 - r * 0.05, 0.0075, [0x8a5a32, REDX, 0x7a9a4e][r]); for (let i = 0; i < [6, 5, 1][r]; i++) g.plate(0.005, 0.03, 0.002, -0.055 + i * 0.022, 0.255 - r * 0.05, 0.007, 0xf0ece0, false, i === 4 ? 0.9 : 0); } nurse(K, g, 0.17, 0.05, -0.5, { skirt: DOC, long: true, L: [-0.05, 0.19, 0.04], R: [0.04, 0.12, 0.04] }); }
  // les pièces à conviction, en caisse, étiquetées ; un enfant qui en reprend une à la paille
  { const g = f.sub(-0.74, 0.8, 0.2); g.shell('t', 0.3, 0.09, 0.18, 0, 0, 0, P4.glulam); g.shell('rlfbd', 0.29, 0.06, 0.17, 0, 0, 0, 0x5a4230); for (let i = 0; i < 9; i++) { const x = -0.11 + (i % 4) * 0.072 + (i > 7 ? 0.05 : 0), z = -0.045 + (Math.floor(i / 4) % 2) * 0.08; nut(g, x, i > 7 ? 0.098 : 0.066, z, 1.4, i % 3 ? 0x6a4a2a : 0x7a8a3e); if (i % 2) g.box(0.018, 0.024, 0.002, x, 0.09, z + 0.03, 0xf4ecd4, false, 0.2); } g.plate(0.09, 0.045, 0.004, 0, 0.02, 0.092, 0xf4ecd4); g.plate(0.05, 0.007, 0.002, 0, 0.046, 0.095, REDX); g.plate(0.06, 0.006, 0.002, 0, 0.032, 0.095, 0x5a4a3a);
    const k = kid(K, g, 0.26, 0.04, -0.4, cloth(4, 2), { L: [-0.02, 0.13, 0.05], R: [0.02, 0.13, 0.05] }); nut(k, 0, 0.1, 0.07, 1.6); k.tube([0, 0.145, 0.07], [0, 0.158, 0.03], 0.003, 0xe8e0cc, false, 3); }
  // l'ambulance : la jeep blanche, le brancard derrière, un pied qui dépasse ; le chauffeur la rentre à couvert
  { const g = jeep(f, 0.66, -0.68, -PI / 2 - 0.12, 0xf4f2ea); cross(g, 0.077, 0.075, -0.055, 0.045, PI / 2); cross(g, -0.077, 0.075, -0.055, 0.045, -PI / 2); stretcher(g.sub(0, -0.13), 0.145, 0.26); g.box(0.09, 0.03, 0.19, 0, 0.15, -0.15, 0xe8e2d2); g.shell('b', 0.032, 0.028, 0.03, 0, 0.152, -0.03, 0xb98a62); g.box(0.036, 0.012, 0.034, 0, 0.17, -0.028, BAND); nut(g, 0.0, 0.18, -0.13, 1.4); g.ball(0.013, 0.02, 0.168, -0.255, 0xb98a62); troop(still(K), g, -0.034, -0.02, 0, { sit: true, y: 0.12, L: [-0.02, 0.18, 0.055], R: [0.03, 0.18, 0.055] }); g.ball(0.013, 0, 0.17, 0.035, 0x4a8ad8, 'neon'); }
  // l'arrivée : le béquillard qui sort soigné, juste sous l'arbre ; la mère-poule sous son casque et ses poussins
  { const g = troop(K, f, 0.33, 0.13, 0.5, { cap: false, step: 0.03, L: [-0.06, 0.11, 0.03], R: [0.06, 0.11, 0.03] }); headBand(g, 0, false, false); for (const s of [-1, 1]) { g.tube([s * 0.055, 0.13, 0.01], [s * 0.075, 0, 0.05], 0.005, P4.glulam, false, 4); } g.box(0.03, 0.05, 0.034, 0.016, 0, 0.034, BAND); }
  hen(f, 0.2, 0.84, 0.3, 0xf0e8d8); f.sub(0.2, 0.84, 0.3).add(new THREE.SphereGeometry(0.016, 7, 3, 0, PI * 2, 0, PI / 2), 0.03, 0.055, 0, paint); for (let i = 0; i < 3; i++) { const x = 0.12 - i * 0.05, z = 0.86 + (i % 2) * 0.02; f.ball(0.011, x, 0.012, z, 0xf0d060); f.add(new THREE.SphereGeometry(0.009, 6, 2, 0, PI * 2, 0, PI / 2), x + 0.004, 0.02, z, paint); }
  colors(f, -0.94, -0.12, 0.92, 4); lamp4(f, -0.93, 0.5, PI / 2); lamp4(f, 0.92, 0.86, -PI / 2 - 0.6); lamp4(f, 0.27, -0.42, 0.2, 0.42); cocotier(f, -0.9, -0.88, 0.8, 249, { lean: 0.05, ry: PI * 0.75, crown: 0.19, nuts: false }); fern(f, -0.42, 0.93, 0.08, 251); fern(f, 0.94, 0.5, 0.07, 253); fern(f, 0.3, -0.92, 0.08, 255); for (const [x, z] of [[0.42, 0.3], [0.76, 0.02], [0.35, 0.56]] as [number, number][]) half(f, x, 0, z, 1.2);
  if (!K.far) return;
  const Q = new Lean(K.far()), q = Q.sub(hx, hz); soil(Q, [[0.05, 0.3, 0.58], [0.5, 0.0, 0.42]], GR, 241); pod(q, 0, 0, -0.04, 0.5, [[0.25, 0], [0.25, 0.36]], P4.concrete, { segs: 3 }); hullRoof(q, 0, y0 + 0.32, 0, 0.5, 0.35, 0.18, { far: true, c: hull }); q.plate(0.44, 0.18, 0.01, 0, 0.11, 0.18, 0xffe2a8, true); cross(q, 0, y0 + 0.56, 0.12, 0.17); ribs(q, 0.24, y0, -0.04, 0.33, 0.44, -1.2, 1.2, 5, { far: true });
  { const g = Q.sub(cx, cz, PI + 0.61, 1.3); cocotier(g, 0, 0, ch / 1.3, 245, { lean: 0.24, ry: 0, crown: 0.24, far: true }); g.ball(0.05, 0.24, ch / 1.3 - 0.06, 0, 0x6a4a2a); } Q.box(0.09, 0.06, 0.09, cx, 0.12, cz, 0x7a8088); Q.box(0.09, 0.09, 0.09, cx + 0.2, 0, cz + 0.16, 0x2c2e34); { const n = Q.sub(nx, nz); for (const c of C) n.box(0.022, c[1], 0.022, c[0], 0, c[2], P4.glulam); const m = pt(3, 2); for (let i = 0; i < 4; i++) facet(n, [C[i], C[(i + 1) % 4], m], i % 2 ? 0xd8ccae : 0xe8dcc0, true); n.box(0.12, 0.05, 0.1, m[0], m[1], m[2], 0x6a4a2a); }
  { const g = Q.sub(0.66, -0.68, -PI / 2 - 0.12); g.box(0.15, 0.1, 0.3, 0, 0.03, 0, 0xf4f2ea); g.box(0.09, 0.05, 0.2, 0, 0.13, -0.12, 0xe8e2d2); } for (const [x, z, c] of [[cx - 0.17, cz + 0.13, NIGHT], [cx + 0.12, cz + 0.24, NIGHT], [cx - 0.12, cz + 0.42, 0x6a6448], [nx - 0.19, nz - 0.03, DOC], [nx + 0.26, nz - 0.1, NIGHT], [nx + 0.24, nz + 0.12, 0xd8a050]] as V3[]) Q.box(0.055, 0.18, 0.045, x, 0, z, c); Q.box(0.3, 0.11, 0.18, -0.74, 0, 0.8, 0x7a5a3a); Q.box(0.42, 0.04, 0.02, cx + 0.06, 0.08, cz + 0.62, REDX);
  mast(Q, -0.94, -0.12, 0.92, 0.26, 0.16, 0.02, 0x9aa3a8); cocotier(Q, -0.84, -0.84, 0.8, 249, { lean: 0.02, ry: PI * 0.75, crown: 0.13, far: true });
}

// ---------- Âge 5 : les perles ----------

const NAC = [0xe8d8e4, 0xcfd8ea, 0xf0dccc];
/** Valve d'huître géante : l'éventail côtelé posé sur son talon (à l'origine), qui s'ouvre vers +z ; dedans la nacre, au bord un feston. `deep` : creux. 80 triangles */
function valve(f: Lean, r: number, deep: number, tilt: number, c: number, inner: number, glow = false, n = 9) {
  const A: number[] = [], B: number[] = [], I: number[] = [], J: number[] = [], ct = Math.cos(tilt), st = Math.sin(tilt), at = (i: number, t: number, off: number): V3 => { const a = ((i / n) - 0.5) * 2.5, q = r * t * (i % 2 ? 1 : 0.9), x = Math.sin(a) * q * 1.02, z = Math.cos(a) * q, y = deep * (1 - Math.pow(2 * t - 0.75, 2) * 0.62) * (t > 0 ? 1 : 0.6) + (i % 2 ? 0 : -0.045 * r * t) + off; return [x, -(y * ct) + z * st, z * ct + y * st]; };
  for (let i = 0; i < n; i++) for (const [t0, t1] of [[0.06, 0.55], [0.55, 1]]) { const a = at(i, t0, 0), b = at(i + 1, t0, 0), d = at(i + 1, t1, 0), e = at(i, t1, 0), q = i % 2 ? A : B; q.push(...a, ...d, ...e, ...a, ...b, ...d); const g = (k: number, t: number) => at(k, t * 0.985, -0.014), a2 = g(i, t0), b2 = g(i + 1, t0), d2 = g(i + 1, t1), e2 = g(i, t1); (i % 2 ? I : J).push(...a2, ...e2, ...d2, ...a2, ...d2, ...b2); }
  soup(f, A, 0, 0, 0, c); soup(f, B, 0, 0, 0, dark(c, 0.82)); soup(f, I, 0, 0, 0, inner, glow); soup(f, J, 0, 0, 0, P5.shell, glow);
  for (let i = 0; i < n; i++) f.tube(at(i, 1, -0.006), at(i + 1, 1, -0.006), 0.0055, P5.neon, 'neon', 3);
}

function pearls(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), hue = NAC[v], SHC = [0x8a7a94, 0x6e7f9a, 0x9a8078][v], GR = 0xd8d0c8, CO = [0xd8786c, 0xc8a0d8, 0xe0a860];
  soil(f, [[0.1, 0.35, 0.56], [-0.5, 0.3, 0.46], [0.55, 0.3, 0.42], [0.1, -0.4, 0.5]], GR, 261);
  // la grande huître debout au fond, sa perle lampe : c'est la salle des soins, un comptoir de nacre au pied
  const gx = -0.12, gz = -0.5; { const g = up(f.sub(gx, gz), 0.07); f.cyl(0.4, 0.46, 0.05, 14, gx, 0, gz + 0.06, P5.shellD); f.add(new THREE.TorusGeometry(0.41, 0.006, 3, 20).rotateX(PI / 2), gx, 0.053, gz + 0.06, P5.neon, 'neon'); { const u = g.sub(0, -0.06, PI); valve(u, 0.92, 0.17, 1.4, SHC, hue, false, 13); } { const u = g.sub(0, -0.1); valve(u, 0.46, 0.09, 0.0, SHC, hue, false, 9); }
    g.add(new THREE.SphereGeometry(0.15, 12, 8), 0, 0.33, 0.04, P5.neon2, true); g.cone(0.07, 0.16, 8, 0, 0.09, 0, P5.shell); g.add(new THREE.TorusGeometry(0.19, 0.006, 3, 20).rotateX(1.25), 0, 0.33, 0.04, P5.neon, 'neon'); f.tube([gx, 0.86, gz - 0.29], [gx, 1.06, gz - 0.29], 0.01, P5.shellD, false, 5); }
  cross(f, gx, 1.11, gz - 0.28, 0.17, 0, { round: true, glow: true });
  // les trois lits-huîtres : l'un qui respire doucement, son dormeur dedans ; l'un fermé, un pied qui dépasse ; l'un qui s'ouvre
  const bed = (x: number, z: number, ry: number, open: number, breathe = 0) => { const g = f.sub(x, z, ry); g.wall(0.07, 0.11, 0.06, 8, 0, 0, 0.13, P5.shellD); const lo = up(g.sub(0, -0.03), 0.1); valve(lo, 0.36, 0.055, 0.06, SHC, hue);
    const lid = (q: Lean) => valveUp(up(q.sub(0, -0.03), 0.115), 0.36, 0.09, open, SHC, hue); if (breathe && K.fan) { const w = g.w(0, 0.115, -0.03), a = g.ry; K.fan((q) => lid(g.on(q, [0, 0, 0])), w, [Math.cos(a), 0, -Math.sin(a)], breathe, 0.12, 0); } else lid(g); return up(g, 0.07); };
  { const g = bed(-0.68, 0.1, 0.75, 1.0, 0.1); g.box(0.09, 0.03, 0.2, 0, 0.02, 0.14, 0xf4f0ee); g.shell('b', 0.034, 0.032, 0.034, 0, 0.045, 0.035, 0xb98a62); g.shell('b', 0.037, 0.014, 0.037, 0, 0.07, 0.03, 0x2a221e); g.box(0.1, 0.012, 0.14, 0, 0.05, 0.17, TEAM_A); }
  { const g = bed(0.66, -0.28, -0.75, 0.13); for (const s of [-1, 1]) { g.tube([s * 0.03, 0.045, 0.28], [s * 0.034, 0.05, 0.37], 0.012, 0xb98a62, false, 5); g.box(0.022, 0.04, 0.016, s * 0.034, 0.04, 0.375, 0xb98a62); } }
  const bx = 0.3, bz = 0.2, G = bed(bx, bz, 0.25, 1.1);
  // le guéri qui se lève, brillant comme une perle, ses rayons ; les camarades éblouis ; celui aux lunettes noires, très chic
  { const g = up(G.sub(0, 0.17), 0.012), c = 0xfff6ea; for (const s of [-1, 1]) g.tube([s * 0.014, 0, 0], [s * 0.014, 0.075, 0], 0.013, c, true, 5); g.box(0.058, 0.072, 0.038, 0, 0.07, 0, c, true); g.box(0.034, 0.036, 0.034, 0, 0.146, 0, c, true); for (const s of [-1, 1]) { g.tube([s * 0.034, 0.132, 0], [s * 0.085, 0.19, 0.01], 0.011, c, true, 4); g.box(0.005, 0.007, 0.003, s * 0.008, 0.165, 0.0175, 0x3a3444); } g.box(0.014, 0.004, 0.003, 0, 0.154, 0.0175, 0x3a3444); beret(g, 0.182); for (let i = 0; i < 7; i++) { const a = -0.25 + (i / 6) * (PI + 0.5); g.tube([Math.cos(a) * 0.13, 0.13 + Math.sin(a) * 0.13, 0], [Math.cos(a) * 0.17, 0.13 + Math.sin(a) * 0.17, 0], 0.005, P5.neon2, 'neon', 3); } }
  for (const [x, z, ry, k] of [[0.24, 0.72, PI + 0.1, 0], [0.42, 0.78, PI + 0.25, 1], [0.6, 0.66, PI + 0.65, 2]] as [number, number, number, number][]) { const g = troop(K, f, x, z, ry, { step: k ? 0 : 0.03, L: k === 2 ? [-0.045, 0.09, 0.01] : [-0.012, 0.165, 0.045], R: k === 0 ? [0.012, 0.165, 0.045] : k === 1 ? [0.055, 0.2, 0.06] : [0.045, 0.09, 0.01] }); if (k === 2) { g.box(0.038, 0.013, 0.006, 0, 0.155, 0.018, 0x16141a); } }
  // la sage-femme des perles et son plateau, l'enfant qui en a une grosse dans les bras ; les blessés qui attendent, pansés
  { const g = nurse(K, f, 0.02, 0.42, 0.9, { skirt: P5.shell, long: true, L: [-0.04, 0.13, 0.06], R: [0.04, 0.13, 0.06] }); g.cyl(0.05, 0.05, 0.007, 9, 0, 0.13, 0.08, P5.shell); for (let i = 0; i < 4; i++) g.ball(0.012, Math.cos(i * 1.6) * 0.024, 0.148, 0.08 + Math.sin(i * 1.6) * 0.024, i % 2 ? P5.neon2 : hue, i % 2 === 1); }
  { const g = f.sub(-0.36, 0.62, PI / 2 + 0.5); pod(g, 0, 0, 0, 0.4, [[0.045, 0], [0.05, 0.03], [0.044, 0.06], [0, 0.06]], P5.weave, { segs: 3 }); const a = troop(K, g, -0.16, 0, 0.1, { sit: true, y: 0.06, cap: false, L: [-0.03, 0.12, 0.045], R: [0.03, 0.12, 0.045] }); headBand(a, 0.06, true); const b = troop(K, g, 0, 0, 0, { sit: true, y: 0.06, L: [-0.045, 0.09, 0.03], R: [0.0, 0.12, 0.04] }); b.tube([0.03, 0.128, 0.0], [0.0, 0.11, 0.042], 0.016, BAND, false, 5); b.tube([-0.02, 0.135, 0.014], [0.02, 0.1, 0.035], 0.005, BAND, false, 3); const c = folk(K, g, 0.16, 0, -0.1, cloth(5, 1), { sit: true, y: 0.06, L: [-0.03, 0.09, 0.05], R: [0.03, 0.09, 0.05] }); c.tube([0.016, 0.065, 0.04], [0.018, 0.075, 0.15], 0.017, BAND, false, 6); }
  { const g = kid(K, f, -0.02, 0.8, 2.6, cloth(5, 2), { L: [-0.05, 0.12, 0.05], R: [0.05, 0.12, 0.05] }); g.ball(0.055, 0, 0.13, 0.085, P5.neon2, true); }
  // le polisseur : un guéri pas assez brillant, qu'on frotte encore ; l'ambulance-bulle posée sur son compas
  { const g = f.sub(-0.8, 0.6, 0.7); g.cyl(0.07, 0.08, 0.035, 9, 0, 0, 0, P5.shell); const s = folk(still(K), g, 0, 0, 0, 0xf0e6ea, { y: 0.035, legs: 0xf0e6ea, L: [-0.085, 0.16, 0], R: [0.085, 0.16, 0] }); beret(s, 0.215); nurse(K, g, 0.17, 0.04, -PI / 2 + 0.1, { L: [-0.02, 0.14, 0.05], R: [0.03, 0.15, 0.09], work: { s: 1, amp: 0.4, freq: 1.0, axis: [0, 1, 0], tool: (q, a) => q.box(0.034, 0.03, 0.016, a[0], a[1] - 0.015, a[2] + 0.012, 0xf2d060) } }); }
  { const x = 0.7, z = -0.76; f.cyl(0.17, 0.19, 0.025, 12, x, 0, z, P5.shellD); starRing(f, x, 0.03, z, 0.15, { ticks: false, t: 0.005 }); const g = up(f.sub(x, z, -0.6), 0.075); nacreShell(g, 0, 0, 0, 0.12, 0.085, 0.13, { segs: 4 }); cross(g, 0, 0.075, 0.093, 0.06, 0, { round: true, glow: true }); for (const s of [-1, 1]) g.add(new THREE.TorusGeometry(0.035, 0.005, 3, 9).rotateX(PI / 2), s * 0.1, -0.02, 0, P5.neon, 'neon'); g.ball(0.013, 0, 0.14, 0, 0x4a8ad8, 'neon'); }
  // le jardin de corail et d'algues, les perles semées, le rideau d'algues ; les voiles, le mât, les lampes
  const coral = (x: number, z: number, s: number, c: number, k: number) => { const g = f.sub(x, z, k, s); g.tube([0, 0, 0], [0, 0.1, 0], 0.014, c, false, 5); for (const [a, h, l] of [[0, 0.05, 0.07], [2.1, 0.07, 0.06], [4.2, 0.09, 0.05]] as V3[]) { g.tube([0, h, 0], [Math.cos(a) * l, h + 0.05, Math.sin(a) * l], 0.011, c, false, 4); g.tube([Math.cos(a) * l, h + 0.05, Math.sin(a) * l], [Math.cos(a) * l * 1.15, h + 0.1, Math.sin(a) * l * 1.15], 0.009, dark(c, 1.12), false, 4); } };
  coral(-0.66, -0.42, 1.7, CO[0], 0.3); coral(-0.8, -0.3, 1.2, CO[1], 1.3); coral(0.34, -0.7, 1.5, CO[2], 2.1); coral(0.92, 0.12, 1.2, CO[0], 0.9); coral(-0.93, 0.38, 1.0, CO[2], 1.9); coral(0.42, -0.56, 1.0, CO[1], 0.6);
  for (let i = 0; i < 7; i++) f.ball(0.012 + (i % 3) * 0.004, -0.7 + i * 0.06 + (i % 2) * 0.02, 0.012, -0.24 + (i % 3) * 0.03, i % 2 ? P5.neon2 : hue, i % 2 === 1);
  solarSail(f, -0.82, 0, -0.72, 0.56, { ry: 0.5 }); cocotier(f, 0.9, -0.5, 0.94, 263, { lean: 0.05, ry: -0.3, crown: 0.21 }); colors(f, -0.95, -0.12, 0.92, 5); lamp5(f, -0.6, 0.9); lamp5(f, 0.9, 0.5); lamp5(f, 0.2, 0.94, 0.26); fern(f, 0.8, 0.86, 0.08, 265); fern(f, -0.2, 0.94, 0.07, 267); hen(f, 0.74, 0.4, 2.6, 0xf0e8d8);
  if (!K.far) return;
  const Q = new Lean(K.far()); soil(Q, [[0.1, 0.3, 0.56], [-0.5, 0.3, 0.42]], GR, 261); { const g = up(Q.sub(gx, gz - 0.06, PI), 0.07); valve(g, 0.92, 0.17, 1.4, SHC, hue, false, 5); Q.ball(0.13, gx, 0.43, gz, P5.neon2, true); Q.box(0.6, 0.06, 0.5, gx, 0, gz + 0.1, P5.shellD); } cross(Q, gx, 1.11, gz - 0.28, 0.17);
  for (const [x, z, ry, o] of [[-0.68, 0.1, 0.75, 1.0], [0.66, -0.28, -0.75, 0.13], [bx, bz, 0.25, 1.1]] as [number, number, number, number][]) { const g = Q.sub(x, z, ry); g.box(0.16, 0.07, 0.16, 0, 0, 0.13, P5.shellD); valve(up(g.sub(0, -0.03), 0.1), 0.36, 0.055, 0.06, SHC, hue, false, 3); valveUp(up(g.sub(0, -0.03), 0.115), 0.36, 0.09, o, SHC, hue, 3); } Q.box(0.06, 0.18, 0.04, bx + 0.04, 0.09, bz + 0.16, 0xfff6ea, true);
  for (const [x, z, c] of [[0.24, 0.72, NIGHT], [0.42, 0.78, NIGHT], [0.6, 0.66, NIGHT], [0.02, 0.42, DOC], [-0.8, 0.6, 0xf0e6ea], [-0.38, 0.56, NIGHT], [-0.3, 0.7, NIGHT]] as V3[]) Q.box(0.055, 0.18, 0.045, x, 0, z, c); Q.box(0.26, 0.13, 0.17, 0.7, 0.04, -0.76, P5.shell); for (const [x, z, c] of [[-0.68, -0.4, CO[0]], [0.36, -0.68, CO[2]]] as V3[]) Q.cone(0.08, 0.2, 4, x, 0, z, c);
  solarSail(Q, -0.76, 0, -0.72, 0.5, { ry: 0.5, far: true }); mast(Q, -0.95, -0.12, 0.92, 0.26, 0.16, 0.02, 0xd8d0d4); cocotier(Q, 0.82, -0.5, 0.94, 263, { lean: 0.02, ry: -0.3, crown: 0.15, far: true });
}
/** La valve du dessus, le creux vers le bas, ouverte de `open` radians autour du talon */
function valveUp(f: Lean, r: number, deep: number, open: number, c: number, inner: number, n = 9) {
  const A: number[] = [], B: number[] = [], I: number[] = [], J: number[] = [], co = Math.cos(open), so = Math.sin(open), at = (i: number, t: number, off: number): V3 => { const a = ((i / n) - 0.5) * 2.5, q = r * t * (i % 2 ? 1 : 0.9), x = Math.sin(a) * q * 1.02, z = Math.cos(a) * q, y = deep * (1 - Math.pow(2 * t - 0.75, 2) * 0.62) * (t > 0 ? 1 : 0.6) + (i % 2 ? 0 : -0.045 * r * t) + off; return [x, y * co + z * so, z * co - y * so]; };
  for (let i = 0; i < n; i++) for (const [t0, t1] of [[0.06, 0.55], [0.55, 1]]) { const a = at(i, t0, 0), b = at(i + 1, t0, 0), d = at(i + 1, t1, 0), e = at(i, t1, 0), q = i % 2 ? A : B; q.push(...a, ...e, ...d, ...a, ...d, ...b); const g = (k: number, t: number) => at(k, t * 0.985, -0.014), a2 = g(i, t0), b2 = g(i + 1, t0), d2 = g(i + 1, t1), e2 = g(i, t1); (i % 2 ? I : J).push(...a2, ...d2, ...e2, ...a2, ...b2, ...d2); }
  soup(f, A, 0, 0, 0, c); soup(f, B, 0, 0, 0, dark(c, 0.82)); soup(f, I, 0, 0, 0, inner); soup(f, J, 0, 0, 0, P5.shell);
  if (n > 5) for (let i = 0; i < n; i++) f.tube(at(i, 1, -0.006), at(i + 1, 1, -0.006), 0.0055, P5.neon, 'neon', 3);
}

export const MODELS: MahinaMaquettes = { frontInfirmary: { size: 2, ages: { 2: landSick, 3: endless, 4: guilty, 5: pearls } } };
