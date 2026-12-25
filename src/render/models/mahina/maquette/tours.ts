import * as THREE from 'three';
import type { MahinaMaquettes } from '../maquette';
import type { Parts } from '../../../parts';
import type { ModelKit, V3 } from '../../../frame';
import { Lean, H } from '../../../maquette';
import { folk, type FolkO } from '../../../barber';
import { limb } from '../../../fire';
import { TEAM_BANNER, TEAM_FLAG } from '../../../teamPaint';
import { P0, P1, P2, P3, P4, P5, cloth, dark } from '../kit';
import { basket, carvedPost, cocoLamp, cocotier, facet, fern, gourd, hen, hullRoof, lash, paepae, palmRoof, pig, smokeAt, soil, soup, starRing, stone, tapaBand, torch, up } from '../pieces';

/**
 * La tour de guet des Mahina (1 × 1) façon maquette (lots 12b et 13l, déc. 2026), porte vers +z : celle du village (`watchtower`,
 * âges 1 à 3 et 5) et celle du camp de la tête de pont (`frontTower`, âges 2 à 5), la même avec de quoi se protéger (`camp`).
 * - L'Âge des Récifs, le guetteur adopté : des frégates ont fait leur nid sur le toit. Le guetteur s'y est endormi, les trois
 *   petits l'ont pris pour leur mère, il leur donne la becquée et n'a plus le droit de descendre. Le père monte la garde pour lui.
 * - L'Âge des Grands Voyages, la pêche au déjeuner : le veilleur s'ennuie, il pêche à la canne depuis sa plate-forme et
 *   remonte un poisson tout grillé, pris sur la table du cuisinier.
 * - L'Âge de la Vapeur, la conque à vapeur : la conque d'alarme est devenue le toit de la tour, une chaudière souffle dedans.
 *   Tout le monde se bouche les oreilles, sauf celui qui dort juste dessous.
 * - Le Temps des Lagons, le grand lézard (le camp seul) : un gecko s'est collé sur le projecteur du mirador blindé, et son
 *   ombre géante, sur la voile qui sèche, fait trembler la garde.
 * - Les Cités-Récifs, le cerf-volant : le guetteur monte la garde sous un grand oiseau de voiles solaires, un enfant au sol
 *   fait la même chose avec trois bouts de tapa.
 *
 * Ce qui ne bouge pas : le demi-côté du fût à la hauteur du chemin de ronde (`TOWER_R` de `ramparts.ts`), car les remparts s'y
 * soudent, et le milieu des côtés, laissé libre au village ; la hauteur de la plate-forme et la place de la sentinelle
 * (`WALK[…].tower`), laissée vide
 */
const PI = Math.PI, EARTH = 0xb89a72, IRON = P2.lashBlack, BRASS = 0xc8a040, CHIP = 0xc8a878;
const SKINS = [0xa8744e, 0x9a6a44, 0xb47e58];
type T = number[];
/** Le quadrilatère a b c d, vu du côté où ses points tournent à l'envers des aiguilles */
const quad = (t: T, a: V3, b: V3, c: V3, d: V3) => t.push(...a, ...b, ...c, ...a, ...c, ...d);
/** Les deux faces d'un polygone convexe */
const both = (t: T, ...q: V3[]) => { for (let i = 1; i + 1 < q.length; i++) t.push(...q[0], ...q[i], ...q[i + 1], ...q[0], ...q[i + 1], ...q[i]); };
/** Le côté `k` du fût : le même repère, tourné d'un quart de tour (0 : la façade) */
const side = (f: Lean, k: number) => f.sub(0, 0, (k * PI) / 2);
/** Une pièce qui se balance autour de `at` (repère de f), l'axe donné dans le repère du modèle */
const swing = (K: ModelKit, f: Lean, at: V3, axis: V3, amp: number, freq: number) => { const w = f.w(...at); return f.on(K.sway(w, axis, amp, freq), w); };
const child = (K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, o: FolkO) => folk(K, f.sub(x, z, ry, 0.74), 0, 0, 0, c, o);
/** Le drapeau du joueur sur sa hampe */
function pennon(f: Lean, x: number, y: number, z: number, h: number, c: number, w = 0.18, s = 1) { f.wall(0.006, 0.009, h, 5, x, y, z, c); f.add(new THREE.OctahedronGeometry(0.014), x, y + h + 0.008, z, P1.nacre); f.box(w, 0.105, 0.004, x + s * (w / 2 + 0.007), y + h - 0.125, z, TEAM_FLAG); }
/** L'étendard du camp : une haute perche, la bannière pendue à sa traverse */
function standard(f: Lean, x: number, z: number, h: number, c: number) { f.wall(0.008, 0.011, h, 5, x, 0, z, c); f.add(new THREE.OctahedronGeometry(0.017), x, h + 0.01, z, P1.nacre); f.tube([x - 0.065, h - 0.03, z + 0.01], [x + 0.065, h - 0.03, z + 0.01], 0.005, c, false, 4); f.box(0.115, 0.28, 0.004, x, h - 0.32, z + 0.014, TEAM_BANNER); }
/** Un filet tendu entre quatre coins : `n` brins de a-d vers b-c, `m` en travers, creusé de `sag` */
function net(f: Lean, a: V3, b: V3, c: V3, d: V3, n: number, m: number, col: number, o: { sag?: number; r?: number; glow?: 'neon' } = {}) {
  const mix = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], at = (u: number, w: number): V3 => { const q = mix(mix(a, b, u), mix(d, c, u), w); return [q[0], q[1] - (o.sag ?? 0) * Math.sin(w * PI) * (0.6 + 0.4 * Math.sin(u * PI)), q[2]]; };
  for (let i = 0; i <= n; i++) for (let k = 0; k < 3; k++) f.tube(at(i / n, k / 3), at(i / n, (k + 1) / 3), o.r ?? 0.0028, col, o.glow, 3);
  for (let j = 0; j <= m; j++) f.tube(at(0, j / m), at(1, j / m), o.r ?? 0.0028, col, o.glow, 3);
  return at;
}

// ---------- L'Âge des Grands Voyages : la pêche au déjeuner ----------

/** Poisson pendu par la bouche au point (x, y, z), long de `l`, de profil dans le plan de x tourné de `ry` ; `grill` : les marques du gril */
function fish(f: Lean, x: number, y: number, z: number, l: number, ry: number, c: number, o: { grill?: boolean; flat?: boolean } = {}) {
  const g = f.sub(x, z, ry), P = (u: number, w: number, d: number): V3 => (o.flat ? [-w * l, y + d * l + l * 0.05, u * l] : [w * l, y - u * l, d * l]), A: T = [], B: T = [];
  // le corps en fuseau aplati, la queue en croissant, la dorsale et la nageoire du ventre
  const R = ([[0, 0.02], [0.1, 0.115], [0.28, 0.185], [0.48, 0.145], [0.72, 0.035]] as const).map(([u, w]): V3[] => [P(u, w, 0), P(u, 0, w * 0.42), P(u, -w, 0), P(u, 0, -w * 0.42)]);
  for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; both(i < 1 || i > 2 ? A : B, R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]); }
  both(B, P(0.7, 0, 0), P(1, -0.17, 0), P(0.88, 0, 0)); both(B, P(0.7, 0, 0), P(0.88, 0, 0), P(1, 0.17, 0)); both(B, P(0.14, 0.13, 0), P(0.24, 0.27, 0), P(0.52, 0.2, 0), P(0.5, 0.13, 0)); both(A, P(0.42, -0.14, 0), P(0.54, -0.23, 0), P(0.58, -0.09, 0));
  soup(g, A, 0, 0, 0, c); soup(g, B, 0, 0, 0, dark(c, 0.8));
  if (o.flat) return;
  for (const d of [-1, 1]) { g.add(new THREE.OctahedronGeometry(l * 0.03), 0.035 * l, y - 0.1 * l, d * 0.036 * l, 0x1a1816); if (o.grill) for (let k = 0; k < 3; k++) for (const e of [-1, 1]) { const u = 0.24 + k * 0.12, w = 0.13 - k * 0.03; g.tube(P(u, 0, d * (0.082 - k * 0.01)), P(u + e * 0.03, e * w, d * 0.018), 0.0045, 0x4a2c1c, false, 3); } }
}

// ---------- L'Âge des Récifs : le guetteur adopté ----------

const JET = 0x2a2a32, DOWN = 0xf6f1e6, BILL = 0x8a98a4, GAPE = 0xf0843c;
/** Un petit de frégate dans son duvet, aussi gros qu'un homme, le bec grand ouvert (il regarde vers +z local). 150 triangles */
function chick(f: Lean, x: number, y: number, z: number, ry: number, s: number) {
  const g = up(f.sub(x, z, ry, s), y / s); g.ball(0.085, 0, 0.06, 0, DOWN, false, 1, 0.95, 1, 1); g.ball(0.052, 0, 0.158, 0.026, DOWN, false, 1, 1, 1, 0); for (const u of [-1, 1]) { g.ball(0.011, u * 0.041, 0.168, 0.05, 0x1a1816); facet(g, [[u * 0.07, 0.1, 0.02], [u * 0.125, 0.115, 0.05], [u * 0.075, 0.045, 0.04]], dark(DOWN, 0.9), true); }
  // le bec : deux longues mandibules grises, grandes ouvertes, et le gosier orange tendu entre les deux
  limb(g, [0, 0.182, 0.045], [0, 0.29, 0.125], 0.027, 0.007, BILL, 5); g.box(0.013, 0.013, 0.026, 0, 0.279, 0.134, BILL); limb(g, [0, 0.146, 0.05], [0, 0.15, 0.205], 0.024, 0.007, BILL, 5); const W = (x: number): V3[] => [[x, 0.15, 0.06], [x, 0.157, 0.165], [x, 0.258, 0.112], [x, 0.185, 0.06]]; for (const x of [-0.013, 0.013]) facet(g, W(x), GAPE, true); facet(g, [W(-0.013)[1], W(0.013)[1], W(0.013)[2], W(-0.013)[2]], dark(GAPE, 0.72), true);
}
/** Le père, debout, la gorge rouge gonflée, une aile en visière, l'autre autour de la lance qu'on lui a laissée */
function sentry(f: Lean, x: number, y: number, z: number, ry: number, s: number) {
  const g = up(f.sub(x, z, ry, s), y / s), gloss = 0x46506a;
  for (const u of [-1, 1]) g.tube([u * 0.018, 0, 0.008], [u * 0.016, 0.045, 0], 0.005, 0xc86a5a, false, 3); g.wall(0.056, 0.026, 0.1, 7, 0, 0.04, 0, JET); g.cone(0.056, 0.06, 7, 0, 0.14, 0, JET); g.ball(0.036, 0, 0.212, 0.012, JET, false, 1, 1, 1.05, 0);
  g.ball(0.05, 0, 0.148, 0.052, 0xc8402e, false, 0.95, 1.1, 0.9, 1); g.tube([0, 0.216, 0.04], [0, 0.222, 0.135], 0.0085, BILL, false, 4); g.tube([0, 0.224, 0.132], [0, 0.202, 0.144], 0.006, BILL, false, 3); for (const u of [-1, 1]) g.ball(0.0075, u * 0.028, 0.222, 0.036, 0xf2ead8);
  for (const u of [-1, 1]) facet(g, [[u * 0.012, 0.06, -0.03], [u * 0.03, 0.05, -0.035], [u * 0.05, -0.09, -0.075]], gloss, true);
  // l'aile en visière, puis celle qui tient la lance
  facet(g, [[0.045, 0.16, -0.01], [0.05, 0.12, -0.01], [0.155, 0.19, 0.0], [0.145, 0.245, 0.01]], gloss, true); facet(g, [[0.145, 0.245, 0.01], [0.155, 0.19, 0.0], [0.03, 0.232, 0.085], [0.015, 0.252, 0.075]], JET, true);
  facet(g, [[-0.045, 0.16, -0.01], [-0.05, 0.1, -0.01], [-0.13, 0.05, 0.02], [-0.14, 0.12, 0.02]], gloss, true); facet(g, [[-0.14, 0.12, 0.02], [-0.13, 0.05, 0.02], [-0.105, 0.09, 0.07]], JET, true); g.tube([-0.125, -0.03, 0.045], [-0.125, 0.36, 0.045], 0.0055, P0.post, false, 4); g.cone(0.012, 0.05, 4, -0.125, 0.355, 0.045, P0.basaltL); g.wall(0.0385, 0.04, 0.014, 6, 0, 0.226, 0.01, P2.lashRed);
}
/** La mère en vol, ses longues ailes coudées et sa queue fourchue, un poisson au bec. 34 triangles */
function glider(f: Lean, x: number, y: number, z: number, ry: number, s: number) {
  const g = up(f.sub(x, z, ry, s), y / s); g.tube([0, 0, -0.07], [0, 0.008, 0.07], 0.018, JET, false, 4); g.ball(0.02, 0, 0.014, 0.08, 0xf2ead8); g.tube([0, 0.012, 0.09], [0, 0.004, 0.14], 0.005, BILL, false, 3);
  for (const u of [-1, 1]) { facet(g, [[u * 0.012, 0.01, 0.05], [u * 0.13, 0.05, 0.075], [u * 0.14, 0.045, 0.02], [u * 0.012, 0.01, -0.02]], JET, true); facet(g, [[u * 0.13, 0.05, 0.075], [u * 0.29, 0.02, -0.02], [u * 0.14, 0.045, 0.02]], 0x3e4456, true); facet(g, [[0, 0, -0.06], [u * 0.012, 0, -0.06], [u * 0.045, 0, -0.17]], JET, true); }
  facet(g, [[-0.03, -0.01, 0.13], [0.03, -0.03, 0.135], [0.0, 0.012, 0.13]], 0x9ab0bc, true);
}

function adopted(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), wood = [P1.carved, 0x7a5236, 0x5c4636][v], twig = [0x9a7a50, 0x8a6e4a, 0xa88a5a][v], still: ModelKit = { ...K, fan: undefined }, E = 0.25, Y = 1.08, N = 1.4, B1 = [dark(P0.basalt, 1.12), P0.basaltL, 0x7c766e, dark(P0.basalt, 0.95)];
  soil(f, [[0, 0.38, 0.16], [0.34, 0.36, 0.16], [-0.36, 0.34, 0.14], [0.32, -0.38, 0.1], [-0.34, -0.36, 0.12]], EARTH, 141);
  // le fût : de grosses pierres de basalte ajustées, posées en quinconce, le socle et ses blocs
  f.shell('bt', 0.68, 0.05, 0.6, 0, 0, 0.03, P0.basaltL); f.shell('bfdrl', 0.68, 0.05, 0.6, 0, 0, 0.03, dark(P0.basaltL, 1.12)); f.shell('b', E * 2, 1.0, E * 2, 0, 0.05, 0, dark(P0.basalt, 0.72));
  for (let k = 0; k < 4; k++) {
    const g = side(f, k); for (let row = 0; row < 8; row++) { const n = row % 2 ? 4 : 3, w = 0.5 / n; for (let i = 0; i < n; i++) { const u = -0.25 + (i + 0.5) * w; if (!k && row > 1 && row < 5 && Math.abs(u) < 0.13) continue; g.plate(w - 0.012, 0.108, 0.007, u, 0.056 + row * 0.1225, E + 0.002, B1[Math.floor(H(row * 5 + i, k + 3) * 4)]); } }
    tapaBand(g, 0, 0.985, E + 0.008, 0.5, 0.05, { a: P2.lashRed, b: P0.tapaBlack });
    // les perches de la plate-forme, son garde-corps noué
    g.tube([-0.23, 0.86, 0.255], [-0.29, 1.05, 0.3], 0.012, wood, false, 5); g.tube([0.23, 0.86, 0.255], [0.29, 1.05, 0.3], 0.012, wood, false, 5); g.tube([-0.33, 1.2, 0.3], [0.33, 1.2, 0.3], 0.0085, P0.postD, false, 5); g.tube([-0.31, 1.14, 0.3], [0.31, 1.14, 0.3], 0.005, P0.sennit, false, 4); for (let i = 0; i < 4; i++) g.shell('tb', 0.011, 0.12, 0.011, -0.18 + i * 0.12, Y, 0.3, P0.postD);
  }
  f.box(0.62, 0.03, 0.62, 0, 1.05, 0, P0.post); for (let i = 0; i < 9; i++) f.shell('bfd', 0.007, 0.0024, 0.62, -0.28 + i * 0.07, Y, 0, P0.postD); for (const x of [-0.28, 0.28]) for (const z of [-0.28, 0.28]) { carvedPost(f, x, Y, z, N - Y + 0.02, 0.0145, { c: wood, top: false }); lash(f, [x, Y, z], [x, N, z], 0.9, 0.016, [P0.sennit, P2.lashRed, P0.sennit], 0.012); }
  for (const s of [-1, 1]) { f.tube([-0.33, N, s * 0.28], [0.33, N, s * 0.28], 0.012, wood, false, 5); f.tube([s * 0.28, N + 0.018, -0.33], [s * 0.28, N + 0.018, 0.33], 0.012, wood, false, 5); }
  // la porte haute, son échelle taillée dans un tronc, la bannière, les lampes, ce qui tombe d'un nid
  f.box(0.16, 0.24, 0.012, 0, 0.3, E, 0x2a201a); f.plate(0.1, 0.19, 0.004, 0, 0.3, E + 0.006, 0xc87a3a, true); for (const s of [-1, 1]) f.box(0.026, 0.26, 0.03, s * 0.082, 0.29, E + 0.008, wood); f.box(0.23, 0.035, 0.036, 0, 0.55, E + 0.01, wood); tapaBand(f, 0, 0.553, E + 0.031, 0.2, 0.026, { kind: 'losanges' });
  f.tube([0, 0, 0.46], [0, 0.33, 0.275], 0.025, P0.post, false, 6); for (let i = 0; i < 5; i++) f.shell('bd', 0.07, 0.014, 0.034, 0, 0.05 + i * 0.062, 0.45 - i * 0.035, i % 2 ? 0xc0a47c : 0xa88a64); f.box(0.105, 0.3, 0.006, -0.175, 0.62, E + 0.014, TEAM_BANNER); f.tube([-0.24, 0.925, E + 0.016], [-0.11, 0.925, E + 0.016], 0.005, wood, false, 4);
  cocoLamp(f, 0.14, 0.6, E + 0.045, 0.12); for (const x of [-0.24, 0.24]) cocoLamp(f, x, 1.29, 0.24, 0.1); for (const [u, y, h] of [[0.19, 0.9, 0.2], [0.09, 0.94, 0.12], [0.225, 0.6, 0.16]]) { facet(f, [[u - 0.012, y, E + 0.014], [u - 0.004, y - h, E + 0.014], [u + 0.004, y - h, E + 0.014], [u + 0.013, y, E + 0.014]], 0xe8e2d4); } for (const [u, y, h] of [[-0.1, 0.92, 0.22], [0.08, 0.95, 0.14], [0.02, 0.7, 0.1]]) facet(side(f, 1), [[u - 0.012, y, E + 0.014], [u - 0.004, y - h, E + 0.014], [u + 0.004, y - h, E + 0.014], [u + 0.013, y, E + 0.014]], 0xe8e2d4);

  // le nid, plus large que la tour
  f.wall(0.35, 0.24, 0.13, 10, 0, N + 0.03, 0, twig); f.wall(0.24, 0.12, 0.045, 8, 0, N - 0.012, 0, dark(twig, 0.7)); f.add(new THREE.RingGeometry(0.27, 0.352, 10, 1).rotateX(-PI / 2), 0, N + 0.158, 0, dark(twig, 1.12)); f.add(new THREE.CircleGeometry(0.28, 10).rotateX(-PI / 2), 0, N + 0.11, 0, dark(twig, 0.62));
  for (let i = 0; i < 44; i++) { const a = i * 0.777, w = 0.32 + H(i, 5) * 0.03, d = 0.4 + H(i, 6) * 0.35, y = N + 0.05 + H(i, 7) * 0.12, q = (b: number, m: number, h: number): V3 => [Math.cos(b) * m, h, Math.sin(b) * m]; f.tube(q(a - d / 2, w + (y - N - 0.1) * 0.5 + 0.03, y), q(a + d / 2, w + 0.02 + H(i, 8) * 0.05, y + (H(i, 9) - 0.4) * 0.07), 0.0065, [twig, dark(twig, 0.78), 0xc8a878, 0x6a5238][i % 4], false, 3); }
  // les trois petits, et leur mère d'adoption qui distribue les poissons
  for (const [x, z, a, s, k] of [[-0.155, 0.15, 2.2, 1.08, 0], [0.195, -0.1, -0.94, 1.02, 1], [-0.12, -0.165, 0.63, 1.1, 2]]) { const draw = (q: Lean) => chick(q, x, N + 0.115, z, a, s); if (K.fan) K.fan((q) => draw(f.on(q, [0, 0, 0])), f.w(x, N + 0.12, z), [Math.cos(a), 0, -Math.sin(a)], 0.09, 1.2, k * 0.33, 0.012); else draw(f); }
  { const g = up(f.sub(0.04, 0.05, 0.63, 1.18), (N + 0.125) / 1.18); folk(still, g, 0, 0, 0, cloth(1, 1 + v), { L: [-0.085, 0.2, 0.02], R: [0.085, 0.165, 0.03], beard: [0x2a2420, 0.016] }); fish(g, 0.092, 0.175, 0.034, 0.095, 0.1, 0x9ab0bc); fish(g, -0.092, 0.215, 0.024, 0.1, 0.1, 0xc4d6de); for (const [a, b] of [[-0.012, 0.03], [0.01, -0.02], [0.016, 0.018]]) g.tube([a, 0.178, 0], [a * 3, 0.21, b], 0.003, 0xc8a878, false, 3); }
  // le père de garde sur le garde-corps, et la mère, la vraie, qui rentre de la pêche
  sentry(f, 0.305, 1.208, 0.06, 0.95, 1.08); { const w = f.w(0, 1.84, 0), q = f.on(K.turn(w, [0, 1, 0], 0.5), w); glider(q, 0.3, 1.84, 0, PI, 0.95); }

  // ce qui reste du poste de garde : la natte, la conque muette, les pierres de fronde
  f.box(0.13, 0.006, 0.22, -0.17, Y, -0.13, P1.mat); f.box(0.13, 0.002, 0.016, -0.17, Y + 0.006, -0.06, P2.lashRed); f.add(new THREE.ConeGeometry(0.026, 0.075, 6, 1).rotateZ(1.3), -0.2, Y + 0.028, 0.22, P1.nacre); for (let i = 0; i < 6; i++) stone(f, 0.17 + (i % 3) * 0.032, Y + (i > 4 ? 0.02 : 0), -0.22 + Math.floor(i / 3) * 0.034, 0.016, P0.basaltL, i + 40); gourd(f, -0.24, Y, 0.02, 0.9);

  // la noria du poisson : la potence, le panier qui monte, l'équipe qui tire et n'en peut plus
  f.tube([-0.3, 1.2, 0.22], [-0.36, 1.26, 0.42], 0.012, wood, false, 5); f.tube([-0.31, 1.09, 0.3], [-0.345, 1.235, 0.375], 0.008, wood, false, 4); f.add(new THREE.TorusGeometry(0.018, 0.006, 3, 7).rotateY(PI / 2), -0.36, 1.235, 0.42, P0.postD);
  { const q = swing(K, f, [-0.36, 1.22, 0.43], [1, 0, 0.4], 0.05, 0.4); q.tube([-0.36, 1.22, 0.432], [-0.36, 0.76, 0.432], 0.0032, P0.sennit, false, 3); basket(q, -0.36, 0.64, 0.432, 0.052, 0x7a8a94); for (const s of [-1, 1]) q.tube([-0.36, 0.77, 0.432], [-0.36 + s * 0.05, 0.695, 0.432], 0.0026, P0.sennit, false, 3); for (let i = 0; i < 4; i++) fish(q, -0.385 + i * 0.018, 0.745 - (i % 2) * 0.01, 0.42 + (i % 2) * 0.02, 0.085, 0.4 + i, [0x9ab0bc, 0xd89a5a][i % 2]); }
  f.tube([-0.36, 1.225, 0.41], [-0.215, 0.14, 0.44], 0.0032, P0.sennit, false, 3); folk(still, f, -0.2, 0.455, -0.4, cloth(1, 3), { step: 0.04, L: [-0.012, 0.16, 0.035], R: [0.012, 0.13, 0.035] }); { const x = -0.42, z = 0.36; f.box(0.06, 0.05, 0.06, x, 0, z - 0.03, P0.basaltL); folk(still, f, x, z - 0.02, 0.9, cloth(1, 5), { y: 0.05, sit: true, L: [-0.03, 0.085, 0.05], R: [0.012, 0.17, 0.034] }); }
  // le chef sous sa feuille de bananier, à cause des petits ; l'enfant qui vole avec deux plumes ; le cochon voleur
  { const x = 0.24, z = 0.44, g = folk(still, f, x, z, 0.35, P0.tapa, { hair: 0xe8e4dc, beard: [0xe8e4dc, 0.04], L: [-0.06, 0.1, 0.02], R: [0.03, 0.2, 0.03] }); g.tube([0.03, 0.17, 0.03], [0.012, 0.25, 0.01], 0.005, 0x6f9a3c, false, 4); facet(g, [[-0.1, 0.225, 0.0], [0.0, 0.255, -0.05], [0.11, 0.225, 0.0], [0, 0.25, 0.05]], 0x5f9440, true); for (const [a, b] of [[-0.03, 0.01], [0.045, -0.01]]) g.box(0.022, 0.004, 0.02, a, 0.249, b, 0xf4f0e6); }
  child(still, f, 0.42, 0.3, 0.9, cloth(1, 2), { step: 0.03, L: [-0.1, 0.15, 0.01], R: [0.1, 0.15, 0.01] }); { const h = f.sub(0.42, 0.3, 0.9, 0.74); for (const s of [-1, 1]) facet(h, [[s * 0.1, 0.14, 0.02], [s * 0.21, 0.19, 0.03], [s * 0.19, 0.12, -0.02]], JET, true); }
  { const g = f.sub(0.3, -0.39, 0.5); pig(g, 0, 0, 0, 0, 0x4a3c36, 0.9); fish(g, 0.085, 0.04, 0, 0.075, 0.2, 0x9ab0bc); } basket(f, -0.32, 0, 0.47, 0.042, 0x7a8a94); for (let i = 0; i < 3; i++) fish(f, -0.335 + i * 0.016, 0.075, 0.47, 0.06, i * 0.9, 0x9ab0bc, { flat: true }); gourd(f, -0.43, 0, -0.32, 1.2); gourd(f, -0.38, 0, -0.36, 1);
  for (const [x, z, a] of [[0.12, 0.47, 0.3], [0.36, 0.16, 1.9], [-0.1, 0.42, 2.6]]) facet(f, [[x, 0.006, z], [x + Math.cos(a) * 0.05 - Math.sin(a) * 0.008, 0.012, z + Math.sin(a) * 0.05 + Math.cos(a) * 0.008], [x + Math.cos(a) * 0.05 + Math.sin(a) * 0.008, 0.006, z + Math.sin(a) * 0.05 - Math.cos(a) * 0.008]], JET, true);
  for (const s of [-1, 1]) torch(f, s * 0.325, 1.19, s * 0.325, 0.13); torch(f, 0.455, 0, 0.46, 0.28); torch(f, -0.45, 0, -0.44, 0.28); for (const [x, z, s] of [[-0.46, 0.16, 0.05], [0.44, -0.3, 0.05], [-0.28, -0.44, 0.05]]) fern(f, x, z, s, Math.round(x * 90 + z * 50));

  if (!K.far) return;
  const e = new Lean(K.far()); soil(e, [[0, 0.1, 0.42]], EARTH, 142); e.shell('b', 0.68, 0.05, 0.6, 0, 0, 0.03, P0.basaltL); e.shell('b', E * 2, 1.0, E * 2, 0, 0.05, 0, P0.basalt); for (let k = 0; k < 4; k++) { const g = side(e, k); for (const y of [0.18, 0.42, 0.67]) g.plate(0.5, 0.11, 0.008, 0, y, E, k % 2 ? P0.basaltL : dark(P0.basalt, 1.22)); g.plate(0.5, 0.05, 0.012, 0, 0.985, E, P0.tapa); g.plate(0.66, 0.012, 0.012, 0, 1.195, 0.295, P0.postD); }
  e.box(0.62, 0.03, 0.62, 0, 1.05, 0, P0.post); for (const x of [-0.28, 0.28]) for (const z of [-0.28, 0.28]) e.box(0.028, N - Y, 0.028, x, Y, z, wood); e.wall(0.36, 0.23, 0.15, 7, 0, N, 0, twig); e.add(new THREE.CircleGeometry(0.35, 7).rotateX(-PI / 2), 0, N + 0.145, 0, dark(twig, 0.75));
  for (const [x, z] of [[-0.155, 0.15], [0.195, -0.1], [-0.12, -0.165]]) { e.ball(0.1, x, N + 0.19, z, DOWN); e.cone(0.034, 0.1, 4, x * 0.7, N + 0.25, z * 0.7, GAPE); } e.box(0.065, 0.21, 0.05, 0.04, N + 0.125, 0.05, SKINS[0], false, 0, 0.63); e.box(0.09, 0.2, 0.08, 0.305, 1.2, 0.06, JET, false, 0, 0.95); e.ball(0.055, 0.35, 1.36, 0.095, 0xc8402e); e.box(0.105, 0.3, 0.008, -0.175, 0.62, E + 0.014, TEAM_BANNER); e.plate(0.1, 0.19, 0.012, 0, 0.3, E, 0xc87a3a, true);
  for (const [x, z, c] of [[-0.2, 0.455, cloth(1, 3)], [0.24, 0.44, P0.tapa], [0.42, 0.3, cloth(1, 2)], [-0.42, 0.34, cloth(1, 5)]]) e.box(0.05, 0.16, 0.04, x, 0, z, c); for (const [x, z] of [[0.455, 0.46], [-0.45, -0.44]]) { e.wall(0.008, 0.01, 0.28, 3, x, 0, z, P0.postD); e.cone(0.02, 0.06, 4, x, 0.28, z, 0xffa040, true); } for (const s of [-1, 1]) e.cone(0.022, 0.07, 4, s * 0.325, 1.33, s * 0.325, 0xffa040, true);
}

// ---------- L'Âge des Grands Voyages : la tour ----------

function voyages(p: Parts, K: ModelKit, v: number, camp: boolean) {
  const f = new Lean(p), th = [P2.thatch, dark(P2.thatch, 0.9), P2.thatchL][v], wood = [P1.carved, 0x7a5236, 0x5c4636][v], red = P2.lashRed, black = P2.lashBlack, E = 0.263, TOP = 0.43, Y = 1.053, catchC = [0xd8683a, 0xd88a3a, 0xc85a44][v];
  soil(f, [[0, 0.4, 0.15], [0.35, 0.34, 0.17], [-0.36, 0.33, 0.14], [0.32, -0.38, 0.11], [-0.36, -0.34, 0.12]], EARTH, 121);
  // la terrasse du pā : terre tenue par des rondins et des piquets, pierres au pied, la palissade de pieux au-dessus
  f.shell('bt', E * 2, TOP, E * 2, 0, 0, 0, P2.earth); f.shell('bfdrl', E * 2, TOP, E * 2, 0, 0, 0, dark(EARTH, 0.94));
  for (let k = 0; k < 4; k++) {
    const g = side(f, k);
    for (const y of [0.1, 0.245, 0.39]) g.tube([-E - 0.012, y, E + 0.003], [E + 0.012, y, E + 0.003], 0.0125, y === 0.245 ? dark(P0.post, 0.86) : P0.post, false, 5);
    for (let i = 0; i < 5; i++) if (k || i !== 2) g.wall(0.009, 0.011, TOP + 0.02, 4, -0.22 + i * 0.11, 0, E + 0.016, P0.postD);
    for (let i = 0; i < 7; i++) if (k || Math.abs(i - 3) > 0) g.plate(0.05 + H(i, k) * 0.02, 0.05 + H(i, k + 4) * 0.03, 0.02, -0.21 + i * 0.07, 0, E + 0.012, i % 2 ? P0.basalt : P0.basaltL);
    for (let i = 0; i < 7; i++) { const u = -0.225 + i * 0.075; if (!k && Math.abs(u) < 0.09) continue; const h = 0.15 + H(i, k + 9) * 0.05; g.wall(0.0125, 0.0135, h, 4, u, TOP, 0.235, i % 2 ? P2.palisade : dark(P2.palisade, 0.86)); g.add(new THREE.ConeGeometry(0.013, 0.036, 4, 1, true), u, TOP + h + 0.018, 0.235, 0xc0a47c); }
    for (const [a, b] of k ? [[-0.24, 0.24]] : [[-0.24, -0.07], [0.07, 0.24]]) g.tube([a, TOP + 0.09, 0.249], [b, TOP + 0.09, 0.249], 0.0075, red, false, 4);
  }
  for (const s of [-1, 1]) carvedPost(f, s * 0.085, TOP, 0.25, 0.24, 0.014, { c: red, face: true });
  // l'échelle taillée dans un tronc, jusqu'à la terrasse
  f.tube([0, 0, 0.46], [0, TOP + 0.03, 0.262], 0.026, P0.post, false, 6); for (let i = 0; i < 6; i++) f.shell('bd', 0.07, 0.014, 0.034, 0, 0.05 + i * 0.066, 0.452 - i * 0.03, i % 2 ? 0xc0a47c : 0xa88a64);
  // les quatre grands poteaux liés, leurs croisillons, le plancher de la plate-forme de combat
  const g = up(f, TOP);
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) { carvedPost(g, x, 0, z, 0.98, 0.02, { c: wood, top: false }); for (const t of [0.2, 0.44, 0.58, 0.86]) lash(g, [x, 0, z], [x, 0.98, z], t, 0.021, [black, red, black], 0.013); }
  for (let k = 0; k < 4; k++) { const s = side(g, k); for (const d of [-1, 1]) s.tube([d * 0.2, 0.2, 0.2], [-d * 0.2, 0.55, 0.2], 0.0085, P0.postD, false, 4); s.shell('b', 0.64, 0.024, 0.024, 0, 0.576, 0.2, P0.postD); }
  f.box(0.66, 0.026, 0.64, 0, Y - 0.026, 0.005, dark(CHIP, 0.86)); for (let i = 0; i < 8; i++) f.shell('bfd', 0.006, 0.0022, 0.64, -0.29 + i * 0.082, Y, 0.005, dark(CHIP, 0.62));
  // le garde-corps de planches rouges semées de nacre, ouvert au coin du pêcheur
  for (const [k, a, b] of [[0, -0.32, 0.1], [1, -0.16, 0.32], [2, -0.32, 0.32], [3, -0.32, 0.32]]) {
    const s = side(f, k), m = (a + b) / 2, w = b - a; s.box(w, 0.045, 0.01, m, Y + 0.012, 0.315, red); s.tube([a, Y + 0.115, 0.315], [b, Y + 0.115, 0.315], 0.0085, wood, false, 4);
    const n = Math.round(w / 0.107); for (let i = 0; i <= n; i++) s.shell('tb', 0.012, 0.11, 0.012, a + (i * w) / n, Y, 0.315, black); for (let i = 0; i < n; i++) s.add(new THREE.CircleGeometry(0.0095, 4), a + ((i + 0.5) * w) / n, Y + 0.034, 0.3212, P1.nacre);
  }
  palmRoof(f, 0, 1.4, -0.03, 0.14, 0.29, 0.26, { c: th, rows: 4, segs: 6, lash: [black, red] });
  for (const z of [-0.2, 0.2]) f.tube([-0.25, 1.395, z], [0.25, 1.395, z], 0.012, wood, false, 5);
  for (const s of [-1, 1]) carvedPost(f, s * 0.255, 1.375, 0.2, 0.05, 0.014, { c: red, face: true });
  // le pêcheur, assis les pieds dans le vide, sa longue canne de bambou, et la prise qui monte
  const tip: V3 = [0.44, 1.5, 0.43], F = folk(K, f, 0.225, 0.29, 0.62, cloth(2, 1 + v), { y: Y, sit: true, hat: 'brim', L: [-0.01, Y + 0.075, 0.06], R: [0.02, Y + 0.058, 0.04] }), hd = F.w(0.02, Y + 0.05, 0.03);
  { const a: V3 = [hd[0] - 0.03, hd[1] - 0.05, hd[2] - 0.05], m: V3 = [0.33, 1.29, 0.365]; new Lean(p, 0, 0, 0, 1, 0).tube(a, f.w(...m), 0.0055, P0.bamboo, false, 4); f.tube(m, tip, 0.004, P0.bamboo, false, 4); }
  { const q = swing(K, f, tip, [0.5, 0, -0.86], 0.075, 0.45); q.tube(tip, [tip[0], 0.66, tip[2]], 0.0022, 0xf4ead2, false, 3); fish(q, tip[0], 0.665, tip[2], 0.27, 0.45, catchC, { grill: true }); }
  // son compère, une feuille de bananier en guise d'assiette ; la prise du jour pend déjà au garde-corps
  folk(K, f, -0.12, 0.16, 0.75, cloth(2, 2), { y: Y, L: [-0.03, Y + 0.115, 0.06], R: [0.03, Y + 0.115, 0.06], look: { amp: 0.35, freq: 0.3 } }); { const h = f.sub(-0.12, 0.16, 0.75); facet(h, [[-0.05, Y + 0.127, 0.06], [0, Y + 0.12, 0.1], [0.05, Y + 0.127, 0.06], [0, Y + 0.124, 0.03]], 0x5f9440, true); }
  for (let i = 0; i < 3; i++) { const x = -0.27 + i * 0.075; f.tube([x, Y + 0.02, 0.328], [x, Y - 0.05, 0.332], 0.0016, P0.sennit, false, 3); if (i === 1) gourd(f, x, Y - 0.11, 0.336, 0.95); else fish(f, x, Y - 0.045, 0.334, 0.1, 0, i ? 0xb8a05a : 0x7a8a9a); }
  // le tambour d'alarme en pirogue, pendu sous le toit, que personne ne frappe ; la lampe
  g.tube([-0.12, 0.8, -0.16], [0.12, 0.8, -0.16], 0.028, wood, false, 7); for (const s of [-1, 1]) { g.add(new THREE.ConeGeometry(0.028, 0.05, 7, 1, true).rotateZ(-s * PI / 2), s * 0.145, 0.8, -0.16, dark(wood, 0.8)); g.tube([s * 0.08, 0.82, -0.16], [s * 0.08, 0.965, -0.19], 0.0025, P0.sennit, false, 3); } g.shell('bd', 0.14, 0.006, 0.012, 0, 0.823, -0.145, 0x2a2018);
  cocoLamp(f, -0.2, 1.27, 0.27, 0.11); cocoLamp(f, 0.0, 1.27, -0.28, 0.11);
  // la cuisine du bas : le four de pierres, la table aux poissons (il en manque un), le cuisinier qui saute après le sien
  for (let i = 0; i < 8; i++) { const a = i * 0.785; stone(f, 0.4 + Math.cos(a) * 0.056, 0, 0.21 + Math.sin(a) * 0.05, 0.018, i % 2 ? P0.basaltL : P0.basalt, i + 3); }
  f.add(new THREE.CircleGeometry(0.05, 7).rotateX(-PI / 2), 0.4, 0.012, 0.21, 0xe8622e, true); for (const [a, b, s] of [[0, 0, 1], [0.02, 0.012, 0.7], [-0.018, 0.008, 0.6]]) f.cone(0.016 * s, 0.06 * s, 5, 0.4 + a, 0.012, 0.21 + b, P0.fire, true);
  for (const s of [-1, 1]) f.tube([0.4 + s * 0.075, 0, 0.21], [0.4 + s * 0.062, 0.1, 0.21], 0.005, P0.postD, false, 4); f.tube([0.33, 0.1, 0.21], [0.47, 0.1, 0.21], 0.004, P0.bamboo, false, 4); fish(f, 0.4, 0.098, 0.213, 0.075, 0, 0xc8743a); smokeAt(K, f, 0.4, 0.14, 0.2, 1);
  f.shell('b', 0.2, 0.012, 0.09, 0.2, 0.045, 0.435, CHIP); for (const s of [-1, 1]) f.shell('tb', 0.014, 0.045, 0.07, 0.2 + s * 0.075, 0, 0.435, wood); for (const [u, w] of [[-0.065, 0], [-0.015, 1], [0.075, 2]]) { fish(f, 0.2 + u, 0.058, 0.4, 0.08, 0.15 * (w - 1), [0x8a9aa4, catchC, 0xb8a05a][w], { flat: true }); }
  folk(K, f, 0.335, 0.33, 0.75, cloth(2, 0), { y: 0.025, step: 0.045, apron: P0.tapa, L: [-0.03, 0.245, 0.045], R: [0.03, 0.235, 0.05], work: { s: 1, amp: 0.4, freq: 2.2, tool: (h, q) => { h.tube(q, [q[0], q[1] + 0.05, q[2] + 0.03], 0.0035, P0.post, false, 3); h.box(0.022, 0.03, 0.005, q[0], q[1] + 0.045, q[2] + 0.032, 0xc0a47c); } } });
  child(K, f, 0.075, 0.45, 1.2, cloth(2, 4), { L: [-0.02, 0.09, 0.035], R: [0.05, 0.2, 0.06], step: 0.02 });
  // la lisière : le cochon qui espère, le râtelier, les torches, la fougère, le drapeau
  pig(f, 0.44, 0, 0.47, 2.2, 0x3a302c, 0.72); torch(f, -0.17, 0, 0.45, 0.24); fern(f, 0.44, -0.42, 0.08, 7); fern(f, -0.45, -0.17, 0.06, 5);
  for (let i = 0; i < 5; i++) { const x = 0.24 + i * 0.026; f.tube([x, 0, -0.36], [x - 0.012, 0.34 + (i % 2) * 0.02, -0.325], 0.005, i % 2 ? P0.post : P0.bamboo, false, 4); f.add(new THREE.ConeGeometry(0.009, 0.045, 4, 1, true), x - 0.013, 0.38 + (i % 2) * 0.02, -0.322, P0.basalt); } f.tube([0.21, 0.2, -0.34], [0.38, 0.2, -0.34], 0.006, wood, false, 4); for (const x of [0.215, 0.375]) f.wall(0.007, 0.008, 0.21, 4, x, 0, -0.345, wood);
  pennon(f, -0.31, Y, -0.31, 0.62, wood, 0.18, -1);
  if (!camp) {
    // le carré de kūmara sur ses buttes, la fosse où on les garde, la poule qui gratte
    for (let i = 0; i < 6; i++) { const x = -0.44 + (i % 3) * 0.075, z = 0.33 + Math.floor(i / 3) * 0.085; f.add(new THREE.ConeGeometry(0.034, 0.03, 6, 1, true), x, 0.015, z, 0x7a5a3e); fern(f, x, z, 0.036, i + 20, i % 2 ? 0x5e8f3e : 0x6f9a3c); }
    hen(f, -0.24, 0.36, 2.4); hen(f, -0.29, 0.46, 0.6, 0xe8dcc8);
    f.box(0.14, 0.03, 0.11, -0.4, 0, -0.38, P0.basalt); f.gable(0.16, 0.07, 0.13, -0.4, 0.03, -0.38, th); f.plate(0.05, 0.04, 0.006, -0.4, 0.004, -0.324, 0x2a2018); basket(f, -0.32, 0, -0.29, 0.028, 0xa8624a);
  } else {
    // au camp : les paniers de sable en rempart, les pieux croisés, le filet de pêche en camouflage, l'étendard
    for (const [x, y, z, s] of [[-0.44, 0, 0.44, 1], [-0.345, 0, 0.455, 0.95], [-0.25, 0, 0.45, 1], [-0.395, 0.088, 0.448, 0.86], [-0.3, 0.086, 0.452, 0.84]]) basketOfSand(f, x, y, z, s);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const x = 0.17 + i * 0.13; f.tube([x + s * 0.045, 0, -0.49], [x - s * 0.045, 0.14, -0.43], 0.008, P2.palisade, false, 4); } f.tube([0.12, 0.075, -0.46], [0.48, 0.075, -0.46], 0.008, P0.postD, false, 4);
    camouflage(f, [-0.33, Y, -0.24], [-0.33, Y, 0.27], [-0.475, 0, 0.32], [-0.475, 0, -0.3], v);
    standard(f, -0.45, 0.365, 0.62, wood);
  }
  if (!K.far) return;
  const q = new Lean(K.far());
  soil(q, [[0, 0.1, 0.36]], EARTH, 121); q.shell('b', E * 2, TOP, E * 2, 0, 0, 0, P2.earth); q.shell('tb', 0.5, 0.17, 0.5, 0, TOP, 0, P2.palisade); for (const y of [0.1, 0.39]) q.shell('tb', E * 2 + 0.03, 0.025, E * 2 + 0.03, 0, y, 0, P0.post);
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) q.wall(0.02, 0.022, 0.98, 3, x, TOP, z, wood);
  q.shell('', 0.66, 0.05, 0.64, 0, Y - 0.03, 0, dark(CHIP, 0.86)); for (let k = 0; k < 4; k++) side(q, k).box(0.64, 0.05, 0.012, 0, Y + 0.03, 0.315, red); palmRoof(q, 0, 1.4, -0.03, 0.14, 0.31, 0.26, { c: th, far: true }); q.box(0.18, 0.1, 0.006, -0.41, Y + 0.49, -0.31, TEAM_FLAG); q.wall(0.007, 0.009, 0.62, 3, -0.31, Y, -0.31, wood);
  for (const [x, y, z] of [[0.335, 0.03, 0.33], [0.22, Y - 0.03, 0.3], [-0.12, Y, 0.16]]) q.box(0.05, 0.17, 0.04, x, y, z, 0x9a6a44); q.tube([0.24, 1.12, 0.31], tip, 0.005, P0.bamboo, false, 3); q.box(0.2, 0.05, 0.08, 0.2, 0, 0.435, CHIP); q.cone(0.03, 0.06, 4, 0.4, 0.01, 0.21, P0.fire, true);
  if (camp) { q.box(0.3, 0.13, 0.07, -0.345, 0, 0.45, P1.mat); facet(q, [[-0.33, Y, -0.24], [-0.475, 0, -0.3], [-0.475, 0, 0.32], [-0.33, Y, 0.27]], 0x7a8a52, true); q.box(0.115, 0.28, 0.006, -0.45, 0.3, 0.38, TEAM_BANNER); }
}
/** Panier de palmes tressées plein de sable : le sac de sable des Grands Voyages */
function basketOfSand(f: Lean, x: number, y: number, z: number, s: number) {
  f.wall(0.044 * s, 0.05 * s, 0.09 * s, 7, x, y, z, y ? P1.mat : dark(P1.mat, 0.9)); for (const t of [0.028, 0.06]) f.wall(0.0495 * s, 0.05 * s, 0.009, 7, x, y + t * s, z, dark(P1.mat, 0.66));
  f.add(new THREE.ConeGeometry(0.044 * s, 0.02, 7, 1, true), x, y + 0.099 * s, z, P0.sand);
}
/** Le filet du camp, ses palmes et ses feuilles piquées dans les mailles */
function camouflage(f: Lean, a: V3, b: V3, c: V3, d: V3, v: number, cols = [0x5f8a3e, 0x7a9a4a, 0x4f7a3a]) {
  const at = net(f, a, b, c, d, 6, 7, P0.sennit, { sag: 0.07 });
  for (let i = 0; i < 22; i++) { const q = at(0.06 + H(i, 31) * 0.88, 0.04 + H(i, 32) * 0.9), r = 0.05 + H(i, 33) * 0.03, t = H(i, 34) * 2 - 1; facet(f, [[q[0] - 0.012, q[1] + r * 0.6, q[2] - t * 0.02], [q[0] - 0.018, q[1], q[2] - r * 0.5], [q[0] - 0.016, q[1] - r, q[2] + t * 0.03], [q[0] - 0.018, q[1], q[2] + r * 0.5]], cols[(i + v) % 3], true); }
}

// ---------- L'Âge de la Vapeur : la conque à vapeur ----------

/**
 * La grande conque, couchée le long de x, la pointe en -x (là où l'on souffle), l'ouverture vers +z : la spire à bosses qui
 * s'enroule un peu de travers, le gros dernier tour, le canal effilé, et la lèvre rose évasée comme un plateau. `s` : longueur
 */
function conch(f: Lean, x: number, y: number, z: number, s: number, ry: number, c: number, far = false) {
  const g = up(f, y).sub(x, z, ry, s), ROLL = 0.72, full: [number, number][] = [[-0.5, 0.014], [-0.44, 0.058], [-0.41, 0.045], [-0.34, 0.112], [-0.3, 0.092], [-0.21, 0.185], [-0.16, 0.16], [-0.05, 0.27], [0.08, 0.255], [0.22, 0.18], [0.36, 0.085], [0.5, 0.03]], prof = far ? [full[0], full[3], full[5], full[7], full[9], full[11]] : full, n = far ? 6 : 12, col: T[] = [[], [], []];
  const at = (u: number, q: number, a: number): V3 => [u + 0.14 * q * Math.sin(a + 0.6), q * Math.sin(a + ROLL), q * Math.cos(a + ROLL)], R = prof.map(([u, q], k) => Array.from({ length: n }, (_, i) => at(u, q * (k % 2 && !far ? 1 + 0.05 * (i % 2) : 1), (i / n) * PI * 2)));
  for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(col[(i * 2 + k * 3) % 7 === 0 ? 2 : k % 2], R[k][i], R[k + 1][i], R[k + 1][j], R[k][j]); }
  // les bosses des épaules, de plus en plus grosses
  if (!far) for (const [k, m, h] of [[3, 7, 0.035], [5, 8, 0.055], [7, 8, 0.085]]) for (let i = 0; i < m; i++) { const a = 0.75 + (i / m) * PI * 2, e = a > 5.2 || a < 0.9 ? 0.6 : 1, [u, q] = prof[k], t = at(u - h * 0.35, q + h * e, a), w = h * 0.55; const N = [at(u - w, q * 0.94, a), at(u, q * 0.96, a + w / q), at(u + w, q * 0.94, a), at(u, q * 0.96, a - w / q)]; for (let d = 0; d < 4; d++) { const A = N[d], B = N[(d + 1) % 4]; col[i % 2 ? 0 : 1].push(...B, ...A, ...t); } }
  // la lèvre : elle part sous l'ouverture, s'avance et se relève ; l'ouverture sombre au-dessus, son bord rose
  const st: [number, number, number][] = [[-0.12, 0.23, 0.03], [-0.03, 0.27, 0.16], [0.07, 0.255, 0.225], [0.17, 0.21, 0.225], [0.27, 0.145, 0.18], [0.37, 0.08, 0.1], [0.45, 0.045, 0.02]], pink: T = [], under: T = [], gash: T = [], rim: T = [];
  const row = (d: number): V3[] => st.map(([u, q, w]) => { const b = at(u, q * 0.99, -0.75); return d === 0 ? b : d === 1 ? [b[0], b[1] - w * 0.12, b[2] + w * 0.6] : [b[0] + w * 0.14, b[1] + w * 0.3, b[2] + w * 1.35]; }), L = [row(0), row(1), row(2)];
  for (let i = 0; i + 1 < st.length; i++) {
    for (const d of [0, 1]) { quad(pink, L[d][i], L[d + 1][i], L[d + 1][i + 1], L[d][i + 1]); quad(under, L[d][i + 1], L[d + 1][i + 1], L[d + 1][i], L[d][i]); }
    const [u, q] = st[i], [u1, q1] = st[i + 1], up0 = i ? 0.42 : -0.3, up1 = i < st.length - 2 ? 0.42 : -0.3;
    quad(rim, at(u, q * 1.03, -0.76), at(u1, q1 * 1.03, -0.76), at(u1, q1 * 1.03, up1 + 0.16), at(u, q * 1.03, up0 + 0.16)); if (i && i < st.length - 2) quad(gash, at(u, q * 1.06, -0.7), at(u1, q1 * 1.06, -0.7), at(u1, q1 * 1.06, 0.3), at(u, q * 1.06, 0.3));
  }
  soup(g, col[0], 0, 0, 0, c); soup(g, col[1], 0, 0, 0, dark(c, 0.88)); soup(g, col[2], 0, 0, 0, 0xb87248); soup(g, pink, 0, 0, 0, 0xee9c8a); soup(g, under, 0, 0, 0, dark(c, 0.8)); soup(g, rim, 0, 0, 0, 0xe48a78); soup(g, gash, 0, 0, 0, 0x5a2c26);
}
/** Deux demi-noix de coco sur les oreilles d'un figurant (repère rendu par `folk`, tête à la hauteur `y`) */
function muffs(g: Lean, y: number) { for (const s of [-1, 1]) g.add(new THREE.OctahedronGeometry(0.0135), s * 0.02, y, 0, 0x5a3a22); g.tube([-0.02, y + 0.008, 0], [0, y + 0.032, 0], 0.003, 0x5a3a22, false, 3); g.tube([0, y + 0.032, 0], [0.02, y + 0.008, 0], 0.003, 0x5a3a22, false, 3); }
/** Fenêtre de la façade du repère, ses volets peints ouverts */
function shutters(f: Lean, x: number, y: number, z: number, w: number, h: number, c: number) { f.plate(w, h, 0.006, x, y, z, P3.win, true); f.plate(w + 0.03, 0.014, 0.018, x, y - 0.014, z, P1.coralD); f.plate(w + 0.03, 0.014, 0.014, x, y + h, z, P1.coralD); f.shell('bd', 0.006, h, 0.008, x, y, z + 0.002, P3.lime); for (const s of [-1, 1]) { f.shell('bd', w * 0.52, h, 0.012, x + s * w * 0.79, y, z + 0.004, c); for (let i = 0; i < 3; i++) f.shell('bdrl', w * 0.4, 0.006, 0.004, x + s * w * 0.79, y + h * (0.2 + i * 0.28), z + 0.012, dark(c, 0.7)); } }
/** Sac de jute couché */
const sack = (f: Lean, x: number, y: number, z: number, ry: number, c: number, k: number) => f.shell('b', 0.092, 0.036, 0.052, x, y, z, dark(c, 0.86 + H(k, 12) * 0.2), false, 0, ry);

function steam(p: Parts, K: ModelKit, v: number, camp: boolean) {
  const f = new Lean(p), paint = [P3.paintGreen, P3.paintBlue, P3.paintRust][v], shellC = [0xf0e0c6, 0xecd2b0, 0xf2e8dc][v], E = 0.25, Y = 1.168, husk = 0x9a6a3a;
  soil(f, [[0, 0.4, 0.15], [0.35, 0.33, 0.17], [-0.34, 0.36, 0.15], [-0.36, -0.36, 0.12], [0.36, -0.34, 0.12]], 0xd8caa8, 141);
  // le fût de chaux de corail sur son socle de basalte, le chaînage, les cordons, la frise
  paepae(f, 0, 0, 0.58, 0.58, 0.07, 143, { top: P1.coral, step: 0.2 });
  f.shell('tb', E * 2, Y - 0.1, E * 2, 0, 0.07, 0, P3.lime); f.shell('tb', E * 2 + 0.004, 0.1, E * 2 + 0.004, 0, 0.07, 0, paint);
  for (const y of [0.17, 0.8]) f.shell('b', E * 2 + 0.03, 0.016, E * 2 + 0.03, 0, y, 0, P1.coralD);
  for (let i = 0; i < 9; i++) for (const x of [-1, 1]) for (const z of [-1, 1]) { const a = (i + (x > 0 ? 1 : 0) + (z > 0 ? 1 : 0)) % 2 ? 0.085 : 0.05, b = 0.135 - a, y = 0.19 + i * 0.103; if (Math.abs(y - 0.76) < 0.06) continue; f.shell('tb', a, 0.09, b, x * (E - a / 2 + 0.005), y, z * (E - b / 2 + 0.005), i % 3 ? P1.coral : P1.coralD); }
  for (let k = 0; k < 4; k++) { const g = side(f, k); tapaBand(g, 0, Y - 0.135, E + 0.004, 0.5, 0.05, { kind: k % 2 ? 'dents' : 'losanges' }); shutters(g, 0, 0.86, E + 0.001, 0.07, 0.11, paint); if (k !== 0) shutters(g, 0, 0.5, E + 0.001, 0.05, 0.1, paint); }
  // la porte sous son linteau sculpté, ses deux gardiens de bois, l'écu de tapa
  f.plate(0.12, 0.22, 0.008, 0, 0.07, E + 0.002, P1.carvedD); for (let i = 0; i < 3; i++) f.shell('bdrl', 0.004, 0.2, 0.004, -0.036 + i * 0.036, 0.075, E + 0.008, dark(P1.carvedD, 0.6)); f.shell('d', 0.19, 0.036, 0.03, 0, 0.29, E + 0.014, P2.lashRed); for (const s of [-1, 1]) { carvedPost(f, s * 0.085, 0.07, E + 0.02, 0.22, 0.013, { face: true }); f.box(0.022, 0.03, 0.022, s * 0.155, 0.27, E + 0.03, 0xffd08a, true); f.shell('b', 0.026, 0.006, 0.026, s * 0.155, 0.3, E + 0.03, IRON); }
  tapaBand(f, 0, 0.42, E + 0.004, 0.24, 0.07, { kind: 'losanges' }); tapaBand(f, 0, 0.5, E + 0.004, 0.24, 0.035); tapaBand(f, 0, 0.378, E + 0.004, 0.24, 0.035);
  // la plate-forme sur ses consoles, le garde-corps de fer, les quatre poteaux et le berceau de la conque
  for (let k = 0; k < 4; k++) {
    const g = side(f, k); for (const u of [-0.2, 0, 0.2]) { g.tube([u, Y - 0.17, E], [u, Y - 0.035, E + 0.075], 0.011, P0.postD, false, 4); g.shell('b', 0.03, 0.022, 0.1, u, Y - 0.05, E + 0.04, P1.carved); }
    g.tube([-0.325, Y + 0.12, 0.325], [0.325, Y + 0.12, 0.325], 0.0075, paint, false, 4); g.tube([-0.325, Y + 0.03, 0.325], [0.325, Y + 0.03, 0.325], 0.004, IRON, false, 3);
    for (let i = 0; i < 9; i++) g.shell('tb', 0.006, 0.12, 0.006, -0.3 + i * 0.075, Y, 0.325, IRON); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.tube([-0.225 + i * 0.15 - s * 0.034, Y + 0.035, 0.325], [-0.225 + i * 0.15 + s * 0.034, Y + 0.115, 0.325], 0.003, IRON, false, 3);
  }
  f.box(0.67, 0.028, 0.67, 0, Y - 0.028, 0, P0.post); for (let i = 0; i < 8; i++) f.shell('bfd', 0.006, 0.0022, 0.67, -0.29 + i * 0.083, Y, 0, P0.postD);
  for (const x of [-0.285, 0.285]) for (const z of [-0.285, 0.27]) carvedPost(f, x, Y, z, 0.3, 0.0145, { c: P3.lime, top: false });
  for (const z of [-0.285, 0.27]) f.shell('', 0.66, 0.03, 0.03, 0, Y + 0.3, z, P1.carved);
  for (const x of [-0.2, 0.2]) { f.shell('', 0.032, 0.03, 0.62, x, Y + 0.33, -0.008, P1.carvedD); for (const s of [-1, 1]) f.tube([x, Y + 0.35, -0.03 + s * 0.17], [x, Y + 0.45, -0.03 + s * 0.125], 0.014, P1.carved, false, 5); }
  const cy = Y + 0.54;
  conch(f, 0.01, cy, -0.03, 0.88, 0, shellC);
  for (const [u, q] of [[-0.255, 0.122], [0.235, 0.165]]) f.add(new THREE.TorusGeometry(q * 0.93, 0.009, 4, 12).rotateY(PI / 2), 0.01 + u, cy, -0.03, BRASS);
  // la chaudière au pied, son feu de bourres de coco, sa cheminée ; le tuyau grimpe à la tour et souffle dans la pointe
  const bx = 0.385, bz = 0.225; f.box(0.17, 0.03, 0.17, bx, 0, bz, P0.basalt); f.wall(0.066, 0.07, 0.24, 10, bx, 0.03, bz, dark(paint, 0.85)); f.cone(0.07, 0.05, 10, bx, 0.27, bz, dark(paint, 0.7)); for (const y of [0.06, 0.15, 0.255]) f.wall(0.072, 0.0725, 0.012, 10, bx, y, bz, BRASS);
  f.wall(0.02, 0.024, 0.32, 7, bx + 0.02, 0.29, bz - 0.01, IRON); f.wall(0.028, 0.022, 0.03, 7, bx + 0.02, 0.6, bz - 0.01, BRASS); smokeAt(K, f, bx + 0.02, 0.66, bz - 0.01, 2);
  { const d = f.sub(bx, bz, 0.35); d.plate(0.062, 0.056, 0.012, 0, 0.055, 0.066, IRON); d.plate(0.044, 0.036, 0.008, 0, 0.064, 0.074, 0xff8a3a, true); d.add(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 9).rotateX(PI / 2), 0, 0.2, 0.072, P3.lime); d.tube([0, 0.2, 0.079], [0.009, 0.209, 0.079], 0.0025, 0xc8302a, false, 3); }
  const pipe: V3[] = [[bx - 0.03, 0.27, bz], [bx - 0.03, 0.34, bz], [0.3, 0.38, 0.285], [0.3, Y - 0.06, 0.285], [0.35, Y - 0.02, 0.29], [0.35, Y + 0.36, 0.29], [0.35, Y + 0.36, -0.33], [-0.47, Y + 0.36, -0.33], [-0.47, cy, -0.2], [-0.47, cy, -0.03], [-0.42, cy, -0.03]];
  for (let i = 0; i + 1 < pipe.length; i++) f.tube(pipe[i], pipe[i + 1], 0.0135, BRASS, false, 6); for (const i of [3, 4, 5, 6, 7, 8, 9]) f.add(new THREE.OctahedronGeometry(0.02), ...pipe[i], dark(BRASS, 0.85)); for (const y of [0.55, 0.8, 1.0]) f.box(0.05, 0.014, 0.04, 0.29, y, 0.28, IRON);
  smokeAt(K, f, 0.08, cy + 0.06, 0.3, 1);
  // la vanne, l'homme de quart et ses demi-noix sur les oreilles ; le vieux sonneur, qui souffle encore dans la sienne
  f.add(new THREE.TorusGeometry(0.03, 0.005, 3, 9).rotateY(PI / 2), 0.33, Y + 0.17, 0.215, 0xc8302a); f.tube([0.35, Y + 0.17, 0.29], [0.33, Y + 0.17, 0.215], 0.006, BRASS, false, 4);
  muffs(folk(K, f, 0.225, 0.2, PI / 2, P1.nightBlue, { y: Y, L: [-0.02, Y + 0.12, 0.05], R: [0.024, Y + 0.17, 0.085], work: { s: 1, amp: 0.3, freq: 1.2 }, legs: 0xe8e0d0 }), Y + 0.157);
  { const g = folk(K, f, -0.2, 0.13, -0.35, cloth(3, 0), { y: Y, hair: 0xd8d4cc, L: [-0.012, Y + 0.158, 0.055], R: [0.014, Y + 0.158, 0.05], beard: [0xe8e4dc, 0.026] }); conch(g, 0, Y + 0.168, 0.082, 0.12, -PI / 2, 0xf0c8a0, true); }
  // le chauffeur et son tas de bourres, le garde qui se bouche les oreilles, l'enfant qui court prévenir
  for (let i = 0; i < 16; i++) f.add(new THREE.OctahedronGeometry(0.02).scale(1.1, 0.7, 0.9), 0.44 + (i % 3) * 0.018 - 0.01, 0.01 + Math.floor(i / 6) * 0.018, 0.375 + (i % 5) * 0.024, i % 2 ? husk : dark(husk, 0.8), false, i, 0, i);
  muffs(folk(K, f, 0.32, 0.425, 0.4 + PI * 0.75, cloth(3, 1), { step: 0.03, L: [-0.02, 0.1, 0.06], R: [0.03, 0.11, 0.05], work: { s: 1, amp: 0.4, freq: 1.1, tool: (h, q) => { h.tube(q, [q[0] - 0.02, q[1] - 0.02, q[2] + 0.07], 0.004, P0.post, false, 3); h.box(0.03, 0.006, 0.036, q[0] - 0.022, q[1] - 0.026, q[2] + 0.08, P3.iron); } } }), 0.157);
  folk(K, f, 0.12, 0.45, 0.2, P1.nightBlue, { legs: 0xe8e0d0, hat: 'brim', L: [-0.026, 0.163, 0.004], R: [0.026, 0.163, 0.004], step: 0.02 }); child(K, f, 0.46, -0.24, 0.5, cloth(3, 4), { L: [-0.026, 0.163, 0.004], R: [0.026, 0.163, 0.004], step: 0.03 });
  // le seul que rien ne réveille : le garde de nuit sur son banc, le chapeau sur les yeux, trois poules sur le ventre
  { const g = f.sub(-0.335, 0.4, 0.12), y = 0.062; g.shell('b', 0.3, 0.012, 0.075, 0, 0.05, 0, paint); g.shell('b', 0.3, 0.05, 0.01, 0, 0.085, -0.04, paint); for (const s of [-1, 1]) { g.shell('tb', 0.014, 0.05, 0.07, s * 0.12, 0, 0, dark(paint, 0.7)); g.shell('b', 0.012, 0.075, 0.012, s * 0.12, 0.062, -0.036, dark(paint, 0.7)); }
    g.shell('b', 0.08, 0.036, 0.055, -0.03, y, 0, P1.nightBlue); g.shell('b', 0.034, 0.032, 0.034, -0.092, y + 0.004, 0, SKINS[1]); g.shell('b', 0.06, 0.03, 0.05, 0.04, y, 0, 0xe8e0d0); for (const s of [-1, 1]) g.shell('b', 0.06, 0.02, 0.02, 0.098, y, s * 0.014, SKINS[1]); g.cyl(0.033, 0.033, 0.005, 8, -0.092, y + 0.036, 0, 0xd8c08a); g.cup(0.016, 0.018, 0.018, 6, -0.092, y + 0.04, 0, 0xd8c08a); g.tube([-0.02, y + 0.03, 0.03], [-0.01, 0.012, 0.055], 0.0095, P1.nightBlue, false, 4);
    hen(up(g, y + 0.034), -0.035, 0, 0.6, 0xf0e6d4); hen(up(g, y + 0.026), 0.045, 0.002, 2.8, 0xa8603a); hen(g, 0.1, 0.09, 1.4, 0x4a3a30); }
  // la lisière : le bec de gaz, le cocotier, les fûts d'huile, le drapeau
  f.wall(0.007, 0.011, 0.27, 5, -0.17, 0, 0.47, IRON); f.box(0.034, 0.042, 0.034, -0.17, 0.27, 0.47, 0xffd08a, true); f.cone(0.03, 0.026, 4, -0.17, 0.312, 0.47, IRON);
  cocotier(f, 0.4, -0.38, 0.8, 15, { lean: 0.05, ry: 0.4, crown: 0.2 }); pennon(f, -0.325, Y, -0.325, 0.86, P3.lime, 0.18, -1); fern(f, 0.45, -0.45, 0.06, 3);
  if (!camp) {
    for (const [x, z, c] of [[-0.42, -0.36, P3.paintBlue], [-0.36, -0.41, P3.paintRust], [-0.44, -0.44, P3.paintGreen]]) { f.cyl(0.028, 0.028, 0.075, 8, x, 0, z, c); f.wall(0.0295, 0.0295, 0.007, 8, x, 0.034, z, dark(c, 0.6)); } fern(f, -0.45, -0.2, 0.07, 9); gourd(f, -0.33, 0, -0.33);
  } else {
    // au camp : le rempart de sacs de coprah, la tente de toile contre le fût et son lit, l'étendard
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - (r > 1 ? 1 : 0); k++) { sack(f, -0.455 + (r % 2) * 0.012, r * 0.034, -0.36 + k * 0.1 + (r % 2) * 0.03, PI / 2, P3.copra, r * 3 + k); sack(f, -0.3 + k * 0.1 + (r % 2) * 0.03, r * 0.034, -0.45, 0, P3.copra, r * 3 + k + 11); }
    const A: V3[] = [[-0.27, 0.36, -0.22], [-0.27, 0.36, 0.2], [-0.47, 0.19, 0.22], [-0.47, 0.19, -0.24]]; for (let i = 0; i < 5; i++) { const m = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; facet(f, [m(A[0], A[1], i / 5), m(A[3], A[2], i / 5), m(A[3], A[2], (i + 1) / 5), m(A[0], A[1], (i + 1) / 5)].reverse(), i % 2 ? P3.lime : 0xc8b890, true); }
    for (const z of [-0.23, 0.21]) f.wall(0.007, 0.008, 0.195, 4, -0.465, 0, z, P0.postD); f.shell('b', 0.09, 0.02, 0.22, -0.36, 0.035, -0.02, P0.tapa); for (const z of [-0.12, 0.08]) f.shell('b', 0.1, 0.035, 0.012, -0.36, 0, z, P0.postD); f.shell('b', 0.07, 0.016, 0.05, -0.36, 0.055, -0.1, paint);
    standard(f, -0.45, 0.31, 0.62, P1.carved);
  }
  if (!K.far) return;
  const q = new Lean(K.far());
  soil(q, [[0, 0.1, 0.38]], 0xd8caa8, 141); paepae(q, 0, 0, 0.58, 0.58, 0.07, 143, { far: true, top: P1.coral }); q.shell('tb', 0.5, Y - 0.07, 0.5, 0, 0.07, 0, P3.lime); q.shell('tb', 0.506, 0.1, 0.506, 0, 0.07, 0, paint); q.shell('tb', 0.506, 0.05, 0.506, 0, Y - 0.13, 0, 0x8a6048); q.box(0.67, 0.04, 0.67, 0, Y - 0.04, 0, P0.post);
  for (let k = 0; k < 4; k++) { const g = side(q, k); g.plate(0.07, 0.11, 0.006, 0, 0.86, E + 0.004, P3.win, true); g.plate(0.14, 0.11, 0.004, 0, 0.86, E + 0.002, paint); g.box(0.65, 0.012, 0.01, 0, Y + 0.11, 0.325, paint); } q.plate(0.12, 0.22, 0.008, 0, 0.07, E + 0.004, P1.carvedD);
  for (const x of [-0.285, 0.285]) for (const z of [-0.285, 0.27]) q.wall(0.015, 0.016, 0.33, 3, x, Y, z, P3.lime); conch(q, 0.01, cy, -0.03, 0.88, 0, shellC, true);
  q.wall(0.07, 0.072, 0.27, 6, bx, 0.02, bz, dark(paint, 0.85)); q.wall(0.024, 0.028, 0.34, 4, bx + 0.02, 0.28, bz, IRON); q.tube([0.3, 0.35, 0.285], [0.33, Y + 0.36, 0.29], 0.015, BRASS, false, 3); q.tube([0.35, Y + 0.36, 0.29], [0.35, Y + 0.36, -0.33], 0.015, BRASS, false, 3); q.tube([0.35, Y + 0.36, -0.33], [-0.47, Y + 0.36, -0.33], 0.015, BRASS, false, 3); q.tube([-0.47, Y + 0.36, -0.33], [-0.43, cy, -0.03], 0.015, BRASS, false, 3); q.box(0.05, 0.04, 0.02, bx + 0.02, 0.06, bz + 0.07, 0xff8a3a, true);
  for (const [x, y, z, c] of [[0.32, 0, 0.425, 0x8a5a3a], [0.12, 0, 0.45, P1.nightBlue], [0.225, Y, 0.2, P1.nightBlue], [-0.2, Y, 0.13, P3.lime]]) q.box(0.05, 0.17, 0.04, x, y, z, c); q.box(0.3, 0.09, 0.08, -0.335, 0, 0.4, paint); cocotier(q, 0.365, -0.36, 0.8, 15, { lean: 0.03, ry: 0.4, crown: 0.13, far: true });
  q.wall(0.007, 0.009, 0.86, 3, -0.325, Y, -0.325, P3.lime); q.box(0.18, 0.1, 0.006, -0.42, Y + 0.735, -0.325, TEAM_FLAG);
  if (camp) { facet(q, [[-0.27, 0.36, -0.22], [-0.27, 0.36, 0.2], [-0.47, 0.19, 0.22], [-0.47, 0.19, -0.24]].reverse() as V3[], P3.lime, true); q.box(0.05, 0.1, 0.3, -0.455, 0, -0.27, P3.copra); q.box(0.28, 0.1, 0.05, -0.2, 0, -0.45, P3.copra); q.box(0.115, 0.28, 0.006, -0.45, 0.3, 0.324, TEAM_BANNER); }
}

// ---------- Le Temps des Lagons : le grand lézard du mirador ----------

/** Le gecko vu de dessus, à plat dans le plan x, y : corps ondulé, quatre pattes aux doigts écartés, queue en crosse */
function gecko(t: T, s: number, at: (x: number, y: number) => V3) {
  const P = (x: number, y: number) => at(x * s, y * s), line = (pts: [number, number, number][]) => {
    // chaque point garde une seule largeur, prise sur la direction moyenne de ses deux voisins : aucun trou aux coudes
    const E = pts.map(([x, y, w], i) => { const [xa, ya] = pts[Math.max(0, i - 1)], [xb, yb] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(xb - xa, yb - ya), nx = -(yb - ya) / l, ny = (xb - xa) / l; return [P(x + nx * w, y + ny * w), P(x - nx * w, y - ny * w)]; });
    for (let i = 0; i + 1 < E.length; i++) both(t, E[i][0], E[i][1], E[i + 1][1], E[i + 1][0]);
  };
  // la tête, le corps et la queue d'un seul trait
  line([[0.3, 1.0, 0.03], [0.24, 0.9, 0.13], [0.16, 0.72, 0.15], [0.1, 0.6, 0.09], [0.02, 0.4, 0.15], [-0.04, 0.12, 0.16], [0.0, -0.12, 0.1], [0.12, -0.36, 0.07], [0.14, -0.58, 0.055], [0.02, -0.76, 0.04], [-0.18, -0.8, 0.028], [-0.28, -0.68, 0.01]]);
  for (const [x, y, kx, ky, fx, fy] of [[0.16, 0.5, 0.38, 0.4, 0.5, 0.62], [-0.04, 0.5, -0.24, 0.66, -0.36, 0.5], [0.08, 0.02, 0.32, 0.06, 0.4, -0.16], [-0.1, 0.02, -0.3, -0.1, -0.42, 0.1]]) { line([[x, y, 0.05], [kx, ky, 0.035], [fx, fy, 0.026]]); for (let k = 0; k < 4; k++) { const a = Math.atan2(fy - ky, fx - kx) - 0.95 + k * 0.63; line([[fx, fy, 0.018], [fx + Math.cos(a) * 0.1, fy + Math.sin(a) * 0.1, 0.024]]); } }
}

function lagoons(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), roof = [P4.concrete, P3.paintGreen, 0xb8a888][v], army = [0x6f7f52, 0x8a7a54, 0x5f7466][v], tx = -0.19, tz = -0.2, Y = 0.788, uni = P1.nightBlue, SACK = 0xbcab7c;
  soil(f, [[0.05, 0.36, 0.2], [-0.33, 0.3, 0.14], [0.36, -0.1, 0.14], [0.2, -0.36, 0.13], [-0.4, -0.4, 0.09]], 0xd0c4a4, 161);
  // le pied de béton, l'échelle à crinoline, les bandes de tapa peintes
  const g = f.sub(tx, tz); g.wall(0.17, 0.19, 0.06, 8, 0, 0, 0, P0.basalt); g.add(new THREE.CircleGeometry(0.17, 8).rotateX(-PI / 2), 0, 0.06, 0, P0.basaltL); g.wall(0.095, 0.125, Y - 0.08, 8, 0, 0.06, 0, P4.concrete);
  for (const y of [0.2, 0.62]) g.wall(0.115 - (y - 0.2) * 0.03, 0.12 - (y - 0.2) * 0.03, 0.02, 8, 0, y, 0, P4.concreteD); for (let k = 0; k < 8; k++) { const s = g.sub(0, 0, (k * PI) / 4 + PI / 8); s.plate(0.02, 0.06, 0.004, 0, 0.5, 0.1005, k % 2 ? P0.tapaBrown : P0.tapaBlack); }
  { const s = g.sub(0, 0, 0.35); s.plate(0.07, 0.15, 0.01, 0, 0.06, 0.113, army); s.plate(0.04, 0.04, 0.006, 0, 0.24, 0.114, 0xffd08a, true); }
  { const s = g.sub(0, 0, -PI / 2); for (const u of [-0.026, 0.026]) s.tube([u, 0, 0.15], [u, Y + 0.1, 0.15], 0.0045, P4.steel, false, 3); for (let i = 0; i < 12; i++) s.shell('bd', 0.052, 0.005, 0.005, 0, 0.05 + i * 0.066, 0.15, P4.steel); for (const y of [0.34, 0.5, 0.66]) s.add(new THREE.TorusGeometry(0.045, 0.003, 3, 6, PI).rotateX(PI / 2), 0, y, 0.152, P4.steel); }
  // le nid blindé : huit plaques rivetées et leurs meurtrières, les montants, le toit en coque, l'antenne et ses fanions
  g.wall(0.215, 0.1, 0.075, 8, 0, Y - 0.09, 0, dark(army, 0.72)); g.cyl(0.22, 0.22, 0.016, 8, 0, Y - 0.016, 0, P4.concreteD);
  for (let k = 0; k < 8; k++) { const s = g.sub(0, 0, (k * PI) / 4); if (k === 6) continue; s.box(0.172, 0.105, 0.014, 0, Y, 0.202, k % 2 ? army : dark(army, 0.9)); s.shell('bd', 0.09, 0.016, 0.004, 0, Y + 0.056, 0.2105, 0x20221e); for (const u of [-0.068, 0.068]) for (const y of [0.014, 0.086]) s.add(new THREE.CircleGeometry(0.005, 4), u, Y + y, 0.21, P4.steel); }
  for (let k = 0; k < 4; k++) { const a = (k * PI) / 2 + PI / 4; g.wall(0.0075, 0.0075, 0.27, 4, Math.sin(a) * 0.2, Y, Math.cos(a) * 0.2, P4.steel); } hullRoof(g, 0, Y + 0.27, 0, 0, 0.25, 0.1, { c: roof, edge: dark(roof, 0.8) }); g.tube([-0.05, Y + 0.34, -0.03], [-0.05, Y + 0.72, -0.03], 0.0035, P4.steel, false, 3); g.box(0.16, 0.095, 0.004, -0.136, Y + 0.62, -0.03, TEAM_FLAG); g.cyl(0.012, 0.012, 0.014, 5, 0.03, Y + 0.365, 0, 0xd8302a, true);
  // le grand projecteur, et sur sa vitre le petit gecko qui n'a rien demandé ; deux papillons de nuit
  const L = f.sub(tx + 0.13, tz + 0.16, 0.62), ly = Y + 0.17, la = 0.42; L.wall(0.009, 0.012, 0.16, 5, 0, Y, -0.02, P4.steel); L.add(new THREE.CylinderGeometry(0.075, 0.05, 0.11, 10, 1, false).rotateX(PI / 2 + la), 0, ly, 0.03, 0x3a3e38); L.add(new THREE.TorusGeometry(0.076, 0.008, 4, 10).rotateX(la), 0, ly - 0.023, 0.08, P4.steel);
  { const face = (x: number, y: number, d: number): V3 => [x, ly - 0.0245 + y * Math.cos(la) - d * Math.sin(la), 0.0835 + y * Math.sin(la) + d * Math.cos(la)], t: T = []; L.add(new THREE.CircleGeometry(0.07, 12).rotateX(la), 0, ly - 0.0245, 0.0835, 0xfff0c0, true); gecko(t, 0.05, (x, y) => face(x, y - 0.004, 0.006)); soup(L, t, 0, 0, 0, 0x3a4a2a); }
  for (const [x, y, z] of [[0.05, 0.1, 0.15], [-0.07, 0.06, 0.13], [0.08, -0.03, 0.16]]) facet(L, [[x - 0.014, ly + y + 0.006, z], [x, ly + y, z], [x + 0.014, ly + y + 0.006, z], [x, ly + y - 0.008, z + 0.004]], 0xf4e8c8, true);
  // les veilleurs : l'un secoue le projecteur, l'autre a déjà compris et rit
  folk(K, f, tx - 0.03, tz + 0.03, 0.9, uni, { y: Y, hat: 'helmet', hatColor: army, L: [-0.02, Y + 0.13, 0.06], R: [0.03, Y + 0.14, 0.07], work: { s: 1, amp: 0.25, freq: 2.4 } }); folk(K, f, tx + 0.02, tz - 0.12, 0.4, uni, { y: Y, hat: 'helmet', hatColor: army, L: [-0.03, Y + 0.08, 0.025], R: [0.05, Y + 0.2, 0.05] });
  // la grande voile qui sèche entre deux mâts : le rond de lumière, et le monstre
  const S = f.sub(0.17, 0.11, 0.28), W = 0.3, y0 = 0.1, y1 = 0.68, sail: T = [], hem: T = [], n = 6;
  for (const s of [-1, 1]) { S.wall(0.011, 0.014, 0.77, 5, s * (W + 0.02), 0, -0.012, P4.glulam); S.cone(0.014, 0.03, 5, s * (W + 0.02), 0.77, -0.012, P4.glulamD); S.tube([s * (W + 0.02), 0.6, -0.012], [s * (W - 0.02), 0, -0.2], 0.0035, P0.sennit, false, 3); } S.tube([-W - 0.05, y1 + 0.02, -0.004], [W + 0.05, y1 + 0.02, -0.004], 0.0095, P4.glulamD, false, 5);
  const sag = (u: number, y: number): V3 => [u, y, 0.012 * Math.sin((u / W) * 4) * (1 - (y - y0) / (y1 - y0))]; for (let i = 0; i < n; i++) { const a = -W + (i * W * 2) / n, b = a + (W * 2) / n; both(i % 2 ? hem : sail, sag(a, y0 + 0.02 * Math.sin((i / n) * PI)), sag(b, y0 + 0.02 * Math.sin(((i + 1) / n) * PI)), sag(b, y1), sag(a, y1)); S.tube([a + 0.02, y1 - 0.004, 0], [a + 0.035, y1 + 0.03, 0], 0.003, P0.sennit, false, 3); } soup(S, sail, 0, 0, 0, P0.tapa); soup(S, hem, 0, 0, 0, dark(P0.tapa, 0.94));
  { const t: T = [], c: V3[] = Array.from({ length: 16 }, (_, i): V3 => { const a = (i / 16) * PI * 2; return [Math.cos(a) * 0.262, 0.4 + Math.sin(a) * 0.262, 0.014]; }); for (let i = 0; i < 16; i++) t.push(0, 0.4, 0.014, ...c[i], ...c[(i + 1) % 16]); soup(S, t, 0, 0, 0, 0xffe9b0, true); const k: T = []; gecko(k, 0.225, (x, y) => [x - 0.01, 0.385 + y, 0.0185]); soup(S, k, 0, 0, 0, 0x1c1a18); }
  // la garde : le rempart de sacs, ceux qui tremblent derrière, le balai levé, l'officier dans le tonneau
  for (let r = 0; r < 2; r++) for (let k = 0; k < 6 - r; k++) { const a = -0.62 + (k + r * 0.5) * 0.25; sack(f, 0.12 + Math.sin(a) * 0.3, r * 0.034, 0.02 + Math.cos(a) * 0.3, a, SACK, r * 7 + k); }
  const back = PI + 0.25; folk(K, f, 0.02, 0.4, back - 0.1, uni, { hat: 'helmet', hatColor: army, legs: 0x5a5648, step: 0.03, L: [-0.05, 0.19, 0.03], R: [0.05, 0.2, 0.03] }); folk(K, f, 0.21, 0.415, back + 0.2, uni, { hat: 'helmet', hatColor: army, legs: 0x5a5648, step: 0.05, L: [-0.012, 0.15, 0.05], R: [0.02, 0.16, 0.045], work: { s: 1, amp: 0.35, freq: 1.8, tool: (h, q) => { h.tube([q[0], q[1] - 0.07, q[2] - 0.03], [q[0], q[1] + 0.13, q[2] + 0.03], 0.0045, P0.post, false, 3); h.wall(0.012, 0.026, 0.05, 5, q[0], q[1] + 0.12, q[2] + 0.03, P0.thatchL); } } });
  { const s = folk(K, f, 0.115, 0.44, back, uni, { sit: true, y: 0.02, legs: 0x5a5648, L: [-0.025, 0.13, 0.02], R: [0.025, 0.13, 0.02] }); s.add(new THREE.SphereGeometry(0.03, 7, 3, 0, PI * 2, 0, PI / 2), 0, 0.106, 0, army); }
  { const x = 0.4, z = 0.35; f.wall(0.05, 0.044, 0.1, 8, x, 0, z, P3.paintRust); for (const y of [0.025, 0.075]) f.wall(0.0515, 0.05, 0.008, 8, x, y, z, dark(P3.paintRust, 0.6)); f.add(new THREE.CircleGeometry(0.046, 8).rotateX(-PI / 2), x, 0.09, z, 0x2a201a); f.shell('b', 0.034, 0.034, 0.034, x, 0.092, z, SKINS[0]); f.shell('b', 0.04, 0.016, 0.04, x, 0.124, z, P3.lime); f.shell('b', 0.036, 0.004, 0.02, x - 0.01, 0.124, z - 0.028, 0x20201e); for (const s of [-1, 1]) f.box(0.014, 0.012, 0.014, x + s * 0.03, 0.098, z - 0.036, SKINS[0]); }
  child(K, f, 0.41, 0.0, -1.6, cloth(4, 2), { L: [-0.03, 0.07, 0.03], R: [0.04, 0.22, 0.05] });
  // la popote renversée dans la panique : le réchaud, la marmite couchée, la soupe, les gamelles, un casque qui a roulé
  { const x = -0.08, z = 0.36; for (let i = 0; i < 3; i++) f.tube([x + Math.sin(i * 2.1) * 0.035, 0, z + Math.cos(i * 2.1) * 0.035], [x, 0.05, z], 0.004, P4.steel, false, 3); f.cyl(0.016, 0.02, 0.012, 6, x, 0.012, z, 0xff8a3a, true); f.tube([x - 0.05, 0.026, z + 0.055], [x - 0.012, 0.03, z + 0.075], 0.026, 0x3a3e38, false, 8); f.add(new THREE.CircleGeometry(0.036, 8).scale(1.3, 0.8, 1).rotateX(-PI / 2), x + 0.03, 0.006, z + 0.09, 0xd8923a); for (const [u, w] of [[0.05, 0.03], [-0.045, -0.02]]) f.cup(0.017, 0.012, 0.01, 7, x + u, 0, z + w, P4.steel); }
  f.add(new THREE.SphereGeometry(0.03, 7, 3, 0, PI * 2, 0, PI / 2).rotateX(PI * 0.86), 0.31, 0.028, 0.45, army); for (let i = 0; i < 5; i++) { const a = -0.7 + i * 0.26 + (i > 2 ? 1.5 : 0), h = up(g, Y + 0.105); if (i > 2) sack(h, Math.sin(a + 0.5) * 0.2, 0, Math.cos(a + 0.5) * 0.2, a + 0.5, SACK, i); }
  // le filet de camouflage sur l'arrière, les caisses, les pneus, l'étendard, la palme
  camouflage(f, [tx - 0.2, Y, tz - 0.08], [tx + 0.12, Y, tz - 0.2], [0.02, 0, -0.485], [-0.47, 0, -0.42], v, [army, 0x7a9a4a, 0x8a7a4a]);
  for (const [x, y, z, s, r] of [[0.33, 0, -0.33, 0.1, 0.2], [0.44, 0, -0.35, 0.085, -0.15], [0.38, 0.1, -0.335, 0.075, 0.5]]) { f.shell('b', s, s, s, x, y, z, dark(army, 0.95 + (y ? 0.1 : 0)), false, 0, r); f.sub(x, z, r).plate(s * 0.6, s * 0.16, 0.003, 0, y + s * 0.45, s / 2 + 0.001, P0.tapa); }
  for (let i = 0; i < 3; i++) f.add(new THREE.TorusGeometry(0.035, 0.014, 4, 8).rotateX(PI / 2), 0.2, 0.014 + i * 0.026, -0.41, i % 2 ? 0x2c2a28 : 0x38352f);
  standard(f, -0.42, 0.36, 0.56, P4.glulam); fern(f, -0.45, 0.16, 0.07, 4); fern(f, -0.32, 0.45, 0.06, 6); basket(f, -0.3, 0, 0.2, 0.03, 0xd8a03a); { const x = -0.23, z = 0.38; f.shell('b', 0.09, 0.035, 0.05, x, 0, z, army); f.plate(0.05, 0.02, 0.004, x, 0.012, z + 0.026, 0xffd08a, true); f.tube([x + 0.035, 0.035, z], [x + 0.05, 0.16, z], 0.002, P4.steel, false, 3); }
  if (!K.far) return;
  const q = new Lean(K.far()), h = q.sub(tx, tz), Q = q.sub(0.17, 0.11, 0.28); soil(q, [[0.02, 0.1, 0.38]], 0xd0c4a4, 161); h.wall(0.095, 0.14, Y, 6, 0, 0, 0, P4.concrete); h.wall(0.22, 0.1, 0.08, 6, 0, Y - 0.08, 0, dark(army, 0.72)); h.cyl(0.215, 0.215, 0.11, 8, 0, Y, 0, army); hullRoof(h, 0, Y + 0.27, 0, 0, 0.26, 0.1, { c: roof, far: true }); h.wall(0.09, 0.09, 0.17, 4, 0, Y + 0.11, 0, 0x3a3e38); h.box(0.16, 0.095, 0.005, -0.136, Y + 0.62, -0.03, TEAM_FLAG); h.tube([-0.05, Y + 0.34, -0.03], [-0.05, Y + 0.72, -0.03], 0.004, P4.steel, false, 3);
  q.sub(tx + 0.13, tz + 0.16, 0.62).add(new THREE.CylinderGeometry(0.076, 0.05, 0.11, 7).rotateX(PI / 2 + la), 0, ly, 0.03, 0xfff0c0, true); Q.box(W * 2, y1 - y0, 0.008, 0, y0, 0, P0.tapa); for (const s of [-1, 1]) Q.wall(0.012, 0.014, 0.78, 3, s * (W + 0.02), 0, -0.012, P4.glulam); Q.add(new THREE.CircleGeometry(0.262, 10), 0, 0.4, 0.006, 0xffe9b0, true); { const k: T = []; gecko(k, 0.225, (x, y) => [x - 0.01, 0.385 + y, 0.01]); soup(Q, k, 0, 0, 0, 0x1c1a18); }
  for (const [x, z, c] of [[0.02, 0.4, uni], [0.21, 0.415, uni], [0.115, 0.44, army], [0.4, 0.35, P3.paintRust]]) q.box(0.055, 0.16, 0.045, x, 0, z, c); q.box(0.5, 0.06, 0.05, 0.13, 0, 0.32, SACK, false, 0, 0.1); q.box(0.17, 0.12, 0.1, 0.38, 0, -0.335, army); facet(q, [[tx - 0.2, Y, tz - 0.08], [tx + 0.12, Y, tz - 0.2], [0.02, 0, -0.485], [-0.47, 0, -0.42]], 0x7a8a52, true); q.box(0.115, 0.28, 0.006, -0.42, 0.24, 0.374, TEAM_BANNER);
}

// ---------- Les Cités-Récifs : le cerf-volant ----------

/** Fût de nacre tressé : deux brins croisés, un profil [rayon, hauteur], `n` pans, chaque anneau tourné d'un demi-pan */
function wicker(f: Lean, x: number, z: number, prof: [number, number][], n: number, c1: number, c2: number) {
  const A: T = [], B: T = [], at = (k: number, i: number): V3 => { const a = ((i + (k % 2) * 0.5) / n) * PI * 2; return [Math.sin(a) * prof[k][0], prof[k][1], Math.cos(a) * prof[k][0]]; };
  for (let k = 0; k + 1 < prof.length; k++) for (let i = 0; i < n; i++) { const m = i + (k % 2); A.push(...at(k, i), ...at(k, i + 1), ...at(k + 1, m)); B.push(...at(k, i), ...at(k + 1, m), ...at(k + 1, m - 1)); }
  soup(f, A, x, 0, z, c1); soup(f, B, x, 0, z, c2);
}
/** Le cerf-volant en oiseau, le bec vers +z, incliné de `tilt` ; `s` : demi-envergure. `neon` : ses bords de lumière et ses cellules */
function bird(f: Lean, x: number, y: number, z: number, s: number, tilt: number, o: { neon?: boolean; body: number; wing: number; a: number; b: number; far?: boolean }) {
  const c = Math.cos(tilt), n = Math.sin(tilt), P = (u: number, w: number, d = 0): V3 => { const e = d + Math.abs(u) * 0.24 - (Math.abs(u) > 0.55 ? (Math.abs(u) - 0.55) * 0.34 : 0); return [x + u * s, y + (e * c + w * n) * s, z + (w * c - e * n) * s]; };
  const W: T = [], A: T = [], B: T = [], D: T = [], E: T = [];
  for (const q of [-1, 1]) {
    both(W, P(q * 0.07, 0.2), P(q * 0.52, 0.32), P(q * 0.52, -0.06), P(q * 0.07, -0.2));
    if (!o.far) for (let i = 0; i < 4; i++) { const u = 0.13 + i * 0.105; both(i % 2 ? D : E, P(q * u, 0.17 + u * 0.12, 0.012), P(q * (u + 0.09), 0.17 + u * 0.12, 0.012), P(q * (u + 0.045), 0.02, 0.012)); }
    const tips: [number, number][] = [[1, 0.06], [0.94, -0.07], [0.84, -0.15], [0.71, -0.17], [0.52, -0.06]];
    for (let i = 0; i < 4; i++) both(i % 2 ? A : B, P(q * 0.52, 0.32), P(q * tips[i][0], tips[i][1]), P(q * tips[i + 1][0], tips[i + 1][1]));
    if (o.neon && !o.far) { const g = f; for (const [a, b] of [[P(q * 0.07, 0.2), P(q * 0.52, 0.32)], [P(q * 0.52, 0.32), P(q * 1, 0.06)]]) g.tube(a, b, 0.0055, P5.neon, 'neon', 4); for (let i = 1; i < 4; i++) g.tube(P(q * 0.52, 0.32), P(q * tips[i][0], tips[i][1], 0.004), 0.003, P5.shell, false, 3); }
    else if (!o.far) f.tube(P(q * 0.05, 0.2), P(q * 0.52, 0.32), 0.006 * (s / 0.2), P0.bamboo, false, 3);
  }
  for (let i = 0; i < 4; i++) { const a = -0.44 + i * 0.22, r = 0.42 + (i === 1 || i === 2 ? 0.07 : 0); both(i % 2 ? A : B, P(0, -0.24), P(Math.sin(a) * r, -0.24 - Math.cos(a) * r, -Math.abs(Math.sin(a) * r) * 0.24), P(Math.sin(a + 0.22) * r, -0.24 - Math.cos(a + 0.22) * r, -Math.abs(Math.sin(a + 0.22) * r) * 0.24)); }
  // le corps, le cou, la tête et son bec
  const V: T = [], ring = (w: number, r: number): V3[] => [P(r, w, -r * 0.24), P(0, w, r), P(-r, w, -r * 0.24), P(0, w, -r)], R = [ring(-0.3, 0.02), ring(-0.05, 0.085), ring(0.22, 0.07), ring(0.4, 0.045), ring(0.52, 0.055)]; for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(V, R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]); } const k: T = [], tip = P(0, 0.72, -0.02); for (let i = 0; i < 4; i++) k.push(...R[4][i], ...R[4][(i + 1) % 4], ...tip);
  soup(f, W, 0, 0, 0, o.wing); soup(f, A, 0, 0, 0, o.a); soup(f, B, 0, 0, 0, o.b); soup(f, D, 0, 0, 0, P0.tapaBrown); soup(f, E, 0, 0, 0, P0.tapaBlack); soup(f, V, 0, 0, 0, o.body); soup(f, k, 0, 0, 0, P1.ochre);
  if (!o.far) for (const q of [-1, 1]) f.add(new THREE.OctahedronGeometry(0.022 * s + 0.002), ...P(q * 0.045, 0.48, 0.02), 0x1a1816);
  return P;
}
/** Lampe des Cités-Récifs : une tige de nacre et sa perle de lumière */
function pearl(f: Lean, x: number, y: number, z: number, h: number, c = P5.neon2) { f.wall(0.005, 0.009, h, 5, x, y, z, P5.shellD); f.add(new THREE.IcosahedronGeometry(0.018, 0), x, y + h + 0.012, z, c, true); }

function reefs(p: Parts, K: ModelKit, v: number, camp: boolean) {
  const f = new Lean(p), Y = 1.188, B = 0.068, uni = P1.nightBlue, tapaC = [P0.tapa, 0xf0d8b8, 0xe0d4e4][v], solar = [P4.solar, 0x3a3560, 0x24466e][v], solar2 = [0x3e5276, 0x54508a, 0x3e6488][v];
  soil(f, [[0.1, 0.42, 0.12], [-0.36, 0.38, 0.13], [0.4, -0.3, 0.12], [-0.38, -0.36, 0.13]], P0.sand, 181);
  // l'embase : un anneau de basalte, sa dalle de nacre, le liseré ; la sentinelle s'y tient (coin avant droit, libre)
  f.wall(0.385, 0.4, B - 0.01, 14, 0, 0, 0, P0.basalt); f.cup(0.375, 0.39, 0.012, 14, 0, B - 0.012, 0, P5.shellD); f.add(new THREE.TorusGeometry(0.386, 0.005, 3, 18).rotateX(PI / 2), 0, B - 0.012, 0, P5.neon, 'neon'); f.shell('b', 0.17, 0.034, 0.07, 0, 0, 0.415, P5.shell);
  // le fût tressé qui se resserre, puis s'ouvre en nid au sommet ; les bandes de lumière, la porte
  wicker(f, 0, 0, [[0.2, B], [0.176, 0.26], [0.16, 0.45], [0.15, 0.64], [0.13, 0.82], [0.112, 0.96], [0.135, 1.04], [0.21, 1.12], [0.28, Y], [0.3, Y + 0.05], [0.305, Y + 0.095]], 12, P5.shell, P5.weave);
  for (const [y, r] of [[0.34, 0.176], [0.72, 0.147]]) f.wall(r, r + 0.002, 0.034, 12, 0, y, 0, P5.pearlGlass, true); for (const [y, r] of [[0.955, 0.119], [Y + 0.095, 0.306]]) f.add(new THREE.TorusGeometry(r, y > 1 ? 0.0075 : 0.005, 3, 14).rotateX(PI / 2), 0, y, 0, P5.neon, 'neon');
  f.add(new THREE.CircleGeometry(0.284, 14).rotateX(-PI / 2), 0, Y, 0, P5.shellD); { const t: T = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2, b = ((i + 1) / 14) * PI * 2; quad(t, [Math.sin(b) * 0.282, Y, Math.cos(b) * 0.282], [Math.sin(a) * 0.282, Y, Math.cos(a) * 0.282], [Math.sin(a) * 0.303, Y + 0.095, Math.cos(a) * 0.303], [Math.sin(b) * 0.303, Y + 0.095, Math.cos(b) * 0.303]); } soup(f, t, 0, 0, 0, dark(P5.weave, 0.86)); }
  f.plate(0.1, 0.19, 0.016, 0, B, 0.18, P5.shellD); f.plate(0.074, 0.165, 0.008, 0, B, 0.189, P5.neon2, true); tapaBand(f, 0, B + 0.2, 0.183, 0.13, 0.03, { kind: 'losanges' }); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2 + 0.52; f.tube([Math.sin(a) * 0.118, 1.0, Math.cos(a) * 0.118], [Math.sin(a) * 0.262, Y - 0.012, Math.cos(a) * 0.262], 0.009, P5.shellD, false, 4); }
  for (const [a, y] of [[0.55, 0.52], [-0.6, 0.86], [2.5, 0.5], [-2.5, 0.84], [2.2, 0.9], [-0.95, 0.5]]) { const g = f.sub(0, 0, a), z = 0.217 - y * 0.108; g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.014, 8).rotateX(PI / 2), 0, y, z, P5.shellD); g.add(new THREE.CircleGeometry(0.022, 8), 0, y, z + 0.008, P5.neon2, true); }
  // le jardin suspendu du nid : ses jardinières au bord, les lianes qui retombent
  for (const a of [2.0, 2.75, 3.5, 4.25, 5.0]) { const g = f.sub(0, 0, a); g.box(0.1, 0.026, 0.03, 0, Y + 0.058, 0.318, P5.shell); for (let i = 0; i < 4; i++) { const u = -0.036 + i * 0.024, l = 0.07 + H(i, a * 10) * 0.15; facet(g, [[u - 0.011, Y + 0.09, 0.33], [u, Y + 0.105, 0.336], [u + 0.011, Y + 0.09, 0.33], [u + 0.004, Y + 0.08 - l, 0.337 - l * 0.12]], i % 2 ? P5.algae : 0x7fae62, true); } g.add(new THREE.OctahedronGeometry(0.011), 0.02, Y + 0.1, 0.326, 0xe8a090); g.add(new THREE.OctahedronGeometry(0.009), -0.025, Y + 0.1, 0.33, 0xf0d8b0); }
  // le treuil du fil de lumière, son servant, et l'autre qui guette le guetteur
  starRing(f, 0, Y + 0.004, 0, 0.2, { t: 0.004 }); f.box(0.09, 0.03, 0.07, 0, Y, -0.03, uni); f.tube([-0.045, Y + 0.056, -0.03], [0.045, Y + 0.056, -0.03], 0.026, P5.shellD, false, 8); for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.036, 0.036, 0.007, 9).rotateZ(PI / 2), s * 0.045, Y + 0.056, -0.03, P5.shell); f.tube([-0.02, Y + 0.056, -0.03], [0.02, Y + 0.056, -0.03], 0.0285, P5.neon, 'neon', 7);
  folk(K, f, 0.135, 0.0, -PI / 2, uni, { y: Y, step: 0.02, L: [-0.02, Y + 0.11, 0.05], R: [0.02, Y + 0.09, 0.055], work: { s: 1, amp: 0.4, freq: 1.4 } }); folk(K, f, -0.14, 0.12, 0.5, P5.shell, { y: Y, legs: 0x4a4a60, L: [-0.042, Y + 0.07, 0.01], R: [0.02, Y + 0.175, 0.035] });
  // l'oiseau au bout de son fil : le guetteur assis dessous, ses jumelles, et un vrai noddi posé sur la tête
  const base: V3 = [0, Y + 0.08, -0.03], by = 1.78, q = swing(K, f, base, [0.35, 0, 1], 0.07, 0.32), P = bird(q, 0, by, -0.03, 0.47, -0.3, { neon: true, body: P5.shell, wing: tapaC, a: solar, b: solar2 });
  const seat: V3 = [0, by - 0.29, 0.03]; q.tube(base, seat, 0.0028, P5.neon2, 'neon', 3); for (const s of [-1, 1]) { q.tube([s * 0.045, seat[1], seat[2]], P(s * 0.16, 0.16), 0.0024, P5.shellD, false, 3); q.tube([s * 0.045, seat[1], seat[2]], P(s * 0.12, -0.12), 0.0024, P5.shellD, false, 3); }
  q.box(0.11, 0.01, 0.05, 0, seat[1] - 0.01, seat[2], P5.shell); { const g = folk(K, q, 0, seat[2] + 0.004, 0.12, uni, { sit: true, y: seat[1], L: [-0.014, seat[1] + 0.104, 0.045], R: [0.014, seat[1] + 0.104, 0.045] }); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.008, 0.01, 0.034, 5).rotateX(PI / 2), s * 0.009, seat[1] + 0.105, 0.042, 0x26242a); }
  { const h = P(0, 0.42, 0.07), n = up(q.sub(h[0], h[2], 0.5), h[1]); n.add(new THREE.OctahedronGeometry(0.018).scale(0.8, 0.85, 1.5), 0, 0.016, 0, 0x4a4248); n.add(new THREE.OctahedronGeometry(0.0115), 0, 0.034, 0.02, 0xd8d4d8); n.add(new THREE.ConeGeometry(0.004, 0.018, 3, 1, true).rotateX(PI / 2), 0, 0.033, 0.036, 0x1a1816); n.add(new THREE.ConeGeometry(0.009, 0.03, 3, 1, true).rotateX(-PI / 2), 0, 0.016, -0.034, 0x3a3238); }
  for (const s of [-1, 1]) { let a = P(s * 0.1, -0.66, -0.02); for (let i = 0; i < 4; i++) { const b: V3 = [a[0] + s * 0.012 + Math.sin(i * 2 + s) * 0.02, a[1] - 0.055, a[2] - 0.03 + i * 0.012]; q.tube(a, b, 0.004, i % 2 ? P5.neon2 : P5.neon, 'neon', 3); a = b; } }
  // l'enfant et son petit cerf-volant de tapa, exactement le même, et le garde qui compare
  { const g = child(K, f, -0.36, 0.42, -0.35, cloth(5, 2), { L: [-0.01, 0.17, 0.05], R: [0.014, 0.2, 0.045] }), h = g.w(0.002, 0.19, 0.05), k: V3 = [-0.385, 0.66, 0.39]; new Lean(p, 0, 0, 0, 1, 0).tube(h, f.w(...k), 0.0016, 0xf4ead2, false, 3); bird(f, k[0], k[1] + 0.02, k[2], 0.105, -0.35, { body: P0.tapa, wing: P0.tapa, a: P1.ochre, b: P0.tapaBrown }); for (let i = 0; i < 4; i++) f.box(0.018, 0.012, 0.004, k[0] + 0.006 * (i % 2), k[1] - 0.045 - i * 0.024, k[2] - 0.075, i % 2 ? P1.ochre : P0.tapa, false, 0.4 * (i % 2 ? 1 : -1)); }
  folk(K, f, -0.235, 0.45, -1.1, uni, { L: [-0.04, 0.1, 0.02], R: [0.016, 0.17, 0.035] });
  // la lisière : les perles de lumière, le jardin d'algues et de coraux, le petit drone de guet au repos, le drapeau
  for (const [x, z, h] of [[0.43, 0.36, 0.26], [-0.44, -0.14, 0.24], [0.14, 0.47, 0.16]]) pearl(f, x, 0, z, h);
  for (let i = 0; i < 9; i++) { const a = -0.35 + i * 0.09, x = 0.4 + (i % 3) * 0.035 - 0.02, z = a - 0.1, h = 0.05 + H(i, 77) * 0.07; if (Math.abs(z) < 0.12) continue; f.add(new THREE.ConeGeometry(0.013, h, 4, 1, true), x, h / 2, z, [0xe8a090, P5.algae, 0xb8a0d8][i % 3], false, (H(i, 78) - 0.5) * 0.5); f.add(new THREE.OctahedronGeometry(0.012), x + 0.02, 0.01, z + 0.02, [0xf0c8b0, 0xb8a0d8, 0x8fae6a][i % 3]); }
  for (let i = 0; i < 5; i++) fern(f, 0.33 + (i % 3) * 0.06, -0.42 + Math.floor(i / 3) * 0.06, 0.055, i + 40, i % 2 ? P5.algae : 0x7fae62);
  { const g = up(f.sub(-0.26, -0.2, 0.6), B); g.cup(0.04, 0.046, 0.016, 8, 0, 0, 0, P5.shell); g.add(new THREE.OctahedronGeometry(0.03).scale(1, 0.5, 1), 0, 0.034, 0, uni); g.plate(0.026, 0.008, 0.012, 0, 0.032, 0.022, P5.neon, 'neon'); for (const s of [-1, 1]) for (const t of [-1, 1]) { g.tube([0, 0.034, 0], [s * 0.042, 0.042, t * 0.042], 0.003, P5.shellD, false, 3); g.cyl(0.022, 0.022, 0.003, 7, s * 0.042, 0.043, t * 0.042, P5.shellD); } }
  pennon(f, 0.21, Y, -0.21, 0.5, P5.shellD, 0.18, 1);
  if (!camp) { cocotier(f, -0.4, -0.38, 0.62, 21, { lean: 0.05, ry: 2.4, crown: 0.19 }); fern(f, -0.31, -0.42, 0.06, 45, P5.algae); }
  else {
    // au camp : les écrans de nacre à crête de lumière, le filet de lumière contre le fût, l'étendard
    for (const [x, z, a] of [[0.36, 0.455, 0.25], [-0.42, -0.385, PI * 0.75], [-0.3, -0.45, PI * 0.95]]) { const g = f.sub(x, z, a); for (let k = 0; k < 4; k++) { const u = -0.075 + k * 0.05, d = -0.012 * Math.pow(k - 1.5, 2); g.box(0.045, 0.16 + (k === 1 || k === 2 ? 0.025 : 0), 0.014, u, 0, d, k % 2 ? P5.weave : P5.shell, false, 0, (1.5 - k) * -0.16); } g.box(0.17, 0.006, 0.02, 0, 0.142, -0.006, P5.neon, 'neon'); }
    net(f, [-0.235, 1.13, -0.13], [-0.235, 1.13, 0.13], [-0.475, 0, 0.2], [-0.475, 0, -0.2], 4, 6, P5.neon, { sag: 0.05, r: 0.0036, glow: 'neon' }); for (const z of [-0.2, 0.2]) f.add(new THREE.OctahedronGeometry(0.02), -0.475, 0.012, z, P5.shell);
    standard(f, 0.45, 0.18, 0.62, P5.shellD);
  }
  if (!K.far) return;
  const e = new Lean(K.far()); soil(e, [[0, 0.1, 0.4]], P0.sand, 181); e.cup(0.38, 0.4, B, 9, 0, 0, 0, P5.shellD); wicker(e, 0, 0, [[0.2, B], [0.15, 0.64], [0.112, 0.96], [0.29, Y], [0.305, Y + 0.095]], 7, P5.shell, P5.weave); e.add(new THREE.CircleGeometry(0.28, 7).rotateX(-PI / 2), 0, Y + 0.02, 0, P5.shellD);
  for (const [y, r] of [[0.34, 0.182], [0.72, 0.146]]) e.wall(r, r + 0.004, 0.036, 6, 0, y, 0, P5.pearlGlass, true); e.add(new THREE.TorusGeometry(0.306, 0.009, 3, 8).rotateX(PI / 2), 0, Y + 0.095, 0, P5.neon, 'neon'); e.plate(0.08, 0.17, 0.02, 0, B, 0.186, P5.neon2, true);
  for (const [x, y, z, c] of [[0.135, Y, 0, uni], [-0.14, Y, 0.12, P5.shell], [-0.36, 0, 0.42, 0xb0683a], [-0.235, 0, 0.45, uni]]) e.box(0.05, 0.17, 0.04, x, y, z, c); bird(e, -0.385, 0.68, 0.39, 0.105, -0.35, { body: P0.tapa, wing: P0.tapa, a: P1.ochre, b: P0.tapaBrown, far: true }); for (const [x, z] of [[0.43, 0.36], [-0.44, -0.14]]) e.box(0.02, 0.26, 0.02, x, 0, z, P5.neon2, true);
  e.wall(0.007, 0.009, 0.5, 3, 0.21, Y, -0.21, P5.shellD); e.box(0.18, 0.1, 0.006, 0.305, Y + 0.375, -0.21, TEAM_FLAG);
  if (!camp) cocotier(e, -0.37, -0.36, 0.62, 21, { lean: 0.03, ry: 2.4, crown: 0.13, far: true }); else { for (const [x, z, a] of [[0.36, 0.455, 0.25], [-0.42, -0.385, PI * 0.75], [-0.3, -0.45, PI * 0.95]]) { const g = e.sub(x, z, a); g.box(0.2, 0.15, 0.02, 0, 0, -0.01, P5.shell); g.box(0.18, 0.01, 0.024, 0, 0.14, -0.006, P5.neon, 'neon'); } e.box(0.115, 0.28, 0.006, 0.45, 0.3, 0.194, TEAM_BANNER); }
}

export const MODELS: MahinaMaquettes = {
  watchtower: { size: 1, ages: { 1: adopted, 2: (p, K, v) => voyages(p, K, v, false), 3: (p, K, v) => steam(p, K, v, false), 5: (p, K, v) => reefs(p, K, v, false) } },
  frontTower: { size: 1, ages: { 2: (p, K, v) => voyages(p, K, v, true), 3: (p, K, v) => steam(p, K, v, true), 4: (p, K, v) => lagoons(p, K, v), 5: (p, K, v) => reefs(p, K, v, true) } },
};
