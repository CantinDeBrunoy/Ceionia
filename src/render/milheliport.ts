import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, H, dk, flowers, blob } from './maquette';
import { folk, type FolkO } from './barber';
import { wheel, lampPost } from './police';
import { still } from './health';
import { up } from './fire';
import { discWater } from './buildingWater';
import { TOWN, TOWN5, OLIVE, OLIVED, KHAKI, CREAM, WHITE, LIT, GOLD, STEEL, DARK, SUIT, SUITD, soldier, trooper, mast, facet, loft, archway, shutters } from './garrison';
import { TEAM_FLAG, TEAM_EMBLEM, TEAM_A } from './teamPaint';

/**
 * L'héliport militaire (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 8b, 24 déc. 2026), âges 4 et 5, de -1 à
 * 1, façade vers +z.
 * - Époque moderne, la banane volante : c'est le surnom de ces gros hélicoptères à deux rotors, et le peintre l'a pris au mot.
 *   Son singe tient le manche, les paras font la queue pour embarquer (un parapluie à la place du parachute, un canard autour
 *   de la taille), et les pilotes font un concours d'avions en papier sur le toit du hangar.
 * - Âge futuriste, l'étang : l'hélicoptère est une grande libellule de métal posée sur un nénuphar géant. On embarque à
 *   califourchon sur sa queue, en sautant de feuille en feuille, et une grenouille fait le placeur.
 */

// ---------- Époque moderne : la banane volante ----------

const BAN = 0xf2c62e, TIP = 0x6a4a24, BX = 0.06, BZ = 0.12, BR = PI / 2 + 0.16;
/** Hauteur du milieu de la banane à la distance z de son centre */
const bend = (z: number) => 0.15 + 0.86 * z * z;
/** Avion en papier plié, le nez vers +z local */
function paper(f: Lean, x: number, y: number, z: number, ry: number, k = 1, c = WHITE) {
  const g = f.sub(x, z, ry), n: V3 = [0, y, 0.07 * k], t: V3 = [0, y, -0.05 * k], b: V3 = [0, y - 0.026 * k, -0.045 * k];
  for (const s of [-1, 1]) { const w: V3 = [s * 0.05 * k, y + 0.012 * k, -0.055 * k]; facet(g, s > 0 ? [n, t, w].reverse() as V3[] : [n, t, w], c); facet(g, s > 0 ? [n, t, w] : [n, w, t], dk(c, 0.86)); facet(g, s > 0 ? [n, b, t] : [n, t, b], dk(c, 0.78)); }
}
/** Le singe pilote, assis, casque de cuir et foulard */
function monkey(f: Lean, x: number, y: number, z: number, ry: number) {
  const g = f.sub(x, z, ry), c = 0x7a4e2c, q = 0xe8c49a; g.box(0.05, 0.055, 0.04, 0, y, 0, c); g.box(0.032, 0.036, 0.004, 0, y + 0.008, 0.021, q); g.box(0.046, 0.042, 0.042, 0, y + 0.055, 0.002, c); g.box(0.034, 0.024, 0.008, 0, y + 0.057, 0.024, q); for (const s of [-1, 1]) { g.box(0.014, 0.018, 0.008, s * 0.029, y + 0.068, 0, q); g.box(0.007, 0.007, 0.003, s * 0.009, y + 0.079, 0.026, DARK); g.tube([s * 0.026, y + 0.044, 0], [s * 0.03, y + 0.02, 0.045], 0.0085, c, false, 4); } g.box(0.05, 0.014, 0.046, 0, y + 0.09, 0, TIP); g.box(0.054, 0.014, 0.044, 0, y + 0.046, 0.002, TEAM_A);
}
/** Le parachute : le sac du dos et ses sangles ; `k` : sa taille */
function pack(g: Lean, y: number, k = 1, c = KHAKI) { g.box(0.056 * k, 0.07 * k, 0.034 * k, 0, y + 0.07 - (k > 1.4 ? 0.02 : 0), -0.016 - 0.018 * k, c); g.box(0.058 * k, 0.012, 0.036 * k, 0, y + 0.096, -0.016 - 0.018 * k, dk(c, 0.7)); for (const s of [-1, 1]) g.box(0.008, 0.064, 0.036, s * 0.02, y + 0.072, 0, dk(c, 0.7)); }
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = TOWN[v], S = still(K);
  f.box(1.88, 0.006, 1.42, 0, -0.009, 0.26, T.ground);
  // l'aire : le bitume ovale, son liseré jaune, les feux ; la file au sol, un pas peint par para
  { const g = f.sub(BX, BZ + 0.02, 0.16); g.add(new THREE.CylinderGeometry(0.5, 0.51, 0.012, 20).scale(1.62, 1, 0.84), 0, 0.004, 0, 0x5c6266); g.add(new THREE.RingGeometry(0.455, 0.472, 24).rotateX(-PI / 2).scale(1.62, 1, 0.84), 0, 0.0112, 0, GOLD); for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; g.box(0.022, 0.012, 0.022, Math.sin(a) * 0.79, 0.008, Math.cos(a) * 0.41, k % 2 ? 0x5aff8a : 0xffe24a, true); } }
  // la banane : sa peau à cinq pans, ses bouts bruns, ses arêtes plus sombres, sa verrière et son singe
  const b = f.sub(BX, BZ, BR); { const zs = [-0.5, -0.44, -0.3, -0.1, 0.12, 0.32, 0.45, 0.5], rs = [0.026, 0.052, 0.092, 0.112, 0.112, 0.092, 0.06, 0.03]; loft(b, zs.map((z, i) => [0, bend(z), z, rs[i], rs[i] * 1.05] as [number, number, number, number, number]), 7, (i, k) => (i === 0 || i === 6 ? TIP : k === 1 || k === 5 ? dk(BAN, 0.9) : k === 3 ? dk(BAN, 0.82) : BAN)); }
  { const z = 0.385, y = bend(z); b.box(0.12, 0.012, 0.13, 0, y + 0.012, z, DARK); const n = b.sub(0, z); n.box(0.118, 0.052, 0.006, 0, y + 0.02, 0.068, 0xa8d4e8, true); for (const s of [-1, 1]) n.box(0.006, 0.052, 0.13, s * 0.062, y + 0.02, 0.003, 0xa8d4e8, true); for (const s of [-1, 1]) for (const d of [-0.062, 0.068]) n.box(0.01, 0.13, 0.01, s * 0.06, y + 0.02, d, TIP); n.box(0.14, 0.016, 0.16, 0, y + 0.148, 0.003, BAN); monkey(n, 0, y + 0.03, -0.005, 0); }
  // les deux mâts et leurs rotors, qui tournent en sens contraire ; les roues, les hublots et leurs curieux
  for (const [z, h, s] of [[0.2, 0.52, 1], [-0.4, 0.47, -1]]) { const y = bend(z); if (s < 0) b.box(0.07, h - y - 0.02, 0.12, 0, y + 0.02, z, dk(BAN, 0.94)); else b.cyl(0.028, 0.045, h - y - 0.09, 7, 0, y + 0.08, z, dk(BAN, 0.94)); b.box(0.085, 0.03, 0.11, 0, h - 0.018, z, TIP); b.cyl(0.013, 0.013, 0.04, 6, 0, h, z, DARK); const pv = b.w(0, h + 0.04, z), g = b.on(K.turn(pv, [0, 1, 0], s * 0.9), pv); g.cyl(0.028, 0.028, 0.016, 8, 0, h + 0.034, z, DARK); for (let k = 0; k < 3; k++) { const q = g.sub(0, z, (k * PI * 2) / 3 + (s > 0 ? 0.3 : 0.9)); q.box(0.034, 0.006, 0.33, 0, h + 0.04, 0.18, 0x44484e); q.box(0.035, 0.007, 0.035, 0, h + 0.04, 0.32, TEAM_A); } }
  for (const [x, z] of [[-0.09, -0.16], [0.09, -0.16], [-0.03, 0.27], [0.03, 0.27]]) { b.tube([x * 0.7, 0.1 + z * z * 1.2, z], [x, 0.036, z], 0.01, DARK, false, 5); wheel(b, x + (x < 0 ? -0.012 : 0.012), 0.034, z, 0.034, x < 0 ? -1 : 1, 0x26262a, STEEL, 0.026); }
  for (const s of [-1, 1]) { const g = b.sub(s * 0.108, 0, (s * PI) / 2); for (const x of [-0.14, 0.12, 0.21]) { const z = -s * x, y = bend(z) + 0.03, r = Math.abs(z) > 0.2 ? 0.004 : -0.002; g.add(new THREE.CircleGeometry(0.031, 9), x, y, -r + 0.004, TIP); g.add(new THREE.CircleGeometry(0.023, 9), x, y, -r + 0.006, LIT, true); } g.plate(0.075, 0.075, 0.004, s * 0.255, bend(0.25) - 0.045, -0.013, TEAM_EMBLEM); }
  // la porte, la passerelle, le sergent à la liste
  { const g = b.sub(-0.112, 0, -PI / 2); g.plate(0.09, 0.13, 0.008, 0, 0.085, 0, 0x3a2c18); g.plate(0.012, 0.14, 0.012, -0.051, 0.082, 0, TIP); g.plate(0.012, 0.14, 0.012, 0.051, 0.082, 0, TIP); g.plate(0.114, 0.012, 0.012, 0, 0.218, 0, TIP); for (let k = 0; k < 3; k++) g.box(0.1, 0.024 * (3 - k), 0.05, 0, 0, 0.026 + k * 0.05, k % 2 ? STEEL : dk(STEEL, 0.88)); for (const s of [-1, 1]) { g.tube([s * 0.054, 0.15, 0.01], [s * 0.054, 0.09, 0.16], 0.004, TEAM_A, false, 4); g.box(0.008, 0.09, 0.008, s * 0.054, 0, 0.158, TEAM_A); }
    soldier(S, g, 0, 0.1, PI, { y: 0.048, step: 0.02, hat: 'helmet', hatColor: OLIVED, L: [-0.05, 0.13, 0.03], R: [0.05, 0.13, 0.03] }).box(0.06, 0.07, 0.036, 0, 0.12, -0.034, KHAKI);
    const n = soldier(K, g, 0.19, 0.2, PI + 0.9, { L: [-0.02, 0.12, 0.05], R: [0.03, 0.13, 0.05], work: { s: 1, amp: 0.3, freq: 1.1 } }); n.box(0.05, 0.004, 0.065, -0.012, 0.118, 0.055, WHITE); n.box(0.03, 0.01, 0.01, 0, 0.143, 0.022, 0x4a3426); }
  // la file des paras : chacun son bagage
  { const at: [number, number, number][] = [[-0.02, 0.56, PI + 0.2], [0.08, 0.72, PI + 0.75], [0.25, 0.8, -PI / 2 - 0.15], [0.42, 0.8, -PI / 2], [0.585, 0.8, -PI / 2], [0.76, 0.78, -PI / 2 + 0.1]];
    for (const [k, [x, z, a]] of at.entries()) { const draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]), o: FolkO = [{ L: [-0.03, 0.12, 0.035], R: [0.03, 0.12, 0.035] }, { L: [-0.03, 0.14, 0.02], R: [0.03, 0.14, 0.02] }, { L: [-0.022, 0.125, 0.045], R: [0.022, 0.125, 0.045] }, { L: [-0.055, 0.12, 0.02], R: [0.055, 0.12, 0.02] }, { L: [-0.05, 0.1, 0.02], R: [0.02, 0.16, 0.045] }, { L: [-0.05, 0.075, 0.0], R: [0.05, 0.075, 0.0] }][k] as FolkO, n = soldier(S, k === 1 ? g.sub(x, z, a, 0.82) : g.sub(x, z, a), 0, 0, 0, { ...o, hat: k === 5 ? undefined : 'helmet', hatColor: OLIVED });
        if (k === 0 || k === 2 || k === 3) pack(n, 0); if (k === 1) { pack(n, 0, 2.5); n.box(0.1, 0.03, 0.08, 0, 0.215, -0.062, 0x8a9a6a); }
        if (k === 2) { n.box(0.036, 0.04, 0.026, 0, 0.1, 0.048, 0xa86a3a); n.box(0.03, 0.028, 0.024, 0, 0.138, 0.048, 0xb87a48); for (const s of [-1, 1]) n.box(0.01, 0.01, 0.01, s * 0.014, 0.164, 0.048, 0xa86a3a); }
        if (k === 3) { n.add(new THREE.TorusGeometry(0.05, 0.018, 5, 10).rotateX(PI / 2), 0, 0.085, 0.004, 0xffd23a); n.ball(0.022, 0, 0.13, 0.062, 0xffd23a); n.box(0.018, 0.008, 0.02, 0, 0.124, 0.084, 0xe8762a); }
        if (k === 4) { n.tube([0.02, 0.13, 0.046], [0.012, 0.29, 0.02], 0.004, C.darkwood, false, 4); n.add(new THREE.ConeGeometry(0.105, 0.05, 8), 0.01, 0.295, 0.018, TEAM_A); n.box(0.05, 0.05, 0.02, -0.052, 0.045, 0.02, 0x8a5a34); }
        if (k === 5) for (const s of [-1, 1]) { n.box(0.026, 0.056, 0.075, s * 0.054, 0.012, 0, s > 0 ? 0xb0523a : 0x4a7a9a); n.box(0.028, 0.008, 0.077, s * 0.054, 0.036, 0, CREAM); } };
      if (K.fan && k !== 3) K.fan(draw, f.w(x, 0, z), [0, 1, 0], 0.07, 1.1 + k * 0.2, k * 1.7, k === 5 ? 0.012 : 0.004); else draw(p); } }
  // le hangar bas au toit plat : la porte ouverte et la caisse de bananes, les fenêtres, la terrasse des pilotes
  const w = 1.14, hx = 0.3, hz = -0.71, h = 0.33, D = 0.44, g = f.sub(hx, hz); g.box(w, h, D, 0, 0, 0, T.wall); g.box(w + 0.04, 0.03, D + 0.04, 0, h, 0, T.roof); g.box(w - 0.06, 0.012, D - 0.06, 0, h + 0.03, 0, dk(T.roof, 1.16)); g.box(w + 0.02, 0.03, D + 0.02, 0, 0, 0, 0xb0a890);
  { const z = D / 2; g.plate(0.42, 0.25, 0.006, -0.26, 0.012, z, 0xffe0a4, true); g.plate(0.42, 0.06, 0.01, -0.26, 0.262, z, T.roof); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) g.box(0.032, 0.25, 0.012, -0.26 + s * (0.2 - k * 0.034), 0.012, z + 0.008 + k * 0.004, k % 2 ? T.roof : dk(T.roof, 0.9)); for (const x of [0.12, 0.29, 0.46]) shutters(g, x, 0.13, z, 0.07, 0.1, T.roof, x !== 0.29);
    for (const [x, y, c] of [[-0.3, 0, C.wood], [-0.19, 0, 0xa8784a], [-0.25, 0.066, C.wood]]) { g.box(0.1, 0.064, 0.07, x, y, z + 0.06, c); if (y || x > -0.2) for (let k = 0; k < 3; k++) g.box(0.016, 0.018, 0.05, x - 0.024 + k * 0.024, y + 0.062, z + 0.06, BAN, false, (k - 1) * 0.3); } }
  { const q = g.sub(0, -D / 2, PI); for (const x of [-0.42, -0.2, 0.02]) shutters(q, x, 0.13, 0, 0.07, 0.1, T.roof, x !== -0.2); q.plate(0.09, 0.2, 0.01, 0.24, 0.012, 0, T.roof); q.box(0.014, h + 0.04, 0.03, 0.42, 0, 0.02, STEEL); for (let k = 0; k < 8; k++) q.box(0.08, 0.008, 0.012, 0.42, 0.03 + k * 0.042, 0.036, STEEL); } { const q = g.sub(w / 2, 0, PI / 2); shutters(q, -0.08, 0.13, 0, 0.07, 0.1, T.roof); shutters(q, 0.1, 0.13, 0, 0.07, 0.1, T.roof); }
  // le concours d'avions en papier : la ligne, deux pilotes, le juge et son mètre, le vol qui tourne
  { const y = h + 0.042; g.box(0.008, 0.003, 0.34, 0.12, y, 0, WHITE); for (const s of [-1, 1]) { g.box(w, 0.006, 0.006, 0, y + 0.06, s * (D / 2 - 0.0), STEEL); for (const x of [-0.56, -0.28, 0, 0.28, 0.56]) g.box(0.006, 0.06, 0.006, x, y, s * (D / 2), STEEL); }
    const JACK = 0x6e4a30; for (const [z, d, r] of [[0.1, 0.05, 1], [-0.08, 0.0, 0]]) { const n = soldier(r ? K : S, g, 0.2 + d, z, -PI / 2, { y, body: JACK, hat: 'helmet', hatColor: 0x8a5a34, L: [-0.06, y + 0.13, 0.03], R: r ? [0.04, y + 0.19, -0.03] : [0.03, y + 0.17, 0.06], ...(r ? { work: { s: 1 as const, amp: 0.5, freq: 0.7, tool: (q: Lean, a: V3) => paper(q, a[0], a[1] + 0.02, a[2], 0, 0.9) } } : {}) }); if (!r) paper(n, 0.03, y + 0.19, 0.08, 0, 0.9, 0xffe08a); }
    folk(S, g, -0.44, 0.02, PI / 2, JACK, { y, hat: 'cap', hatColor: 0x3a4a6a, L: [-0.06, y + 0.2, 0.02], R: [0.03, y + 0.12, 0.05] }); g.box(0.36, 0.003, 0.01, -0.2, y, -0.02, GOLD); for (const [x, z, a, c] of [[-0.3, 0.12, 2.6, WHITE], [-0.12, -0.12, 1.2, 0xf4b0c0], [-0.36, -0.13, -2, WHITE]]) paper(g, x, y + 0.028, z, a, 0.9, c);
    const px = -0.02, py = 0.62, pv = g.w(px, py, 0), q = g.on(K.turn(pv, [0, 1, 0], 0.09), pv); paper(q, px + 0.3, py, 0, PI, 1.5); paper(q, px - 0.24, py + 0.09, 0.1, -0.3, 1.2, 0xffe08a); }
  // la tour de contrôle : le fût, la cabine éclairée, la manche à air au bout de son mât
  { const t = f.sub(-0.66, -0.62), q = 0.66; t.box(0.24, q, 0.24, 0, 0, 0, T.wall); t.box(0.26, 0.03, 0.26, 0, 0, 0, 0xb0a890); t.plate(0.07, 0.15, 0.008, 0, 0.02, 0.12, T.roof); shutters(t, 0, 0.28, 0.12, 0.06, 0.09, T.roof); for (const [a, y] of [[PI / 2, 0.36], [-PI / 2, 0.2], [PI, 0.3], [PI, 0.1]]) { const s = t.sub(Math.sin(a) * 0.12, Math.cos(a) * 0.12, a); shutters(s, 0, y, 0, 0.06, 0.09, T.roof); } t.plate(0.15, 0.15, 0.004, 0, 0.46, 0.121, TEAM_EMBLEM);
    t.box(0.34, 0.024, 0.34, 0, q, 0, CREAM); t.cyl(0.155, 0.13, 0.13, 8, 0, q + 0.024, 0, 0xffe8b8, true); for (let k = 0; k < 8; k++) { const a = (k * PI) / 4; t.tube([Math.sin(a) * 0.133, q + 0.024, Math.cos(a) * 0.133], [Math.sin(a) * 0.158, q + 0.154, Math.cos(a) * 0.158], 0.007, T.roof, false, 4); } t.cyl(0.06, 0.19, 0.06, 8, 0, q + 0.154, 0, T.roof); t.cyl(0.006, 0.006, 0.14, 4, 0, q + 0.21, 0, STEEL); t.ball(0.014, 0, q + 0.355, 0, 0xff4a3a, true);
    t.tube([0.15, q + 0.02, 0.15], [0.15, q + 0.2, 0.15], 0.005, STEEL, false, 4); const y = q + 0.2, pv = t.w(0.15, y, 0.15), s = t.on((K.swing ?? K.sway)(pv, [0, 1, 0], 0.3, 0.5), pv); for (let k = 0; k < 4; k++) s.add(new THREE.CylinderGeometry(0.028 - k * 0.005, 0.023 - k * 0.005, 0.046, 6, 1, true).rotateZ(PI / 2), 0.13 - k * 0.046 + 0.02, y - (3 - k) * 0.004, 0.15, k % 2 ? WHITE : 0xe85a3a); }
  // le placeur et ses bâtons lumineux, l'extincteur, la lisière
  { const x = -0.76, z = 0.34, n = soldier(S, f, x, z, PI / 2 - 0.1, { beret: false, body: 0xe8762a, L: [-0.07, 0.2, 0.02], R: [0.07, 0.2, 0.02] }); for (const s of [-1, 1]) n.tube([s * 0.07, 0.2, 0.02], [s * 0.1, 0.28, 0.03], 0.008, 0xff6a3a, true); for (const s of [-1, 1]) n.ball(0.016, s * 0.026, 0.158, 0, BAN); }
  { const g = f.sub(-0.52, 0.72, -0.25); g.box(0.26, 0.016, 0.15, 0, 0.045, 0, C.wood); for (const s of [-1, 1]) for (const d of [-0.08, 0.08]) wheel(g, d, 0.026, s * 0.075, 0.026, 1, 0x26262a, STEEL, 0.02); g.tube([0.13, 0.05, 0], [0.22, 0.1, 0], 0.005, STEEL, false, 4); g.box(0.008, 0.008, 0.07, 0.22, 0.1, 0, STEEL);
    for (const [x, z, y] of [[-0.065, 0, 0.061], [0.06, 0, 0.061], [-0.065, 0, 0.125]]) { g.box(0.11, 0.055, 0.12, x, y, z, y > 0.1 ? 0xb88a54 : C.wood); if (y > 0.1 || x > 0) for (let k = 0; k < 4; k++) { g.box(0.016, 0.02, 0.08, x - 0.036 + k * 0.024, y + 0.05, z, BAN, false, (k - 1.5) * 0.25); g.box(0.01, 0.012, 0.014, x - 0.036 + k * 0.024, y + 0.056, z + 0.044, TIP); } }
    monkey(g, 0.065, 0.13, 0.0, 0.4); g.box(0.014, 0.05, 0.014, 0.1, 0.165, 0.045, BAN, false, -0.3); g.add(new THREE.CylinderGeometry(0.0, 0.014, 0.02, 4), 0.105, 0.225, 0.045, CREAM); }
  f.cyl(0.028, 0.028, 0.09, 8, -0.86, 0, 0.12, 0xd23c34); f.cyl(0.01, 0.02, 0.02, 6, -0.86, 0.09, 0.12, DARK); mast(f, -0.88, 0.62, 0.74); lampPost(f, -0.28, 0.94, 0.34, OLIVED); lampPost(f, 0.93, 0.58, 0.34, OLIVED); f.box(0.4, 0.06, 0.05, -0.68, 0, 0.955, 0x6f9450); flowers(f, -0.68, 0.07, 0.955, 6, 0.34, 5); f.box(0.5, 0.06, 0.05, 0.4, 0, 0.965, 0x6f9450); flowers(f, 0.4, 0.07, 0.965, 6, 0.44, 8);
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN[v]; f.box(1.88, 0.006, 1.42, 0, -0.009, 0.26, T.ground); { const g = f.sub(BX, BZ + 0.02, 0.16); g.add(new THREE.CylinderGeometry(0.5, 0.51, 0.012, 12).scale(1.62, 1, 0.84), 0, 0.004, 0, 0x5c6266); }
  const b = f.sub(BX, BZ, BR); { const zs = [-0.5, -0.42, -0.15, 0.15, 0.42, 0.5], rs = [0.026, 0.06, 0.11, 0.11, 0.07, 0.03]; loft(b, zs.map((z, i) => [0, bend(z), z, rs[i], rs[i]] as [number, number, number, number, number]), 6, (i) => (i === 0 || i === 4 ? TIP : BAN)); } { const y = bend(0.37); b.box(0.12, 0.12, 0.13, 0, y + 0.02, 0.37, 0xa8d4e8, true); b.box(0.14, 0.016, 0.16, 0, y + 0.148, 0.37, BAN); } b.box(0.07, 0.19, 0.12, 0, 0.27, -0.4, BAN); b.box(0.06, 0.25, 0.06, 0, 0.26, 0.2, BAN); { const g = b.sub(-0.112, 0, -PI / 2); g.plate(0.1, 0.14, 0.01, 0, 0.08, 0, 0x3a2c18); g.box(0.1, 0.06, 0.14, 0, 0, 0.07, STEEL); } for (const z of [-0.16, 0.27]) b.box(0.16, 0.07, 0.07, 0, 0, z, 0x26262a);
  for (const [x, z] of [[-0.02, 0.56], [0.08, 0.72], [0.25, 0.8], [0.42, 0.8], [0.585, 0.8], [0.76, 0.78], [-0.76, 0.34]]) blob(f, x, z, 0.055, x < -0.5 ? 0xe8762a : OLIVE); f.cone(0.1, 0.05, 6, 0.585, 0.27, 0.8, TEAM_A);
  { const g = f.sub(0.3, -0.71); g.box(1.14, 0.33, 0.44, 0, 0, 0, T.wall); g.box(1.18, 0.04, 0.48, 0, 0.33, 0, T.roof); g.plate(0.42, 0.25, 0.006, -0.26, 0.012, 0.22, 0xffe0a4, true); for (const x of [0.12, 0.29, 0.46]) g.plate(0.08, 0.1, 0.006, x, 0.13, 0.22, LIT, true); const k = g.sub(0, -0.22, PI); for (const x of [-0.42, 0.02]) k.plate(0.08, 0.1, 0.006, x, 0.13, 0, LIT, true); for (const [x, z] of [[0.24, 0.1], [0.2, -0.08], [-0.44, 0.02]]) up(g, 0.37).box(0.07, 0.16, 0.05, x, 0, z, 0x6e4a30); }
  { const t = f.sub(-0.66, -0.62); t.box(0.24, 0.66, 0.24, 0, 0, 0, T.wall); t.plate(0.15, 0.15, 0.004, 0, 0.46, 0.121, TEAM_EMBLEM); t.box(0.34, 0.024, 0.34, 0, 0.66, 0, CREAM); t.cyl(0.155, 0.13, 0.13, 6, 0, 0.684, 0, 0xffe8b8, true); t.cyl(0.06, 0.19, 0.06, 6, 0, 0.814, 0, T.roof); }
  { const g = f.sub(-0.52, 0.72, -0.25); g.box(0.26, 0.1, 0.13, 0, 0.02, 0, C.wood); g.box(0.1, 0.08, 0.1, -0.065, 0.12, 0, BAN); g.box(0.05, 0.1, 0.045, 0.065, 0.12, 0, 0x7a4e2c); } f.box(0.012, 0.76, 0.012, -0.88, 0, 0.62, 0xe4e2da); f.box(0.24, 0.14, 0.006, -0.753, 0.61, 0.62, TEAM_FLAG); f.box(0.4, 0.08, 0.05, -0.68, 0, 0.955, 0x6f9450); f.box(0.5, 0.08, 0.05, 0.4, 0, 0.965, 0x6f9450);
}

// ---------- Âge futuriste : l'étang aux libellules ----------

const WY = 0.03, PADX = 0.14, PADZ = -0.1, PADY = 0.4, PADR = 0.56, DRY = 0.42, FLY = [0x3a8cc4, 0xd2584a, 0xdc9a2a], PADC = [0x86c470, 0x74c09a, 0xa6c266], PINK = [0xf4a0bc, 0xf0b0e0, 0xf6c0a0];
/** Les feuilles qui servent de marches, de la rive au grand nénuphar */
const STEPS: V3[] = [[-0.6, 0.1, 0.5], [-0.74, 0.2, 0.2], [-0.62, 0.3, -0.08]];
/** Feuille de nénuphar ronde, entaillée d'un V tourné vers `a` : le dessus, le bord relevé, les nervures, la tige */
function lily(f: Lean, x: number, y: number, z: number, r: number, a: number, c: number, seg: number, full = true, neon = 0) {
  const g = f.sub(x, z, a), cut = 0.3, at = (k: number, q: number, h: number): V3 => { const t = cut / 2 + (k / seg) * (PI * 2 - cut); return [Math.sin(t) * q, h, Math.cos(t) * q]; };
  for (let k = 0; k < seg; k++) { facet(g, [[0, y - 0.012, 0], at(k, r, y), at(k + 1, r, y)], k % 2 ? c : dk(c, 1.07)); facet(g, [at(k, r, y), at(k, r * 1.05, y + r * 0.07), at(k + 1, r * 1.05, y + r * 0.07), at(k + 1, r, y)], dk(c, 1.2)); facet(g, [at(k + 1, r * 1.05, y + r * 0.07), at(k, r * 1.05, y + r * 0.07), [0, y - r * 0.14, 0]], dk(c, 0.72)); }
  if (full) for (let k = 1; k < seg; k += 2) { const e = at(k, r * 0.92, y + 0.002), t = Math.atan2(e[0], e[2]); g.add(new THREE.PlaneGeometry(0.008 + r * 0.01, r * 0.7).rotateX(-PI / 2).translate(0, 0, r * 0.57), 0, y - 0.0015, 0, dk(c, 1.28), false, 0, 0, t); }
  if (neon) for (let k = 0; k < seg; k += 2) { const u = at(k, r * 1.05, y + r * 0.07 + 0.004), w = at(k + 1, r * 1.05, y + r * 0.07 + 0.004); g.tube(u, w, 0.006, neon, 'neon', 3); }
  if (y > 0.05) g.tube([0, 0, 0], [0, y - r * 0.12, 0], 0.018 + r * 0.05, dk(c, 0.8), false, 6);
}
/** Fleur de lotus : deux rangs de pétales, le cœur qui luit */
function lotus(f: Lean, x: number, y: number, z: number, r: number, c: number, n: number, heart = 0xffe08a) {
  const g = f.sub(x, z); for (const [m, k, h, o] of [[n, 1, 0.55, 0], [n - 1, 0.66, 0.95, 0.4]]) for (let i = 0; i < m; i++) { const a = (i / m) * PI * 2 + o, p2 = (q: number, u: number, s: number): V3 => [Math.sin(a) * q + Math.cos(a) * s, y + u, Math.cos(a) * q - Math.sin(a) * s], A = p2(r * 0.22, 0, 0), L = p2(r * 0.7 * k, r * h * 0.42, -r * 0.3), R = p2(r * 0.7 * k, r * h * 0.42, r * 0.3), T = p2(r * k, r * h, 0); facet(g, [A, R, T, L], k < 1 ? dk(c, 1.1) : c); facet(g, [A, L, T, R], dk(c, 0.84)); }
  g.ball(r * 0.26, 0, y + r * 0.2, 0, heart, true, 1, 0.8, 1);
}
/** La libellule sans ses ailes, tête vers +z local, posée à la hauteur y ; `seg` : pans de la queue */
function dragonfly(d: Lean, y: number, c: number, T: (typeof TOWN5)[0], seg: number, full: boolean) {
  loft(d, [[0, y + 0.19, -0.14, 0.05, 0.05], [0, y + 0.2, -0.08, 0.1, 0.1], [0, y + 0.2, 0.06, 0.112, 0.115], [0, y + 0.19, 0.17, 0.07, 0.08]], seg + 1, () => c); d.ball(0.075, 0, y + 0.175, 0.23, T.hull, false, 1.1, 0.95, 0.9, full ? 1 : 0);
  const n = 6, zs = Array.from({ length: n + 1 }, (_, i) => -0.13 - i * 0.105), ys = zs.map((z) => y + 0.19 + 0.16 * (z + 0.13) * (z + 0.13));
  for (let i = 0; i < n; i++) { const r = 0.056 - i * 0.0035; loft(d, [[0, ys[i], zs[i], r * 0.86, r * 0.8], [0, (ys[i] + ys[i + 1]) / 2, (zs[i] + zs[i + 1]) / 2, r * 1.08, r], [0, ys[i + 1], zs[i + 1] + 0.008, r * 0.86, r * 0.8]], seg, () => (i % 2 ? c : T.hull)); }
  d.ball(0.03, 0, ys[n], zs[n] - 0.014, T.neon, 'neon'); for (const s of [-1, 1]) d.ball(0.07, s * 0.062, y + 0.205, 0.25, T.neon, 'neon', 0.95, 1.05, 1, full ? 1 : 0);
}
/** Une paire d'ailes du côté `s` : la nervure de tête qui luit, le bout à nos couleurs */
function wings(d: Lean, y: number, s: number, neon: number) {
  for (const [z, sw, L, w] of [[0.08, 0.16, 0.6, 0.15], [-0.06, -0.2, 0.55, 0.17]]) { const P = (t: number, u: number): V3 => [s * (0.05 + L * t), y + 0.02 * t, z + sw * t + u], q: V3[] = [P(0, 0.018), P(0.55, 0.03), P(0.93, 0.022), P(1, -w * 0.35), P(0.82, -w), P(0.4, -w * 0.72), P(0, -0.024)]; const a = s > 0 ? q : [...q].reverse(); facet(d, a, 0xcdeaf2); facet(d, [...a].reverse(), 0xa8ccd8); d.tube(P(0, 0.018), P(0.55, 0.03), 0.009, neon, 'neon', 4); d.tube(P(0.55, 0.03), P(0.93, 0.022), 0.007, neon, 'neon', 4); const e: V3[] = [P(0.78, 0.02), P(0.93, 0.018), P(0.93, -0.03), P(0.78, -0.028)].map((m) => [m[0], m[1] + 0.003, m[2]] as V3); facet(d, s > 0 ? e : e.reverse(), TEAM_A); for (const t of [0.3, 0.55]) d.tube(P(t, 0.02), P(t + 0.12, -w * 0.72), 0.0035, 0x7aa8b8, false, 3); }
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = TOWN5[v], S = still(K), c = FLY[v], leaf = PADC[v], sw = K.swing ?? K.sway;
  // l'étang : la margelle, l'eau, la rive et son ponton
  f.box(1.86, 0.006, 0.3, 0, -0.009, 0.81, T.ground); f.wall(0.93, 0.95, 0.034, 28, 0, 0, -0.01, T.hull); f.add(new THREE.RingGeometry(0.885, 0.932, 28).rotateX(-PI / 2), 0, 0.034, -0.01, T.hull); f.wall(0.953, 0.953, 0.007, 28, 0, 0.018, -0.01, T.neon, 'neon'); { const w = f.w(0, WY, -0.01); p.water(discWater(0.9, 26), w[0], w[1], w[2], 0x4aa8c8); }
  { const g = f.sub(-0.6, 0.82); g.box(0.16, 0.012, 0.3, 0, 0.04, -0.03, C.wood); for (let k = 0; k < 5; k++) g.box(0.162, 0.003, 0.006, 0, 0.052, -0.15 + k * 0.06, C.darkwood); for (const s of [-1, 1]) for (const z of [-0.16, 0.1]) { g.box(0.016, 0.1, 0.016, s * 0.08, 0, z, T.joint); g.box(0.018, 0.012, 0.018, s * 0.08, 0.1, z, T.neon, 'neon'); } }
  // le grand nénuphar, porté par la salle d'embarquement vitrée
  lily(f, PADX, PADY, PADZ, PADR, -2.2, leaf, 18, true, T.neon); { const g = f.sub(PADX, PADZ); g.wall(0.27, 0.25, 0.3, 12, 0, WY, 0, T.hull); for (let k = 0; k < 12; k++) { const a = ((k + 0.5) / 12) * PI * 2, h = g.sub(Math.sin(a) * 0.253, Math.cos(a) * 0.253, a); if (k === 11 || k === 0) continue; h.plate(0.105, 0.17, 0.006, 0, 0.1, 0, (k * 5 + v) % 6 ? LIT : 0x7ac0d0, true); } g.wall(0.262, 0.262, 0.012, 12, 0, 0.075, 0, T.neon, 'neon'); const h = g.sub(0, 0.25); h.box(0.16, 0.24, 0.04, 0, WY, 0, T.joint); h.add(archway(0.06, 0.14), 0, WY + 0.01, 0.0215, 0xffe6b0, true); h.box(0.2, 0.02, 0.24, 0, 0.03, 0.12, T.hull); h.box(0.202, 0.006, 0.242, 0, 0.036, 0.12, T.neon, 'neon'); }
  // la libellule : le corps, les six pattes, les deux paires d'ailes qui battent
  const d = f.sub(PADX, PADZ + 0.06, DRY), y = PADY + 0.02; dragonfly(d, y, c, T, 7, true); for (const s of [-1, 1]) { for (const [z, e] of [[0.12, 0.24], [0.02, 0.03], [-0.07, -0.16]]) { d.tube([s * 0.07, y + 0.15, z], [s * 0.2, y + 0.17, (z + e) / 2], 0.012, T.joint); d.tube([s * 0.2, y + 0.17, (z + e) / 2], [s * 0.23, y - 0.01, e], 0.01, T.joint); } d.tube([s * 0.02, y + 0.23, 0.2], [s * 0.07, y + 0.37, 0.2], 0.004, T.joint, false, 3); d.ball(0.01, s * 0.07, y + 0.37, 0.2, T.neon, 'neon'); }
  d.box(0.06, 0.008, 0.006, 0, y + 0.135, 0.297, DARK); for (const s of [-1, 1]) { d.ball(0.021, s * 0.056, y + 0.222, 0.308, DARK); const wy = y + 0.285, pv = d.w(s * 0.04, wy, 0), g = d.on(sw(pv, [s * Math.sin(d.ry), 0, s * Math.cos(d.ry)], 0.26, 1.5), pv); wings(g, wy, s, T.neon); }
  // les passagers à califourchon : le pilote et son foulard, trois paras lunettes au front, celui qui se cramponne au bout
  const ride = (z: number, h: number, o: FolkO, k: number) => { const n = trooper(S, d, 0, z, 0, { sit: true, y: h, beret: k !== 0, ...o }); for (const s of [-1, 1]) { d.box(0.02, 0.07, 0.022, s * 0.056, h - 0.055, z + 0.03, SUITD); d.box(0.022, 0.014, 0.034, s * 0.057, h - 0.066, z + 0.034, DARK); } n.box(0.04, 0.012, 0.005, 0, h + 0.1, 0.02, DARK); return n; };
  { const n = ride(0.02, y + 0.31, { hat: 'helmet', hatColor: 0x8a5a34, L: [-0.03, y + 0.4, 0.075], R: [0.03, y + 0.4, 0.075] }, 0); for (const s of [-1, 1]) d.tube([s * 0.03, y + 0.4, 0.095], [s * 0.05, y + 0.25, 0.25], 0.003, C.darkwood, false, 3); n.box(0.052, 0.016, 0.044, 0, y + 0.31 + 0.066, 0, TEAM_A); n.box(0.018, 0.016, 0.09, 0.012, y + 0.31 + 0.068, -0.06, TEAM_A, false, 0, 0.3); }
  for (const [k, z] of [-0.2, -0.36, -0.52].entries()) { const h = y + 0.245 + 0.16 * (z + 0.13) * (z + 0.13); ride(z, h, k === 2 ? { L: [-0.06, h + 0.18, 0.0], R: [0.06, h + 0.18, 0.0] } : { L: [-0.026, h + 0.065, 0.07], R: [0.026, h + 0.065, 0.07] }, k + 1); }
  // les marches de feuilles : on saute, un para par feuille
  for (const [k, [x, h, z]] of STEPS.entries()) { lily(f, x, h, z, 0.165, 1.2 + k, k % 2 ? dk(leaf, 1.12) : leaf, 9); const a = [PI + 0.35, PI - 0.4, PI / 2][k], draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]); trooper(S, g, x, z, a, { y: h, L: [-0.07, h + 0.16, 0.0], R: [0.07, h + 0.16, 0.0] }).box(0.056, 0.07, 0.034, 0, h + 0.07, -0.034, KHAKI); }; if (K.fan) K.fan(draw, f.w(x, h, z), [0, 1, 0], 0, 0.8, k * 0.7, 0.05); else draw(p); }
  trooper(S, f, -0.6, 0.86, PI, { y: 0.055, L: [-0.03, 0.17, 0.05], R: [0.03, 0.17, 0.05] }).box(0.056, 0.07, 0.034, 0, 0.125, -0.034, KHAKI);
  // la tour de contrôle, au cœur du lotus : la tige, les pétales, la cabine et son guetteur ; le drapeau
  { const x = -0.6, z = -0.56; f.tube([x, 0, z], [x + 0.02, 0.3, z], 0.045, dk(leaf, 0.8), false, 7); f.tube([x + 0.02, 0.3, z], [x, 0.58, z], 0.04, dk(leaf, 0.8), false, 7); lotus(f, x, 0.57, z, 0.27, PINK[v], 8); f.cyl(0.1, 0.085, 0.13, 9, x, 0.62, z, 0xffe8b8, true); f.cyl(0.03, 0.125, 0.05, 9, x, 0.75, z, T.hull); f.wall(0.127, 0.127, 0.008, 9, x, 0.75, z, T.neon, 'neon'); f.cyl(0.006, 0.008, 0.26, 5, x, 0.8, z, T.hull); f.ball(0.013, x, 1.07, z, T.neon, 'neon'); f.box(0.22, 0.13, 0.005, x + 0.116, 0.92, z, TEAM_FLAG); }
  // la grenouille placeuse et ses deux bâtons ; le maladroit tombé à l'eau, son béret qui flotte
  { const x = 0.56, z = 0.56; lily(f, x, 0.05, z, 0.17, 2.4, dk(leaf, 1.12), 9); const g = f.sub(x, z, PI + 0.6), q = 0x7ac06a, b = 0.045; g.ball(0.062, 0, b + 0.05, 0, q, false, 1, 0.95, 0.85, 1); g.box(0.075, 0.05, 0.02, 0, b + 0.024, 0.044, 0xe4f0c8); g.box(0.112, 0.05, 0.09, 0, b + 0.05, -0.012, 0xe8762a); g.ball(0.056, 0, b + 0.125, 0.012, q, false, 1.15, 0.72, 1, 1); for (const s of [-1, 1]) { g.ball(0.022, s * 0.034, b + 0.166, 0.018, WHITE); g.ball(0.011, s * 0.036, b + 0.17, 0.036, DARK); g.ball(0.034, s * 0.062, b + 0.022, 0.0, q, false, 0.8, 0.8, 1.4); g.box(0.044, 0.008, 0.05, s * 0.07, b, 0.05, dk(q, 0.86)); g.tube([s * 0.05, b + 0.09, 0], [s * 0.115, b + 0.15, 0.02], 0.012, q); g.tube([s * 0.115, b + 0.14, 0.02], [s * 0.15, b + 0.25, 0.03], 0.0095, 0xff6a3a, 'neon'); } g.box(0.07, 0.006, 0.006, 0, b + 0.112, 0.066, dk(q, 0.5)); }
  { const g = f.sub(0.2, 0.66, 0.4); g.shell('b', 0.056, 0.04, 0.036, 0, 0.028, 0, SUIT); g.shell('b', 0.034, 0.036, 0.034, 0, 0.068, 0, 0xe8b894); g.shell('b', 0.037, 0.012, 0.037, 0, 0.1, 0, 0x4a3426); g.add(new THREE.TorusGeometry(0.05, 0.018, 5, 10).rotateX(PI / 2), 0, 0.04, 0, 0xffd23a); g.tube([0.034, 0.06, 0], [0.07, 0.13, 0.01], 0.011, SUIT, false, 4); g.box(0.042, 0.013, 0.042, -0.13, 0.03, 0.06, TEAM_A); }
  // les petits lotus qui éclairent l'eau, les feuilles qui flottent, les roseaux
  for (const [x, z, r] of [[0.76, 0.24, 0.07], [-0.24, 0.6, 0.06], [-0.3, -0.76, 0.07], [0.62, -0.62, 0.06]]) { f.add(new THREE.CircleGeometry(r * 1.5, 7, 0.4, 5.8).rotateX(-PI / 2), x + r * 0.6, WY + 0.003, z, leaf); lotus(f, x, WY + 0.002, z, r, PINK[v], 6); }
  for (let k = 0; k < 7; k++) { const x = 0.74 + H(k, 5) * 0.12, z = -0.36 + k * 0.055, h = 0.2 + H(k, 6) * 0.14; f.tube([x, 0, z], [x + 0.01, h, z], 0.0045, LEAF, false, 3); f.cyl(0.011, 0.011, 0.05, 5, x + 0.01, h, z, 0x7a4e2c); }
  for (const x of [-0.92, 0.9]) { f.cyl(0.02, 0.026, 0.2, 7, x, 0, 0.88, T.hull); f.wall(0.021, 0.021, 0.03, 7, x, 0.15, 0.88, T.neon, 'neon'); f.ball(0.024, x, 0.2, 0.88, T.joint, false, 1, 0.5, 1); }
}
function far5(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN5[v], leaf = PADC[v]; f.box(1.86, 0.006, 0.3, 0, -0.009, 0.81, T.ground); f.cyl(0.93, 0.95, 0.034, 16, 0, 0, -0.01, T.hull); f.add(new THREE.CircleGeometry(0.89, 16).rotateX(-PI / 2), 0, 0.036, -0.01, 0x4aa8c8); f.wall(0.953, 0.953, 0.007, 16, 0, 0.018, -0.01, T.neon, 'neon'); f.box(0.16, 0.05, 0.3, -0.6, 0, 0.79, C.wood);
  lily(f, PADX, PADY, PADZ, PADR, -2.2, leaf, 10, false); { const g = f.sub(PADX, PADZ); g.wall(0.26, 0.25, 0.32, 8, 0, WY, 0, LIT, true); } const d = f.sub(PADX, PADZ + 0.06, DRY), y = PADY + 0.02; { const c = FLY[v]; dragonfly(d, y, c, T, 4, false); } for (const s of [-1, 1]) for (const e of [0.24, 0.03, -0.16]) d.tube([s * 0.07, y + 0.17, e * 0.5], [s * 0.23, y - 0.01, e], 0.012, T.joint, false, 3); for (const z of [0.02, -0.2, -0.36, -0.52]) up(d, y + (z > 0 ? 0.3 : 0.23)).box(0.055, 0.12, 0.05, 0, 0, z, z > 0 ? 0x8a5a34 : SUIT);
  for (const [x, h, z] of STEPS) { lily(f, x, h, z, 0.165, 1.2, leaf, 6, false); up(f, h).box(0.06, 0.18, 0.045, x, 0, z, SUIT); } { const x = -0.6, z = -0.56; f.box(0.08, 0.58, 0.08, x, 0, z, dk(leaf, 0.8)); lotus(f, x, 0.57, z, 0.27, PINK[v], 5); f.cyl(0.1, 0.085, 0.13, 6, x, 0.62, z, 0xffe8b8, true); f.cone(0.125, 0.07, 6, x, 0.75, z, T.hull); f.box(0.012, 0.24, 0.012, x, 0.82, z, T.hull); f.box(0.22, 0.13, 0.006, x + 0.116, 0.92, z, TEAM_FLAG); }
  lily(f, 0.56, 0.05, 0.56, 0.17, 2.4, dk(leaf, 1.12), 6, false); f.box(0.11, 0.17, 0.09, 0.56, 0.045, 0.56, 0x7ac06a); f.ball(0.06, 0.2, 0.05, 0.66, 0xffd23a); f.box(0.1, 0.3, 0.34, 0.8, 0, -0.2, LEAF);
}

/** L'héliport militaire, âges 4 et 5, et sa version de loin si le kit la prend */
export function milHeliportModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3;
  if (age >= 5) age5(p, K, vv); else age4(p, K, vv);
  if (K.far) (age >= 5 ? far5 : far4)(K.far(), vv);
}
