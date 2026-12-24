import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, LEAF, H, dk, flowers, blob } from './maquette';
import { folk, type FolkO } from './barber';
import { wheel, tree, mark, lampPost } from './police';
import { cross, lying, still } from './health';
import { TOWN, TOWN5, OLIVE, OLIVED, CREAM, WHITE, LIT, GOLD, STEEL, DARK, SUIT, soldier, trooper, mast, strip, facet, scute, boss, loft, archway } from './garrison';
import { discWater } from './buildingWater';
import { TEAM_FLAG, TEAM_A } from './teamPaint';

/**
 * L'hôpital militaire (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 8b, 24 déc. 2026), âges 4 et 5, de -1 à 1,
 * façade vers +z. Personne n'y est vraiment malade, et le vaccin fait plus peur que l'ennemi.
 * - Époque moderne, la croix : vu du ciel, le bâtiment entier est une croix rouge. Devant l'entrée, la file des vaccins : la
 *   petite infirmière, sa seringue géante, et le grand costaud déjà tombé dans les pommes. L'hélicoptère des grands blessés
 *   descend sur son brancard un gros orteil bandé.
 * - Âge futuriste, le saint-bernard : un chien de métal géant, couché, son tonnelet à la croix au cou. Les salles sont dans ses
 *   flancs, le drone des urgences se pose sur son dos, et son grand coup de langue guérit tout.
 */
const REDC = 0xc44a3c, NURSE = 0xf6f4ee, SKY = 0x9ac0dc;
/** Croix grecque à plat (demi-bras `a`, demi-largeur `w`), épaisse de `h` */
const plan = (a: number, w: number, h: number) => { const s = new THREE.Shape(); [[-w, -a], [w, -a], [w, -w], [a, -w], [a, w], [w, w], [w, a], [-w, a], [-w, w], [-a, w], [-a, -w], [-w, -w]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2); };
/** Infirmière : blouse longue, coiffe à la croix */
function nurse(K: ModelKit, f: Lean, x: number, z: number, ry: number, o: FolkO = {}): Lean {
  const g = folk(K, f, x, z, ry, NURSE, { skirt: NURSE, long: true, hair: 0x6a3a22, ...o }), y = (o.y ?? 0) + (o.sit ? 0.122 : 0.18);
  g.shell('b', 0.036, 0.02, 0.016, 0, y, 0.004, NURSE); g.plate(0.012, 0.005, 0.002, 0, y + 0.008, 0.013, REDC); g.plate(0.005, 0.012, 0.002, 0, y + 0.004, 0.013, REDC);
  return g;
}
/** Lit d'hôpital, la tête contre le mur du fond : draps blancs, couverture ciel ; `leg` : la jambe plâtrée tenue en l'air par sa poulie */
function bed(f: Lean, x: number, y: number, z: number, leg = false, ry = -PI / 2) {
  const g = f.sub(x, z, ry); g.shell('b', 0.22, 0.014, 0.09, 0, y + 0.036, 0, WHITE); for (const s of [-0.108, 0.108]) g.shell('b', 0.006, s < 0 ? 0.09 : 0.065, 0.09, s, y, 0, STEEL);
  lying(g, 0, y + 0.05, 0, 0, SKY, { bandage: leg }); if (!leg) return;
  g.tube([0.045, y + 0.07, 0.015], [0.115, y + 0.125, 0.015], 0.014, NURSE, false, 5); g.tube([0.11, y, 0.04], [0.11, y + 0.21, 0.04], 0.004, STEEL, false, 4); g.box(0.006, 0.006, 0.04, 0.11, y + 0.205, 0.022, STEEL); g.tube([0.11, y + 0.2, 0.015], [0.105, y + 0.13, 0.015], 0.002, DARK, false, 3);
}

// ---------- Époque moderne : la croix rouge vue du ciel ----------

const CX = -0.26, CZ = -0.3, ARM = 0.63, HW = 0.21, TOP = 0.32;
/** L'hélicoptère des grands blessés, en l'air à `y`, le nez vers +z local ; son rotor et son petit rotor tournent */
function chopper(f: Lean, K: ModelKit, x: number, y: number, z: number, ry: number) {
  const g = f.sub(x, z, ry), c = OLIVE;
  loft(g, [[0, y + 0.115, -0.15, 0.035, 0.04], [0, y + 0.1, -0.08, 0.078, 0.072], [0, y + 0.095, 0.06, 0.082, 0.076], [0, y + 0.085, 0.13, 0.066, 0.058], [0, y + 0.07, 0.175, 0.03, 0.026]], 8, (i, k) => (i >= 2 && (k === 0 || k === 7 || k === 1 || k === 6) ? 0x8ab8d4 : c));
  loft(g, [[0, y + 0.13, -0.42, 0.012, 0.014], [0, y + 0.122, -0.13, 0.026, 0.034]], 6, () => c); g.box(0.008, 0.11, 0.05, 0, y + 0.12, -0.42, c); g.box(0.13, 0.007, 0.036, 0, y + 0.14, -0.38, c); g.box(0.008, 0.024, 0.051, 0, y + 0.2, -0.42, TEAM_A);
  for (const s of [-1, 1]) { const h = g.sub(s * 0.081, -0.015, (s * PI) / 2); h.add(new THREE.CircleGeometry(0.045, 12), 0, y + 0.1, 0.003, WHITE); cross(h, 0, y + 0.1, 0.004, 0.06, REDC); g.tube([s * 0.06, y - 0.012, -0.1], [s * 0.06, y - 0.012, 0.14], 0.006, DARK, false, 4); for (const d of [-0.05, 0.08]) g.tube([s * 0.045, y + 0.035, d], [s * 0.06, y - 0.012, d], 0.004, DARK, false, 3); }
  g.box(0.07, 0.035, 0.12, 0, y + 0.165, -0.04, dk(c, 0.86)); g.cyl(0.012, 0.016, 0.03, 6, 0, y + 0.198, -0.03, DARK); g.box(0.03, 0.014, 0.014, 0, y + 0.042, 0.15, 0xfff1c9, true); g.ball(0.01, 0, y + 0.235, -0.44, 0xff4a3a, true); g.box(0.1, 0.012, 0.012, 0.05, y + 0.15, 0.02, DARK);
  const pv = g.w(0, y + 0.235, -0.03), r = g.on(K.turn(pv, [0, 1, 0], 1.1), pv); r.cyl(0.02, 0.02, 0.014, 8, 0, y + 0.228, -0.03, DARK); for (let k = 0; k < 4; k++) { const a = k * PI / 2, b = r.sub(0, -0.03, a); b.box(0.026, 0.005, 0.33, 0, y + 0.236, 0.175, 0x3a3e44); b.box(0.027, 0.006, 0.03, 0, y + 0.236, 0.31, GOLD); }
  const pt = g.w(0.014, y + 0.19, -0.42), t = g.on(K.turn(pt, [Math.cos(g.ry), 0, -Math.sin(g.ry)], 2.4), pt); t.box(0.004, 0.11, 0.012, 0.014, y + 0.135, -0.42, DARK); t.box(0.004, 0.012, 0.11, 0.014, y + 0.184, -0.42, DARK);
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = TOWN[v], S = still(K);
  // le sol : le sable de l'entrée, le tapis d'atterrissage et sa croix
  f.box(1.86, 0.006, 0.6, 0, -0.009, 0.66, T.ground); f.box(0.5, 0.006, 0.9, 0.66, -0.009, -0.08, T.ground); for (let k = 0; k < 7; k++) strip(f, 0.24 + k * 0.105, 0.735, 0.06, 0.01, WHITE);
  { const x = 0.63, z = -0.46; f.cyl(0.29, 0.3, 0.012, 16, x, 0, z, 0x6a6e70); f.add(new THREE.RingGeometry(0.24, 0.258, 20).rotateX(-PI / 2), x, 0.0135, z, WHITE); mark(f, x, z, 0.26, 0.08, REDC, 0.0135); mark(f, x, z, 0.08, 0.26, REDC, 0.0137); for (let k = 0; k < 8; k++) { const a = (k * PI) / 4 + 0.2; f.box(0.02, 0.012, 0.02, x + Math.sin(a) * 0.283, 0.008, z + Math.cos(a) * 0.283, k % 2 ? 0x5aff8a : 0xffe24a, true); } }
  // le bâtiment en croix : les murs, la corniche claire, le grand toit rouge d'un seul tenant, la verrière au milieu
  const w = f.sub(CX, CZ);
  w.box(HW * 2, TOP, ARM * 2, 0, 0, 0, T.wall); w.box(ARM - HW, TOP, 0.12, -(ARM + HW) / 2, 0, -HW + 0.06, T.wall); w.box(ARM - HW, TOP, 0.12, (ARM + HW) / 2, 0, -HW + 0.06, T.wall);
  w.add(plan(ARM + 0.022, HW + 0.022, 0.03), 0, TOP, 0, CREAM); w.add(plan(ARM - 0.014, HW - 0.014, 0.016), 0, TOP + 0.03, 0, REDC); w.add(plan(ARM + 0.012, HW + 0.012, 0.026), 0, 0, 0, 0xb0a890);
  w.box(0.2, 0.03, 0.2, 0, TOP + 0.046, 0, CREAM); w.add(new THREE.ConeGeometry(0.13, 0.09, 4, 1, true).rotateY(PI / 4), 0, TOP + 0.121, 0, 0xffeeb8, true); for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; w.tube([Math.sin(a) * 0.13, TOP + 0.077, Math.cos(a) * 0.13], [0, TOP + 0.167, 0], 0.005, CREAM, false, 4); }
  // les deux salles ouvertes de part et d'autre de l'entrée : le mur clair du fond, les lits, les malades qui s'ennuient
  for (const s of [-1, 1]) {
    const x = s * (ARM + HW) / 2, L = ARM - HW; w.box(L, 0.026, 0.42, x, 0, 0, CREAM); w.box(0.02, TOP, 0.42, s * (ARM - 0.01), 0, 0, T.wall); w.box(0.02, TOP, 0.02, x - s * 0.02, 0, HW - 0.012, CREAM); w.box(L, 0.03, 0.02, x, TOP - 0.03, HW - 0.012, T.wall);
    w.plate(L - 0.02, 0.28, 0.004, x, 0.026, -HW + 0.122, 0xffecc4, true); w.plate(L - 0.02, 0.09, 0.005, x, 0.026, -HW + 0.124, 0xa8c8b4); for (const d of [-0.12, 0.12]) cross(w, x + d, 0.24, -HW + 0.126, 0.03, REDC); w.box(0.2, 0.01, 0.03, x, TOP - 0.03, 0, 0xfff4d0, true);
  }
  bed(w, -0.53, 0.026, 0.04, true); bed(w, -0.4, 0.026, 0.04); bed(w, 0.53, 0.026, 0.04); bed(w, 0.27, 0.026, 0.04, true); nurse(S, w, -0.28, 0.05, -1.3, { y: 0.026, L: [-0.02, 0.15, 0.055], R: [0.03, 0.15, 0.055] }); w.box(0.05, 0.004, 0.036, -0.33, 0.17, 0.063, STEEL);
  { const g = folk(S, w, 0.4, 0.12, 0, SKY, { y: 0.026, legs: SKY, L: [-0.03, 0.16, 0.05], R: [0.03, 0.16, 0.05] }); for (let k = 0; k < 5; k++) g.box(0.02, 0.03, 0.003, -0.02 + k * 0.01, 0.16 + (k === 2 ? 0.004 : 0), 0.06 + k * 0.001, WHITE, false, 0.3 - k * 0.15); g.shell('b', 0.037, 0.02, 0.037, 0, 0.19, 0, WHITE); }
  // les fenêtres des autres pans, l'entrée sous sa marquise, les croix lumineuses
  const row = (g: Lean, xs: number[], y = 0.11) => { for (const x of xs) { g.plate(0.092, 0.132, 0.004, x, y - 0.006, 0.001, CREAM); g.plate(0.08, 0.12, 0.003, x, y, 0.004, H(Math.round(x * 90), 7 + v) > 0.25 ? LIT : C.win, H(Math.round(x * 90), 7 + v) > 0.25); g.plate(0.005, 0.12, 0.003, x, y, 0.006, CREAM); g.box(0.1, 0.01, 0.02, x, y - 0.014, 0.006, CREAM); } };
  for (const s of [-1, 1]) { row(w.sub(s * HW, 0, (s * PI) / 2), [-0.5, -0.34, ...(s > 0 ? [0.34, 0.5] : [0.34, 0.5])]); row(w.sub(s * ARM, 0, (s * PI) / 2), [-0.1, 0.1]); } row(w.sub(0, -HW, PI), [-0.52, -0.33, 0.33, 0.52]); row(w.sub(0, -ARM, PI), [-0.11, 0.11]);
  { const z = ARM + 0.001; w.add(archway(0.075, 0.13), 0, 0, z + 0.002, 0xffe2a0, true); for (const s of [-1, 1]) { w.plate(0.016, 0.21, 0.01, s * 0.086, 0, z, CREAM); w.box(0.012, 0.23, 0.012, s * 0.15, 0, z + 0.14, OLIVED); } w.plate(0.004, 0.2, 0.004, 0, 0, z + 0.004, OLIVED);
    w.box(0.36, 0.016, 0.17, 0, 0.23, z + 0.08, REDC); w.box(0.37, 0.012, 0.18, 0, 0.222, z + 0.08, CREAM); w.box(0.3, 0.02, 0.06, 0, 0, z + 0.04, 0xb0a890); w.add(new THREE.CircleGeometry(0.05, 14), 0, 0.29, z + 0.012, WHITE, true); cross(w, 0, 0.29, z + 0.014, 0.066, REDC, true); w.box(0.12, 0.1, 0.012, 0, 0.24, z, CREAM); }

  // la file des vaccins : la petite infirmière et sa seringue géante, le patient qui ferme les yeux, ceux qui tremblent derrière
  { const g = nurse(S, f, 0.0, 0.62, PI / 2, { L: [-0.03, 0.12, 0.06], R: [0.03, 0.13, 0.05] }), y = 0.135; g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.15, 9).rotateX(PI / 2), 0, y, 0.115, 0xd8ecf4); g.add(new THREE.CylinderGeometry(0.037, 0.037, 0.075, 9, 1, true).rotateX(PI / 2), 0, y, 0.15, 0x7ad89a); g.add(new THREE.CylinderGeometry(0.044, 0.044, 0.01, 9).rotateX(PI / 2), 0, y, 0.036, WHITE); g.tube([0, y, -0.06], [0, y, 0.04], 0.008, WHITE, false, 5); g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 8).rotateX(PI / 2), 0, y, -0.06, WHITE); g.add(new THREE.ConeGeometry(0.014, 0.03, 6).rotateX(PI / 2), 0, y, 0.204, STEEL); g.tube([0, y, 0.21], [0, y, 0.275], 0.0035, 0xe8eef2, false, 4); }
  { const g = folk(S, f, 0.34, 0.62, -PI / 2, WHITE, { y: 0.06, sit: true, legs: OLIVED, L: [-0.05, 0.15, 0.03], R: [0.02, 0.185, 0.03] }); g.box(0.075, 0.012, 0.07, 0, 0.044, 0, C.wood); for (const s of [-1, 1]) g.box(0.07, 0.046, 0.008, 0, 0, s * 0.028, C.darkwood); }
  for (let k = 0; k < 4; k++) { const x = 0.48 + k * 0.125, z = 0.62 + (k % 2) * 0.012, draw = (q: Parts) => { const g = f.on(q, [0, 0, 0]); soldier(S, g, x, z, -PI / 2 + (k - 1) * 0.12, { body: WHITE, skin: k === 3 ? 0xc8d8a8 : undefined, L: k % 2 ? [-0.012, 0.15, 0.04] : [-0.02, 0.16, 0.032], R: k % 2 ? [0.012, 0.15, 0.04] : [0.02, 0.16, 0.032] }); }; if (K.fan) K.fan(draw, f.w(x, 0, z), [0, 1, 0], 0.09, 3.2 + k * 0.3, k, 0.004); else draw(p); }
  // le grand costaud, tombé dans les pommes : le cageot renversé, son camarade qui l'évente avec son béret
  { const g = f.sub(-0.1, 0.84, 0.12); const b = g.sub(0, 0, 0, 1.45); lying(b, 0, 0.028, 0, 0, WHITE, { hair: 0x2a2a2e }); b.box(0.05, 0.02, 0.02, 0.09, 0.026, 0.016, OLIVED); b.box(0.07, 0.026, 0.024, 0.0, 0.02, 0.05, 0xe8b894); g.box(0.15, 0.05, 0.11, -0.08, 0, 0, C.wood); for (const y of [0.012, 0.03]) g.box(0.152, 0.006, 0.112, -0.08, y, 0, C.darkwood); for (let k = 0; k < 13; k++) g.ball(0.018, -0.17 + H(k, 21) * 0.34, 0.013, (k % 2 ? 1 : -1) * (0.075 + H(k, 22) * 0.06), k % 4 ? 0xd83a2e : 0x9ac84a);
    soldier(K, g, -0.24, -0.02, PI / 2, { beret: false, y: 0, L: [-0.04, 0.12, 0.04], R: [0.03, 0.13, 0.07], work: { s: 1, amp: 0.45, freq: 1.8, tool: (q, h) => q.box(0.05, 0.05, 0.012, h[0], h[1], h[2] + 0.02, TEAM_A) } }); }

  // l'hélicoptère qui se tient au-dessus du tapis, son treuil, le grand blessé et son gros orteil, les brancardiers
  { const x = 0.63, z = -0.46, y = 0.8; chopper(f, K, x, y, z, -0.55);
    const hx = f.sub(x, z, -0.55).w(0.09, 0, 0.02), a: V3 = [hx[0], f.base + y + 0.15, hx[2]], g0 = f.on((K.swing ?? K.sway)(a, [0, 0, 1], 0.05, 0.3), a), sx = hx[0], sz = hx[2], g = g0.sub(sx, sz, 0.35), b = 0.31;
    g.tube([0, y + 0.15, 0], [0, b + 0.16, 0], 0.003, DARK, false, 3); for (const d of [-0.12, 0.12]) for (const s of [-1, 1]) g.tube([0, b + 0.16, 0], [d, b, s * 0.042], 0.002, DARK, false, 3); g.box(0.28, 0.012, 0.092, 0, b - 0.012, 0, 0xe8862e); lying(g, -0.03, b, 0, 0, SKY); g.ball(0.042, 0.105, b + 0.05, 0.008, NURSE, false, 0.9, 1.15, 0.9, 1); g.box(0.012, 0.03, 0.02, 0.142, b + 0.04, 0.008, 0xf07a6a);
    for (const s of [-1, 1]) soldier(S, f, sx + s * 0.19, sz + s * -0.07, -s * PI / 2 + 0.35, { hat: 'helmet', hatColor: WHITE, y: 0.012, L: [-0.045, 0.215, 0.05], R: [0.045, 0.215, 0.05] }); }

  // l'ambulance devant le jardin, la croix sur son flanc ; le malin qui se cache dedans, les pieds dehors
  { const g = f.sub(-0.63, 0.77, PI / 2 + 0.12); g.box(0.17, 0.17, 0.24, 0, 0.04, -0.08, OLIVE); g.box(0.172, 0.02, 0.242, 0, 0.21, -0.08, dk(OLIVE, 1.12)); g.box(0.16, 0.1, 0.12, 0, 0.04, 0.1, OLIVE); g.box(0.15, 0.06, 0.07, 0, 0.14, 0.075, SKY, true); g.box(0.152, 0.014, 0.08, 0, 0.196, 0.075, OLIVE); g.box(0.04, 0.02, 0.03, 0, 0.23, 0.02, 0x5ab0ff, true);
    for (const s of [-1, 1]) { for (const d of [-0.13, 0.1]) wheel(g, s * 0.076, 0.038, d, 0.038, s, 0x26262a, dk(OLIVE, 0.85), 0.03); const h = g.sub(s * 0.085, -0.08, (s * PI) / 2); h.plate(0.13, 0.12, 0.004, 0, 0.07, 0, WHITE); cross(h, 0, 0.13, 0.004, 0.09, REDC); g.plate(0.026, 0.026, 0.006, s * 0.05, 0.075, 0.16, 0xfff0c0, true); g.box(0.012, 0.15, 0.08, s * 0.1, 0.05, -0.235, OLIVE, false, 0, s * 0.45); }
    const b = g.sub(0, -0.2, PI); b.plate(0.14, 0.14, 0.004, 0, 0.055, 0.001, 0x2a2e28); for (const s of [-1, 1]) { b.box(0.024, 0.022, 0.09, s * 0.022, 0.066, 0.05, OLIVED); b.box(0.024, 0.045, 0.022, s * 0.022, 0.052, 0.1, DARK); } }
  // le jardin des convalescents : le lit sorti au soleil, l'oiseau sur le plâtre, le parasol ; les draps qui sèchent derrière
  bed(f, -0.7, 0, 0.14, true, 0.25); f.cyl(0.006, 0.006, 0.34, 4, -0.83, 0, 0.04, WHITE); f.cone(0.15, 0.06, 8, -0.83, 0.32, 0.04, TEAM_A); { const g = f.sub(-0.7, 0.14, 0.25); g.ball(0.016, 0.118, 0.15, 0.015, 0xf2c23a, false, 1.2, 0.9, 0.8); g.box(0.01, 0.006, 0.006, 0.142, 0.15, 0.015, 0xe8762a); }
  for (const x of [-0.92, -0.56]) f.cyl(0.006, 0.006, 0.22, 4, x, 0, -0.78, C.wood); f.tube([-0.92, 0.21, -0.78], [-0.56, 0.21, -0.78], 0.0025, WHITE, false, 3); for (let k = 0; k < 3; k++) f.box(0.09, 0.13, 0.006, -0.85 + k * 0.11, 0.08, -0.78, k === 1 ? SKY : WHITE);
  // les deux plâtrés qui jouent aux échecs dans l'autre jardin ; les bouches d'air du toit
  { const g = f.sub(0.2, 0.14, 0.5); g.box(0.1, 0.008, 0.1, 0, 0.09, 0, CREAM); g.box(0.012, 0.09, 0.012, 0, 0, 0, C.darkwood); for (let k = 0; k < 8; k++) mark(g, -0.0375 + (k % 4) * 0.025, -0.02 + Math.floor(k / 4) * 0.04 + (k % 2) * 0.02 - 0.01, 0.022, 0.018, C.darkwood, 0.0995); for (const [a, b] of [[-0.02, 0.01], [0.015, -0.02], [0.03, 0.025]]) g.cone(0.007, 0.022, 5, a, 0.099, b, a > 0 ? DARK : WHITE);
    for (const s of [-1, 1]) { g.box(0.06, 0.06, 0.06, s * 0.12, 0, 0, C.wood); const n = folk(K, g, s * 0.12, 0, -s * PI / 2, SKY, { y: 0.06, sit: true, legs: s > 0 ? NURSE : SKY, L: [-0.034, 0.105, 0.055], R: s > 0 ? [0.034, 0.105, 0.06] : [0.012, 0.15, 0.03], ...(s > 0 ? { work: { s: 1 as const, amp: 0.2, freq: 0.4 } } : {}) }); n.shell('b', 0.037, 0.018, 0.037, 0, 0.162, 0, NURSE); } }
  for (const [x, z] of [[-0.45, 0.02], [0, -0.45]]) { w.box(0.09, 0.05, 0.07, x, TOP + 0.046, z, CREAM); w.box(0.07, 0.03, 0.004, x, TOP + 0.055, z + 0.036, 0x8a8f88); }
  // la lisière : le mât, les réverbères, la haie, les arbres, le banc du guéri qui fait le malade
  mast(f, -0.92, 0.46, 0.74); lampPost(f, 0.19, 0.44, 0.34, OLIVED); lampPost(f, 0.92, 0.36, 0.34, OLIVED); tree(f, 0.24, -0.82, 0.85);
  f.box(0.46, 0.07, 0.06, 0.62, 0, 0.93, 0x6f9450); flowers(f, 0.62, 0.08, 0.93, 6, 0.4, 7); f.box(0.36, 0.05, 0.06, -0.72, 0, 0.36, 0x6f9450); flowers(f, -0.72, 0.06, 0.36, 5, 0.32, 3);
}
/** De loin : la croix, l'hélicoptère, la file, l'ambulance (le rotor et le brancard, animés, restent affichés) */
function far4(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN[v], w = f.sub(CX, CZ);
  f.box(1.86, 0.006, 0.6, 0, -0.009, 0.66, T.ground); f.box(0.5, 0.006, 0.9, 0.66, -0.009, -0.08, T.ground); f.cyl(0.29, 0.3, 0.012, 10, 0.63, 0, -0.46, 0x6a6e70); mark(f, 0.63, -0.46, 0.26, 0.08, REDC, 0.0135); mark(f, 0.63, -0.46, 0.08, 0.26, REDC, 0.0137);
  w.box(HW * 2, TOP, ARM * 2, 0, 0, 0, T.wall); w.box(ARM * 2, TOP, HW * 2, 0, 0, 0, T.wall); w.add(plan(ARM + 0.022, HW + 0.022, 0.03), 0, TOP, 0, CREAM); w.add(plan(ARM - 0.014, HW - 0.014, 0.016), 0, TOP + 0.03, 0, REDC); w.add(new THREE.ConeGeometry(0.13, 0.1, 4, 1, true).rotateY(PI / 4), 0, TOP + 0.09, 0, 0xffeeb8, true);
  for (const s of [-1, 1]) { w.plate(0.4, 0.24, 0.004, s * 0.42, 0.03, HW + 0.001, 0xffecc4, true); for (const d of [0.27, 0.4, 0.53]) w.plate(0.09, 0.09, 0.006, s * d, 0.03, HW + 0.003, SKY); const g = w.sub(s * HW, 0, (s * PI) / 2); for (const x of [-0.5, -0.34, 0.34, 0.5]) g.plate(0.08, 0.12, 0.004, x, 0.11, 0.001, LIT, true); const h = w.sub(s * ARM, 0, (s * PI) / 2); for (const x of [-0.1, 0.1]) h.plate(0.08, 0.12, 0.004, x, 0.11, 0.001, LIT, true); }
  w.plate(0.15, 0.2, 0.004, 0, 0, ARM + 0.002, LIT, true); w.box(0.36, 0.024, 0.17, 0, 0.224, ARM + 0.08, REDC); w.plate(0.1, 0.1, 0.012, 0, 0.24, ARM, WHITE); cross(w, 0, 0.29, ARM + 0.014, 0.066, REDC, true);
  { const g = f.sub(0.63, -0.46, -0.55), y = 0.8; g.box(0.15, 0.14, 0.24, 0, y + 0.03, -0.02, OLIVE); g.box(0.12, 0.09, 0.06, 0, y + 0.04, 0.13, 0x8ab8d4); g.box(0.03, 0.04, 0.3, 0, y + 0.1, -0.28, OLIVE); g.box(0.01, 0.11, 0.05, 0, y + 0.12, -0.42, OLIVE); for (const s of [-1, 1]) { const h = g.sub(s * 0.076, -0.015, (s * PI) / 2); h.plate(0.085, 0.085, 0.003, 0, y + 0.058, 0, WHITE); cross(h, 0, y + 0.1, 0.004, 0.06, REDC); } }
  for (let k = 0; k < 5; k++) blob(f, 0.34 + k * 0.13, 0.62, 0.05, WHITE); blob(f, 0, 0.62, 0.05, NURSE); f.box(0.18, 0.07, 0.07, 0.13, 0.1, 0.62, 0x9ad8b0); f.box(0.3, 0.06, 0.12, -0.1, 0, 0.84, WHITE); blob(f, -0.34, 0.86, 0.05, OLIVE);
  { const g = f.sub(-0.63, 0.77, PI / 2 + 0.12); g.box(0.17, 0.2, 0.24, 0, 0.03, -0.08, OLIVE); g.box(0.16, 0.14, 0.12, 0, 0.03, 0.1, OLIVE); for (const s of [-1, 1]) { const h = g.sub(s * 0.085, -0.08, (s * PI) / 2); h.plate(0.13, 0.12, 0.004, 0, 0.07, 0, WHITE); cross(h, 0, 0.13, 0.004, 0.09, REDC); } }
  f.box(0.22, 0.09, 0.09, -0.7, 0, 0.14, WHITE); f.cone(0.15, 0.06, 6, -0.83, 0.32, 0.04, TEAM_A); f.box(0.01, 0.34, 0.01, -0.83, 0, 0.04, WHITE); f.box(0.32, 0.13, 0.008, -0.74, 0.08, -0.78, WHITE); f.box(0.012, 0.76, 0.012, -0.92, 0, 0.46, 0xe4e2da); f.box(0.24, 0.14, 0.006, -0.793, 0.61, 0.46, TEAM_FLAG);
  f.box(0.46, 0.08, 0.06, 0.62, 0, 0.93, 0x6f9450); f.box(0.36, 0.06, 0.06, -0.72, 0, 0.36, 0x6f9450); f.box(0.03, 0.14, 0.03, 0.24, 0, -0.82, C.darkwood); f.ball(0.11, 0.24, 0.21, -0.82, LEAF);
}

// ---------- Âge futuriste : le saint-bernard ----------

type Ring = [number, number, number, number, number];
const DOGX = 0.0, DOGZ = -0.17, DOGA = 0.42;
const BODY: Ring[] = [[0, 0.24, -0.66, 0.11, 0.11], [0, 0.27, -0.58, 0.23, 0.21], [0, 0.29, -0.36, 0.285, 0.255], [0, 0.285, -0.06, 0.265, 0.245], [0, 0.31, 0.2, 0.285, 0.275], [0, 0.335, 0.37, 0.24, 0.255], [0, 0.36, 0.46, 0.15, 0.17]];
const HEAD: Ring[] = [[0, 0.83, 0.38, 0.09, 0.09], [0, 0.835, 0.44, 0.16, 0.145], [0, 0.83, 0.56, 0.18, 0.16], [0, 0.8, 0.665, 0.135, 0.12], [0, 0.765, 0.7, 0.105, 0.085], [0, 0.755, 0.85, 0.092, 0.075], [0, 0.755, 0.885, 0.066, 0.05]];
/** Les taches du saint-bernard : la selle sur le dos, le masque autour des yeux, la liste blanche au milieu */
const coat = (T: (typeof TOWN5)[0], brown: number) => (i: number, k: number) => ((i >= 1 && i <= 3 && (k >= 8 || k === 0)) || (i === 2 && (k === 1 || k === 7)) ? brown : T.hull);
const mask = (T: (typeof TOWN5)[0], brown: number) => (i: number, k: number) => (i < 3 && k !== 9 && k !== 4 && k !== 3 && k !== 5 ? brown : T.hull);
/** Le chien de métal : le corps couché, les pattes, le cou et la tête ; ce que montrent la version de près et celle de loin */
function dogBody(d: Lean, T: (typeof TOWN5)[0], brown: number, far = false) {
  const pan = loft(d, BODY, 10, coat(T, brown));
  for (const s of [-1, 1]) {
    d.ball(0.16, s * 0.24, 0.17, -0.42, T.hull, false, 0.62, 1.02, 1.2, far ? 0 : 1); loft(d, [[s * 0.31, 0.055, -0.5, 0.05, 0.05], [s * 0.31, 0.05, -0.3, 0.055, 0.05], [s * 0.31, 0.045, -0.2, 0.062, 0.045]], far ? 4 : 6, () => T.hull);
    loft(d, [[s * 0.19, 0.17, 0.3, 0.085, 0.13], [s * 0.185, 0.085, 0.48, 0.075, 0.08], [s * 0.185, 0.07, 0.7, 0.066, 0.068], [s * 0.185, 0.07, 0.76, 0.085, 0.07], [s * 0.185, 0.055, 0.87, 0.07, 0.052]], far ? 6 : 8, () => T.hull);
  }
  loft(d, [[0, 0.44, 0.24, 0.17, 0.17], [0, 0.6, 0.35, 0.15, 0.17], [0, 0.76, 0.43, 0.13, 0.13]], 8, () => T.hull); loft(d, HEAD, 10, mask(T, brown));
  return pan;
}
/** Le tonnelet : douves, cercles dorés, la croix qui luit */
function keg(d: Lean, y: number, z: number, seg: number) {
  d.add(new THREE.CylinderGeometry(0.082, 0.082, 0.13, seg).rotateZ(PI / 2), 0, y, z, 0xb0743c); for (const s of [-1, 1]) { d.add(new THREE.CylinderGeometry(0.066, 0.082, 0.05, seg).rotateZ(-s * PI / 2), s * 0.09, y, z, 0x9a6230); d.add(new THREE.CylinderGeometry(0.086, 0.086, 0.014, seg, 1, true).rotateZ(PI / 2), s * 0.062, y, z, GOLD); }
  d.add(new THREE.CircleGeometry(0.055, 12), 0, y, z + 0.084, WHITE); cross(d, 0, y, z + 0.086, 0.076, 0xff4a44, 'neon');
}
/** Chiot de métal, vers +z local : un petit tonnelet au cou, un plateau sur le dos */
function pup(f: Lean, x: number, z: number, ry: number, T: (typeof TOWN5)[0], brown: number) {
  const g = f.sub(x, z, ry); g.box(0.06, 0.05, 0.1, 0, 0.035, 0, T.hull); g.box(0.062, 0.022, 0.05, 0, 0.065, -0.01, brown); g.box(0.054, 0.05, 0.05, 0, 0.08, 0.06, T.hull); g.box(0.03, 0.026, 0.026, 0, 0.082, 0.096, T.hull); g.box(0.012, 0.01, 0.006, 0, 0.1, 0.11, DARK);
  for (const s of [-1, 1]) { g.box(0.01, 0.04, 0.026, s * 0.032, 0.082, 0.055, brown); g.plate(0.01, 0.012, 0.003, s * 0.015, 0.108, 0.086, T.neon, 'neon'); for (const u of [-0.035, 0.035]) g.box(0.016, 0.038, 0.016, s * 0.02, 0, u, T.joint); } g.box(0.01, 0.036, 0.01, 0, 0.085, -0.052, brown); g.add(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 6).rotateZ(PI / 2), 0, 0.066, 0.092, 0xb0743c);
  g.box(0.075, 0.006, 0.06, 0, 0.087, -0.015, WHITE); for (const s of [-1, 1]) g.cyl(0.011, 0.009, 0.022, 6, s * 0.02, 0.093, -0.015, [0xe8762a, TEAM_A][s > 0 ? 1 : 0]);
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), T = TOWN5[v], S = still(K), BROWN = [0xa8683c, 0x8a5a44, 0xc08040][v], d = f.sub(DOGX, DOGZ, DOGA);
  // la dalle du devant et sa ligne de lumière, le coussin du chien et son passepoil
  f.box(1.86, 0.006, 0.56, 0, -0.009, 0.67, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.4, T.neon, 'neon'); for (const x of [-0.62, -0.31, 0, 0.31, 0.62]) strip(f, x, 0.67, 0.005, 0.54, dk(T.ground, 0.88));
  d.add(new THREE.CylinderGeometry(0.94, 1, 0.045, 18).scale(0.47, 1, 0.68), 0, 0.02, -0.14, T.paint); d.add(new THREE.CylinderGeometry(1.004, 1.004, 0.008, 18, 1, true).scale(0.47, 1, 0.68), 0, 0.012, -0.14, T.neon, 'neon');
  const pan = dogBody(d, T, BROWN);
  // les salles, dans les flancs : deux rangs de hublots, quelqu'un derrière
  for (const [k, is] of [[0, [1, 2, 3, 4]], [8, [1, 2, 3, 4]]] as [number, number[]][]) for (const i of is) { const q = pan(i, k), [at, n] = scute(d, q, 0.012, 0.7, coat(T, BROWN)(i, k)); boss(d, at, n, 0.052, 10, T.joint); boss(d, at, n, 0.041, 10, (i + k + v) % 4 ? LIT : 0x6a8aa0, (i + k + v) % 4 !== 0, 0.005); }
  for (const k of [1, 7]) for (const i of [2, 3]) { const [at, n] = scute(d, pan(i, k), 0.01, 0.62, coat(T, BROWN)(i, k)); boss(d, at, n, 0.05, 10, T.joint); boss(d, at, n, 0.039, 10, (i + k + v) % 3 ? LIT : 0x6a8aa0, (i + k + v) % 3 !== 0, 0.005); }
  // l'entrée des urgences, dans le poitrail, entre les deux pattes : le tapis lumineux, les griffes
  d.box(0.2, 0.24, 0.1, 0, 0, 0.42, T.hull); d.plate(0.15, 0.19, 0.004, 0, 0, 0.472, 0xffe6b0, true); d.plate(0.17, 0.012, 0.008, 0, 0.198, 0.472, T.neon, 'neon'); for (const s of [-1, 1]) d.plate(0.012, 0.2, 0.008, s * 0.08, 0, 0.472, T.neon, 'neon'); d.box(0.15, 0.006, 0.42, 0, -0.004, 0.68, T.joint); for (let k = 0; k < 4; k++) d.box(0.1, 0.003, 0.014, 0, 0.002, 0.54 + k * 0.09, T.neon, 'neon');
  for (const s of [-1, 1]) { for (const u of [-0.035, 0, 0.035]) d.box(0.007, 0.05, 0.012, s * 0.185 + u, 0.02, 0.868, T.joint); }
  // la figure : la truffe, les yeux doux sous leurs paupières, les oreilles qui tombent ; le collier, la médaille, le tonnelet
  d.ball(0.036, 0, 0.8, 0.885, DARK, false, 1.2, 0.85, 0.8, 1); d.box(0.006, 0.05, 0.01, 0, 0.735, 0.884, T.joint); d.box(0.15, 0.03, 0.12, 0, 0.665, 0.79, dk(T.hull, 0.88));
  for (const s of [-1, 1]) { d.ball(0.04, s * 0.078, 0.86, 0.668, WHITE, false, 1, 1, 0.7, 1); d.add(new THREE.CircleGeometry(0.027, 10), s * 0.082, 0.858, 0.7, T.neon, 'neon', 0, 0, s * 0.3); d.add(new THREE.CircleGeometry(0.013, 8), s * 0.082, 0.854, 0.704, DARK, false, 0, 0, s * 0.3); d.box(0.08, 0.022, 0.05, s * 0.083, 0.885, 0.672, BROWN, false, -s * 0.28); d.add(new THREE.BoxGeometry(0.035, 0.24, 0.13).translate(0, -0.11, 0), s * 0.175, 0.905, 0.5, dk(BROWN, 0.8), false, s * 0.28); }
  d.add(new THREE.TorusGeometry(0.165, 0.024, 5, 12).rotateX(-0.95), 0, 0.555, 0.34, TEAM_A); keg(d, 0.47, 0.56, 10);
  // le grand coup de langue : le soldat décoiffé sur sa caisse, trempé, l'infirmière et sa serviette
  { const pv = d.w(-0.045, 0.67, 0.82), g = d.on((K.swing ?? K.sway)(pv, [Math.cos(d.ry), 0, -Math.sin(d.ry)], 0.16, 0.55), pv); const q = (t: number, w: number, s: number): V3 => [-0.045 - t * 0.02 + s * w, 0.672 - t * 0.27 - (t > 0.8 ? -0.02 : 0), 0.82 + Math.sin(t * 2.2) * 0.085 + t * 0.05];
    const ts: [number, number][] = [[0, 0.034], [0.35, 0.044], [0.7, 0.05], [1, 0.03]]; for (let k = 0; k < 3; k++) { const [a, wa] = ts[k], [b, wb] = ts[k + 1]; facet(g, [q(b, wb, -1), q(b, wb, 1), q(a, wa, 1), q(a, wa, -1)], k % 2 ? 0xec7a84 : 0xe86a76); facet(g, [q(a, wa, -1), q(a, wa, 1), q(b, wb, 1), q(b, wb, -1)], 0xc85460); }
    const x = -0.065, z = 1.0; d.box(0.12, 0.09, 0.1, x, 0, z, C.wood); d.box(0.122, 0.01, 0.102, x, 0.04, z, C.darkwood); const n = trooper(S, d, x, z, PI, { y: 0.09, beret: false, bald: true, L: [-0.08, 0.27, 0.0], R: [0.08, 0.27, 0.0] }); for (let k = 0; k < 5; k++) n.add(new THREE.ConeGeometry(0.008, 0.045, 4).translate(0, 0.02, 0), -0.014 + k * 0.007, 0.262, -0.004, 0x5a3a26, false, 0.5 - k * 0.25); d.add(new THREE.CircleGeometry(0.13, 10).rotateX(-PI / 2).scale(1.2, 1, 0.8), x, -0.0008, z + 0.02, 0x9ad8ee); }
  { const at = d.w(-0.3, 0, 1.02), g = nurse(K, f, at[0], at[2], DOGA + 1.9, { L: [-0.03, 0.14, 0.055], R: [0.03, 0.15, 0.055], work: { s: 1, amp: 0.2, freq: 0.7 } }); g.box(0.09, 0.07, 0.01, 0, 0.09, 0.066, SKY); }
  // la queue, qui remue ; le drone des urgences, posé sur le dos, son blessé et son gros orteil
  { const pv = d.w(0, 0.33, -0.62), g = d.on((K.swing ?? K.sway)(pv, [0, 1, 0], 0.45, 0.9), pv); loft(g, [[0, 0.36, -0.6, 0.05, 0.05], [0, 0.4, -0.7, 0.045, 0.05], [0, 0.47, -0.765, 0.05, 0.055]], 7, () => T.hull); g.ball(0.058, 0, 0.49, -0.775, BROWN); g.tube([0, 0.49, -0.775], [0, 0.6, -0.775], 0.058, BROWN, false, 7); g.ball(0.06, 0, 0.61, -0.77, BROWN); g.tube([0, 0.61, -0.77], [0, 0.69, -0.72], 0.045, T.hull, false, 7); g.ball(0.046, 0, 0.695, -0.715, T.hull); }
  { const y = 0.535, z = -0.19; d.cyl(0.2, 0.22, 0.04, 14, 0, y - 0.02, z, T.joint); d.add(new THREE.RingGeometry(0.16, 0.176, 18).rotateX(-PI / 2), 0, y + 0.0215, z, T.neon, 'neon'); mark(d, 0, z, 0.2, 0.06, WHITE, y + 0.0215); mark(d, 0, z, 0.06, 0.2, WHITE, y + 0.0217);
    const g = d.sub(0, z, 0.9), b = y + 0.09; g.box(0.14, 0.03, 0.27, 0, b, 0, WHITE); for (const s of [-1, 1]) { g.box(0.142, 0.012, 0.03, 0, b + 0.01, s * 0.1, 0xff5a4a, 'neon'); for (const u of [-1, 1]) { g.tube([s * 0.06, b + 0.015, u * 0.1], [s * 0.125, b + 0.03, u * 0.13], 0.007, T.joint, false, 4); g.cyl(0.05, 0.05, 0.008, 10, s * 0.13, b + 0.03, u * 0.135, T.joint); g.add(new THREE.RingGeometry(0.038, 0.05, 10).rotateX(-PI / 2), s * 0.13, b + 0.0385, u * 0.135, T.neon, 'neon'); g.box(0.012, 0.075, 0.012, s * 0.055, y + 0.02, u * 0.07, T.joint); } }
    const h = g.sub(0, 0, PI / 2); lying(h, 0.0, b + 0.03, 0, 0, SKY); h.ball(0.034, 0.115, b + 0.075, 0, NURSE, false, 0.9, 1.15, 0.9, 1); h.box(0.01, 0.024, 0.016, 0.144, b + 0.066, 0, 0xf07a6a); }
  // le drapeau, à côté du coussin
  { const x = -0.8, z = -0.36; f.cyl(0.05, 0.06, 0.02, 8, x, 0, z, T.joint); f.cyl(0.007, 0.009, 0.72, 6, x, 0, z, T.hull); f.ball(0.015, x, 0.73, z, T.neon, 'neon'); f.box(0.24, 0.14, 0.005, x + 0.127, 0.57, z, TEAM_FLAG); }
  // l'écuelle, qui sert de bain aux convalescents ; l'os, qui sert de banc
  { const g = f.sub(-0.58, 0.62); g.cup(0.215, 0.25, 0.1, 16, 0, 0, 0, TEAM_A); g.wall(0.2165, 0.219, 0.012, 16, 0, 0.082, 0, T.neon, 'neon'); g.cyl(0.19, 0.19, 0.004, 16, 0, 0.1, 0, T.joint); const w = g.w(0, 0.107, 0); g.p.water(discWater(0.185, 14), w[0], w[1], w[2], 0x5ac0e0);
    for (const [x, z, a, h] of [[-0.09, -0.05, 0.9, 0x4a3426], [0.08, 0.05, -2.2, 0xd8b060]] as [number, number, number, number][]) { const n = g.sub(x, z, a); n.shell('b', 0.055, 0.035, 0.035, 0, 0.108, 0, 0xe8b894); n.shell('b', 0.032, 0.034, 0.032, 0, 0.143, 0, 0xe8b894); n.shell('b', 0.035, 0.012, 0.035, 0, 0.174, 0, h); n.tube([-0.035, 0.138, 0], [-0.075, 0.125, 0.05], 0.011, 0xe8b894, false, 4); n.tube([0.035, 0.138, 0], [0.06, 0.19, 0.01], 0.011, 0xe8b894, false, 4); n.shell('b', 0.036, 0.008, 0.03, 0, 0.186, 0, WHITE); } g.ball(0.018, 0.02, 0.112, -0.1, 0xf2c83a, false, 1.3, 0.9, 1); g.ball(0.011, 0.036, 0.13, -0.1, 0xf2c83a); K.smoke(-0.58, 0.14, 0.62, 0); }
  { const g = f.sub(-0.2, 0.87, 0.12); g.add(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 7).rotateZ(PI / 2), 0, 0.045, 0, 0xf2ead8); for (const s of [-1, 1]) for (const u of [-1, 1]) g.ball(0.035, s * 0.13, 0.04, u * 0.028, 0xf2ead8); trooper(S, g, -0.05, 0, 0.2, { sit: true, y: 0.07, L: [-0.03, 0.12, 0.05], R: [0.02, 0.17, 0.035] }); }
  pup(f, 0.0, 0.6, -1.1, T, BROWN); pup(f, 0.72, 0.68, 0.5, T, BROWN);
  // la lisière : les bornes, le massif, les arbres
  for (const x of [-0.9, 0.9]) { f.cyl(0.02, 0.026, 0.2, 7, x, 0, 0.46, T.hull); f.wall(0.021, 0.021, 0.03, 7, x, 0.15, 0.46, T.neon, 'neon'); f.ball(0.024, x, 0.2, 0.46, T.joint, false, 1, 0.5, 1); }
  f.box(0.3, 0.05, 0.08, 0.74, 0, 0.92, T.hull); f.box(0.302, 0.008, 0.082, 0.74, 0.034, 0.92, T.neon, 'neon'); for (let k = 0; k < 4; k++) f.ball(0.038, 0.63 + k * 0.073, 0.066, 0.92, [0x6aa85a, 0x7ab868][k % 2], false, 1, 0.8, 1); tree(f, 0.82, -0.72, 0.9, 0x7ab868); tree(f, -0.86, 0.12, 0.7, 0x6aa85a);
}
function far5(q: Parts, v: number) {
  const f = new Lean(q), T = TOWN5[v], BROWN = [0xa8683c, 0x8a5a44, 0xc08040][v], d = f.sub(DOGX, DOGZ, DOGA);
  f.box(1.86, 0.006, 0.56, 0, -0.009, 0.67, T.ground); f.box(1.86, 0.004, 0.012, 0, -0.004, 0.4, T.neon, 'neon'); d.add(new THREE.CylinderGeometry(0.94, 1, 0.045, 10).scale(0.47, 1, 0.68), 0, 0.02, -0.14, T.paint);
  const pan = dogBody(d, T, BROWN, true); for (const k of [1, 7]) for (const i of [2, 3]) { const [at, n] = scute(d, pan(i, k), 0.004, 0.62, T.joint); boss(d, at, n, 0.05, 6, LIT, true, 0.005); }
  d.plate(0.15, 0.2, 0.01, 0, 0, 0.472, 0xffe6b0, true); d.box(0.08, 0.06, 0.03, 0, 0.775, 0.88, DARK); for (const s of [-1, 1]) { d.plate(0.05, 0.05, 0.02, s * 0.08, 0.835, 0.69, T.neon, 'neon'); d.add(new THREE.BoxGeometry(0.035, 0.24, 0.13).translate(0, -0.11, 0), s * 0.175, 0.905, 0.5, dk(BROWN, 0.8), false, s * 0.28); } d.box(0.24, 0.16, 0.16, 0, 0.39, 0.56, 0xb0743c); d.plate(0.1, 0.1, 0.006, 0, 0.42, 0.642, WHITE); cross(d, 0, 0.47, 0.646, 0.076, 0xff4a44, 'neon');
  d.cyl(0.2, 0.22, 0.04, 8, 0, 0.515, -0.19, T.joint); { const g = d.sub(0, -0.19, 0.9); g.box(0.14, 0.05, 0.27, 0, 0.62, 0, WHITE); g.box(0.36, 0.01, 0.36, 0, 0.6, 0, T.neon, 'neon'); }
  f.box(0.014, 0.72, 0.014, -0.8, 0, -0.36, T.hull); f.box(0.24, 0.14, 0.006, -0.673, 0.57, -0.36, TEAM_FLAG);
  f.cyl(0.215, 0.25, 0.1, 10, -0.58, 0, 0.62, TEAM_A); f.cyl(0.18, 0.18, 0.004, 10, -0.58, 0.1, 0.62, 0x5ac0e0); { const a = d.w(-0.065, 0, 1.0); f.box(0.11, 0.09, 0.11, a[0], 0, a[2], C.wood); blob(f, a[0], a[2], 0.14, SUIT); const b = d.w(-0.3, 0, 1.02); blob(f, b[0], b[2], 0.05, NURSE); } blob(f, -0.25, 0.87, 0.07, SUIT);
  for (const [x, z] of [[0, 0.6], [0.72, 0.68]]) f.box(0.07, 0.11, 0.1, x, 0, z, T.hull); f.box(0.3, 0.08, 0.08, 0.74, 0, 0.92, 0x6aa85a); for (const [x, z, s] of [[0.82, -0.72, 0.9], [-0.86, 0.12, 0.7]]) { f.box(0.03, 0.14, 0.03, x, 0, z, C.darkwood); f.ball(0.12 * s, x, 0.24 * s, z, 0x7ab868); }
}

/** L'hôpital militaire, âges 4 et 5, et sa version de loin si le kit la prend */
export function milHospitalModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3;
  if (age >= 5) age5(p, K, vv); else age4(p, K, vv);
  if (K.far) (age >= 5 ? far5 : far4)(K.far(), vv);
}
