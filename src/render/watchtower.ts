import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type ModelKit, type V3, PI } from './frame';
import { Lean, C, IRON, ROPE, H, dk, horse, barrel, blob } from './maquette';
import { folk } from './barber';
import { cobbles, hound, specks } from './police';
import { flames, limb, up } from './fire';
import { dirt, still, tuft } from './health';
import { TEAM_A, TEAM_B, TEAM_FLAG, TEAM_BANNER, TEAM_EMBLEM } from './teamPaint';

/**
 * La tour de garde (1 × 1) façon maquette (chantier des bâtiments détaillés, lot 8a, 24 déc. 2026), âges 1 à 5, de -0,5 à 0,5,
 * porte vers +z. `camp` : la tour de guet du camp de la tête de pont (`frontTower`), la même, avec une tente et de quoi se
 * protéger. À chaque âge, une bête qui prend la garde plus au sérieux que les soldats, ou qui s'en moque.
 * - Antiquité, les oies du Capitole : le légionnaire dort, les oies font la relève et mordent le Gaulois sur son échelle.
 * - Moyen Âge, monter la garde à cheval : le chevalier l'a pris au mot, on hisse son cheval au palan.
 * - Âge industriel, le télégraphe à bras : les pigeons voyageurs, sans travail depuis, se sont posés dessus.
 * - Époque moderne, le poste camouflé en sapin : le bûcheron s'y trompe, et le chien aussi, sur le soldat déguisé en buisson.
 * - Âge futuriste, l'hologramme qui doit faire peur : un vrai chat s'est assis devant le projecteur.
 *
 * Ce qui ne bouge pas : le demi-côté du fût à la hauteur du chemin de ronde (`TOWER_R` de `ramparts.ts`), car les remparts s'y
 * soudent par les côtés ; la place de la sentinelle (`WALK[…].tower`), laissée vide ; la hauteur (barre de vie, tirs)
 */
const WHITE = 0xf4f2ee, LIT = 0xffd890, STEEL = 0xb8bec6, DARK = 0x24262c, WOOD = C.wood, DWOOD = C.darkwood, BEAK = 0xf09a3a;

/** Le côté `k` du fût : le même repère, tourné d'un quart de tour (0 : la façade) */
const side = (f: Lean, k: number) => f.sub(0, 0, (k * PI) / 2);
/** Tronc de pyramide carré, ouvert : demi-côtés `b` en bas, `t` en haut */
function sq(f: Lean, b: number, t: number, h: number, y: number, c: number, glow: Glow = false, x = 0, z = 0) {
  f.add(new THREE.CylinderGeometry(t * Math.SQRT2, b * Math.SQRT2, h, 4, 1, true).rotateY(PI / 4).translate(0, h / 2, 0), x, y, z, c, glow);
}
/** Toit à quatre pans en rangs qui se recouvrent, arêtes en boudin */
function hip(f: Lean, y: number, b: number, h: number, rows: number, c: number, x = 0, z = 0) {
  for (let k = 0; k < rows; k++) sq(f, b * (1 - k / rows) + 0.012, b * (1 - (k + 1) / rows) + 0.003, h / rows, y + (h * k) / rows, dk(c, 0.88 + (k % 2) * 0.1 + H(k, 3) * 0.04), false, x, z);
  for (const s of [-1, 1]) for (const t of [-1, 1]) f.tube([x + s * (b + 0.008), y + 0.006, z + t * (b + 0.008)], [x, y + h + 0.006, z], 0.009, dk(c, 0.72), false, 3);
}
/** Chaînage des quatre angles : blocs longs et courts, une assise sur deux */
function quoins(f: Lean, hw: number, y0: number, y1: number, n: number, c: number, seed: number) {
  const s = (y1 - y0) / n;
  for (let i = 0; i < n; i++) for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const a = (i + (x > 0 ? 1 : 0) + (z > 0 ? 1 : 0)) % 2 ? 0.1 : 0.06, b = 0.16 - a;
    f.shell('tb', a, s - 0.008, b, x * (hw - a / 2 + 0.006), y0 + i * s, z * (hw - b / 2 + 0.006), dk(c, 0.9 + H(i * 4 + x + 2 * z + 5, seed) * 0.16));
  }
}
/** Pierres qui affleurent : partout sur la façade et le dos, au bord des côtés (le rempart s'y raccorde au milieu) */
function stones(f: Lean, hw: number, y0: number, y1: number, n: number, c: number, seed: number) {
  for (const k of [0, 2]) specks(side(f, k), -hw + 0.06, hw - 0.06, y0, y1, hw + 0.001, n, c, seed + k);
  for (const k of [1, 3]) for (const s of [-1, 1]) specks(side(f, k), s < 0 ? -hw + 0.05 : 0.09, s < 0 ? -0.09 : hw - 0.05, y0, y1, hw + 0.001, Math.ceil(n / 3), c, seed + k * 7 + s);
}
/** Le drapeau du joueur, sa hampe et sa boule */
function pennon(f: Lean, x: number, y: number, z: number, h: number, c: number, w = 0.2, ht = 0.11) {
  f.cyl(0.007, 0.01, h, 5, x, y, z, c); f.ball(0.015, x, y + h + 0.008, z, C.gold); f.box(w, ht, 0.005, x + w / 2 + 0.008, y + h - 0.02 - ht, z, TEAM_FLAG);
}
/** Fenêtre sur la face avant du repère : jour (allumé ou non), appui et linteau */
function pane(f: Lean, x: number, y: number, z: number, w: number, h: number, trim: number, lit: number | false = LIT) {
  f.plate(w, h, 0.006, x, y, z, lit || 0x3a3a40, !!lit); f.plate(w + 0.03, 0.014, 0.016, x, y - 0.013, z, trim); f.plate(w + 0.03, 0.018, 0.014, x, y + h, z, trim);
}
/** Porte cintrée et ses jambages de pierre, posée en y, face à z */
function arched(f: Lean, y: number, z: number, w: number, h: number, stone: number, wood: number) {
  const r = w / 2, s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(-r, h - r); for (let k = 1; k < 7; k++) { const a = PI - (k * PI) / 6; s.lineTo(Math.cos(a) * r, h - r + Math.sin(a) * r); } s.lineTo(r, 0);
  f.add(new THREE.ShapeGeometry(s), 0, y, z + 0.004, wood);
  for (const d of [-1, 1]) f.shell('bd', 0.03, h - r, 0.02, d * (r + 0.013), y, z + 0.006, stone);
  for (let k = 0; k < 6; k++) { const a = ((k + 0.5) * PI) / 6; f.shell('bd', w * 0.31, 0.03, 0.02, Math.cos(a) * (r + 0.013), y + h - r + Math.sin(a) * (r + 0.013) - 0.015, z + 0.006, dk(stone, 0.92 + (k % 2) * 0.1), false, a - PI / 2); }
  for (const u of [0.25, 0.62]) f.plate(w * 0.9, 0.01, 0.008, 0, y + h * u, z + 0.004, IRON);
  f.ball(0.008, w * 0.28, y + h * 0.42, z + 0.012, C.gold);
}
/** Oie : elle regarde vers +z local ; `neck` : dressé, tendu en avant ou vers le haut ; `crest` : casquée */
function goose(f: Lean, x: number, y: number, z: number, ry: number, o: { neck?: 'up' | 'out'; crest?: boolean; wings?: boolean; k?: number } = {}) {
  const g = up(f, y).sub(x, z, ry, o.k ?? 1), out = o.neck === 'out', hx: V3 = out ? [0, 0.082, 0.098] : [0, 0.122, 0.048];
  g.ball(0.036, 0, 0.05, 0, WHITE, false, 0.78, 0.74, 1.2); g.add(new THREE.ConeGeometry(0.015, 0.034, 4).rotateX(-1.9), 0, 0.062, -0.048, 0xdcdcd8);
  g.tube([0, 0.058, 0.03], hx, 0.0095, WHITE, false, 4); g.shell('', 0.02, 0.018, 0.026, hx[0], hx[1] - 0.005, hx[2] + 0.006, WHITE); g.shell('d', 0.012, 0.009, 0.022, 0, hx[1] - 0.003, hx[2] + 0.03, BEAK);
  for (const s of [-1, 1]) { g.shell('tb', 0.006, 0.026, 0.006, s * 0.013, 0, 0.002, BEAK); g.shell('b', 0.016, 0.004, 0.022, s * 0.013, 0, 0.01, BEAK); if (o.wings) g.box(0.07, 0.007, 0.042, s * 0.055, 0.075, -0.004, 0xe6e6e2, false, s * 0.55); else g.box(0.007, 0.026, 0.05, s * 0.028, 0.044, -0.006, 0xdcdcd8); }
  if (o.crest) { g.shell('b', 0.026, 0.014, 0.03, 0, hx[1] + 0.012, hx[2] + 0.004, C.gold); g.shell('b', 0.007, 0.022, 0.036, 0, hx[1] + 0.024, hx[2], 0xc83a2c); }
}
/** Pigeon : il regarde vers +z local */
function pigeon(f: Lean, x: number, y: number, z: number, ry: number, c: number, k = 1.5) {
  const g = up(f, y).sub(x, z, ry, k); g.add(new THREE.OctahedronGeometry(0.019, 0).scale(0.8, 0.85, 1.35), 0, 0.019, 0, c); g.shell('b', 0.012, 0.014, 0.013, 0, 0.03, 0.017, dk(c, 0.86)); g.shell('b', 0.004, 0.004, 0.008, 0, 0.034, 0.027, 0xe8b060); g.shell('b', 0.014, 0.004, 0.026, 0, 0.018, -0.028, dk(c, 0.8));
}
/** Sac de sable */
const bag = (f: Lean, x: number, y: number, z: number, ry: number, k: number) => f.shell('b', 0.09, 0.036, 0.052, x, y, z, dk(0xc8b488, 0.86 + H(k, 12) * 0.2), false, 0, ry);

/** Ce qui dit « tour du camp » : la tente du poste au coin arrière, et devant une chicane de pieux ou de sacs */
function campBits(f: Lean, age: number) {
  const g = f.sub(-0.375, -0.375, PI / 4), cloth = age === 2 ? WHITE : age === 3 ? 0xf0e8d4 : age === 4 ? 0x7a8458 : 0xe4ecf2, dark = age === 5 ? 0x5ae0ff : 0x3a3028;
  g.add(new THREE.CylinderGeometry(0.02, 0.115, 0.2, 8, 1, true), 0, 0.1, 0, cloth); g.cone(0.024, 0.03, 6, 0, 0.198, 0, age >= 4 ? cloth : TEAM_A);
  { const d = f.sub(-0.375, -0.375, 0.5); d.add(new THREE.ConeGeometry(0.036, 0.12, 3).rotateX(-0.42), 0, 0.06, 0.092, dark, age === 5 ? 'neon' : false); }
  for (const s of [-1, 1]) {
    if (age === 2) for (let k = 0; k < 4; k++) { const x = s * (0.3 + k * 0.052), z = 0.47 - k * 0.012; f.tube([x, 0, z - 0.05], [x, 0.13 + (k % 2) * 0.02, z + 0.015], 0.012, dk(WOOD, 0.85 + H(k, 9) * 0.2), false, 5); f.add(new THREE.ConeGeometry(0.0125, 0.034, 5), x, 0.146 + (k % 2) * 0.02, z + 0.022, 0xe0c8a0); }
    else if (age === 5) { const b = f.sub(s * 0.385, 0.46, -s * 0.2); b.shell('b', 0.19, 0.03, 0.05, 0, 0, 0, 0x4a5664); b.box(0.17, 0.075, 0.008, 0, 0.032, 0, 0x7ac8f0, 'neon'); }
    else for (let r = 0; r < 3; r++) for (let k = 0; k < 2 + (r < 2 ? 0 : -1); k++) bag(f, s * (0.34 + k * 0.095 + (r % 2) * 0.02), r * 0.034, 0.46, s * -0.15 * k, r * 3 + k + s);
  }
}

function farCamp(f: Lean, age: number) {
  f.wall(0.01, 0.115, 0.21, 6, -0.375, 0, -0.375, age === 2 ? WHITE : age === 3 ? 0xf0e8d4 : age === 4 ? 0x7a8458 : 0xe4ecf2);
  for (const s of [-1, 1]) f.box(0.19, 0.1, 0.05, s * 0.385, 0, 0.455, age === 5 ? 0x7ac8f0 : age === 2 ? WOOD : 0xc8b488, age === 5 ? 'neon' : false, 0, -s * 0.15);
}

// ---------- Antiquité : les oies du Capitole ----------

function age1(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), WALL = [0xeadfc6, 0xe2c08c, 0xdcb09a][v], ROOF = [0xcf7a58, 0xb8604a, 0xd8bc74][v], EDGE = 0xc8bc9e, BASE = 0xab9f86, RED = [0xa84a38, 0x8a4a34, 0x7a5a6a][v];
  for (const [x, z, r] of [[0, 0.4, 0.17], [-0.32, 0.4, 0.13], [0.33, 0.4, 0.13], [0.36, -0.36, 0.1]]) dirt(f, x, z, r);
  // le fût enduit sur son soubassement, le chaînage, le cordon, les fenêtres
  f.shell('b', 0.58, 0.09, 0.58, 0, 0, 0, BASE); f.shell('tb', 0.5, 0.98, 0.5, 0, 0.08, 0, WALL); f.shell('tb', 0.504, 0.13, 0.504, 0, 0.09, 0, RED); quoins(f, 0.25, 0.22, 1.02, 10, EDGE, 1); stones(f, 0.25, 0.26, 0.98, 9, dk(WALL, 0.9), 11);
  f.shell('b', 0.535, 0.022, 0.535, 0, 0.625, 0, EDGE); pane(f, 0, 0.7, 0.252, 0.07, 0.1, EDGE); for (const k of [1, 2, 3]) pane(side(f, k), 0, 0.67, 0.252, 0.034, 0.08, EDGE, k === 2 ? 0x3a3a40 : LIT);
  arched(f, 0.05, 0.262, 0.15, 0.26, EDGE, 0x7a4e34); for (let k = 0; k < 2; k++) f.shell('b', 0.26 - k * 0.04, 0.026, 0.06, 0, k * 0.026, 0.365 - k * 0.045, dk(BASE, 1.08));
  f.add(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 10).rotateX(PI / 2), 0, 0.46, 0.258, TEAM_EMBLEM); f.add(new THREE.TorusGeometry(0.055, 0.007, 3, 10), 0, 0.46, 0.266, C.gold);
  // la galerie de bois sur ses corbeaux, ses croisillons, le grand toit
  for (let k = 0; k < 4; k++) {
    const g = side(f, k); for (const u of [-0.2, 0, 0.2]) { g.shell('b', 0.034, 0.036, 0.13, u, 1.024, 0.3, DWOOD); g.tube([u, 0.94, 0.255], [u, 1.03, 0.345], 0.011, DWOOD, false, 4); }
    g.shell('', 0.74, 0.018, 0.02, 0, 1.2, 0.36, WOOD); g.shell('', 0.72, 0.014, 0.016, 0, 1.094, 0.36, WOOD);
    for (let i = 0; i < 4; i++) { const u = -0.27 + i * 0.18; for (const s of [-1, 1]) g.tube([u - s * 0.075, 1.105, 0.36], [u + s * 0.075, 1.2, 0.36], 0.006, dk(WOOD, 0.9), false, 3); if (i) g.shell('tb', 0.014, 0.1, 0.014, u - 0.09, 1.1, 0.36, DWOOD); }
    g.shell('tb', 0.034, 0.36, 0.034, 0.348, 1.08, 0.348, DWOOD); g.shell('', 0.76, 0.03, 0.03, 0, 1.415, 0.348, DWOOD);
  }
  f.box(0.75, 0.028, 0.75, 0, 1.058, 0, dk(WOOD, 0.86)); for (let i = 0; i < 6; i++) f.plate(0.72, 0.003, 0.004, 0, 1.086, -0.3 + i * 0.12, DWOOD);
  hip(f, 1.43, 0.43, 0.36, 7, ROOF); f.ball(0.026, 0, 1.8, 0, C.gold);
  for (let k = 0; k < 4; k++) { const g = side(f, k); for (let i = -4; i <= 4; i++) { const u = i * 0.094, t = 1 - Math.abs(i) / 4.6; g.tube([u, 1.437, 0.447], [u, 1.437 + 0.36 * t, 0.447 - 0.443 * t], 0.0095, dk(ROOF, 1.08 + (i % 2) * 0.05), false, 3); } } pennon(f, 0, 1.8, 0, 0.4, DWOOD);
  // le feu de veille sous le toit, la torche de signal qui sort de la galerie, la bannière
  f.cyl(0.075, 0.04, 0.06, 8, 0, 1.086, -0.04, IRON); flames(f, 0, 1.14, -0.04, 0.9, 4, 3);
  f.tube([-0.3, 1.13, 0.3], [-0.455, 1.27, 0.455], 0.011, DWOOD, false, 4); f.cup(0.03, 0.016, 0.04, 6, -0.462, 1.262, 0.462, IRON); flames(f, -0.462, 1.298, 0.462, 0.8, 4, 5); K.smoke(...f.w(-0.462, 1.4, 0.462), 1);
  f.shell('bd', 0.15, 0.012, 0.012, -0.15, 1.0, 0.262, DWOOD); f.box(0.12, 0.3, 0.005, -0.15, 0.7, 0.264, TEAM_BANNER); f.plate(0.12, 0.014, 0.006, -0.15, 0.984, 0.266, TEAM_B);
  // le légionnaire qui dort sur sa caisse, son bouclier, son javelot, l'oie couchée dans son casque
  { const x = -0.185, z = 0.325; f.shell('b', 0.07, 0.05, 0.06, x, 0, z, WOOD); const g = folk(K, f, x, z, 0.15, 0xb83a2e, { sit: true, y: 0.05, legs: 0xc89870, L: [-0.02, 0.09, 0.035], R: [0.02, 0.085, 0.035], hair: 0x4a3426 }); g.shell('b', 0.05, 0.045, 0.004, 0, 0.076, 0.02, STEEL); g.shell('b', 0.036, 0.014, 0.02, 0, 0.158, 0.012, 0x4a3426);
    f.add(new THREE.BoxGeometry(0.09, 0.14, 0.01).rotateX(-0.2), -0.285, 0.08, 0.32, TEAM_EMBLEM); f.tube([-0.115, 0, 0.36], [-0.105, 0.4, 0.262], 0.004, WOOD, false, 3); f.add(new THREE.ConeGeometry(0.009, 0.04, 4), -0.105, 0.42, 0.258, STEEL);
    const c = f.sub(-0.4, 0.27); c.cup(0.05, 0.028, 0.04, 8, 0, 0, 0, C.gold); goose(c, 0, 0.0, 0, 0.9, { k: 0.9 }); }
  // la relève : l'oie casquée devant, trois autres au pas derrière elle
  for (let k = 0; k < 4; k++) { const x = 0.08 - k * 0.135, z = 0.452, d = (q: Parts) => goose(f.on(q, [0, 0, 0]), x, 0, z, PI / 2, { crest: !k }); if (K.fan) K.fan(d, f.w(x, 0, z), [1, 0, 0], 0.13, 1.2, (k % 2) * PI, 0.006); else d(p); }
  // le Gaulois sur son échelle, l'oie pendue à sa culotte, celles de la galerie qui l'attendent en haut
  { const x = 0.2; for (const s of [-1, 1]) f.tube([x + s * 0.032, 0, 0.45], [x + s * 0.032, 1.14, 0.385], 0.0075, WOOD, false, 4); for (let i = 1; i < 11; i++) f.shell('bd', 0.064, 0.007, 0.007, x, i * 0.1, 0.45 - i * 0.0057, dk(WOOD, 0.85));
    const h = 0.52, g = folk(K, up(f, h), x, 0.462, PI, 0x6a9a5a, { legs: 0xd8a04a, hair: 0xc8602a, long: true, L: [-0.032, 0.21, 0.035], R: [0.034, 0.17, 0.035], step: 0.022, work: { s: 1, amp: 0.3, freq: 1.7 } }); for (const s of [-1, 1]) { g.box(0.006, 0.05, 0.016, s * 0.024, 0.18, 0, WHITE, false, -s * 0.35); g.shell('tb', 0.0225, 0.012, 0.0245, s * 0.014, 0.03, 0, 0x8a5a2a); } g.shell('b', 0.038, 0.016, 0.038, 0, 0.176, 0, C.gold);
    goose(f, x + 0.012, h - 0.075, 0.468, 2.9, { neck: 'up', wings: true, k: 0.95 }); goose(f, 0.36, 0, 0.37, -0.9, { neck: 'out', wings: true }); }
  goose(f, 0.2, 1.212, 0.345, 0.0, { neck: 'out', wings: true }); goose(f, 0.355, 1.212, 0.1, 1.1, { neck: 'out' }); goose(f, -0.2, 1.212, 0.352, 0.4);
  // derrière : les bûches du signal, la meule de paille, les amphores
  for (const [x, y] of [[0, 0], [0.05, 0], [0.1, 0], [0.025, 0.042], [0.075, 0.042]]) f.sub(-0.4 + x, -0.36).add(new THREE.CylinderGeometry(0.024, 0.024, 0.2, 6).rotateX(PI / 2), 0, y + 0.022, 0, dk(WOOD, 0.8 + H(x * 90, 4) * 0.25));
  f.wall(0.02, 0.1, 0.2, 8, 0.38, 0, -0.38, 0xe0c878); f.cone(0.03, 0.05, 6, 0.38, 0.19, -0.38, 0xc8aa58); tuft(f, 0.46, -0.2, 1); tuft(f, -0.46, 0.12, 2);
}
function far1(q: Parts, v: number) {
  const f = new Lean(q), WALL = [0xeadfc6, 0xe2c08c, 0xdcb09a][v], ROOF = [0xcf7a58, 0xb8604a, 0xd8bc74][v], RED = [0xa84a38, 0x8a4a34, 0x7a5a6a][v];
  f.shell('b', 0.58, 0.09, 0.58, 0, 0, 0, 0xab9f86); f.shell('tb', 0.5, 0.98, 0.5, 0, 0.08, 0, WALL); f.shell('tb', 0.51, 0.13, 0.51, 0, 0.09, 0, RED); f.shell('b', 0.535, 0.022, 0.535, 0, 0.625, 0, 0xc8bc9e);
  f.plate(0.15, 0.24, 0.01, 0, 0.05, 0.27, 0x7a4e34); f.plate(0.07, 0.1, 0.01, 0, 0.7, 0.25, LIT, true); for (const k of [1, 3]) side(f, k).plate(0.04, 0.08, 0.01, 0, 0.67, 0.25, LIT, true);
  f.shell('b', 0.75, 0.05, 0.75, 0, 1.036, 0, DWOOD); for (let k = 0; k < 4; k++) { const g = side(f, k); g.shell('bd', 0.74, 0.03, 0.02, 0, 1.18, 0.36, WOOD); g.shell('tb', 0.034, 0.36, 0.034, 0.348, 1.08, 0.348, DWOOD); } f.box(0.09, 0.12, 0.09, 0, 1.086, -0.04, 0xffb15c, true);
  sq(f, 0.445, 0.2, 0.2, 1.42, ROOF); sq(f, 0.215, 0, 0.18, 1.61, dk(ROOF, 1.06)); f.box(0.016, 0.42, 0.016, 0, 1.78, 0, DWOOD); f.box(0.2, 0.11, 0.005, 0.11, 2.07, 0, TEAM_FLAG);
  f.box(0.12, 0.3, 0.008, -0.15, 0.7, 0.262, TEAM_BANNER); f.box(0.05, 0.08, 0.05, -0.462, 1.29, 0.462, 0xffb15c, true); f.shell('b', 0.07, 1.14, 0.012, 0.2, 0, 0.42, WOOD); blob(f, 0.2, 0.455, 0.58, 0x6a9a5a); blob(f, -0.185, 0.33, 0.05, 0xb83a2e);
  for (const [x, y, z] of [[0.2, 1.2, 0.35], [0.36, 0, 0.37]]) f.shell('b', 0.06, 0.09, 0.05, x, y + 0.02, z, WHITE);
}

// ---------- Moyen Âge : monter la garde à cheval ----------

function age2(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), ST = [0xc2b8a6, 0xd6c8a4, 0xafacaa][v], DS = dk(ST, 0.82), TRIM = 0xe2dac8, ROOF = [0x6f7ea6, 0xb4604a, 0x5f8a78][v], S = still(K);
  cobbles(f, -0.2, 0.2, 0.34, 0.5, 5, 2, 0xb8ae9c, 21); for (const [x, z, r] of [[-0.33, 0.4, 0.13], [0.34, 0.4, 0.13]]) dirt(f, x, z, r);
  // le talus, le fût, le chaînage, la porte dans son avant-corps, l'écu, les fenêtres
  sq(f, 0.335, 0.262, 0.24, 0, DS); f.shell('tb', 0.524, 0.76, 0.524, 0, 0.2, 0, ST); quoins(f, 0.262, 0.25, 0.91, 8, TRIM, 2); stones(f, 0.262, 0.26, 0.88, 11, ST, 31); f.shell('b', 0.545, 0.02, 0.545, 0, 0.235, 0, TRIM);
  f.shell('b', 0.24, 0.32, 0.1, 0, 0, 0.295, ST); f.shell('b', 0.26, 0.022, 0.12, 0, 0.32, 0.295, TRIM); arched(f, 0.01, 0.345, 0.15, 0.25, TRIM, 0x6e4a32);
  f.add(new THREE.BoxGeometry(0.1, 0.12, 0.012), 0, 0.42, 0.268, TEAM_EMBLEM); for (const s of [-1, 1]) { f.tube([s * 0.16, 0.24, 0.27], [s * 0.17, 0.32, 0.33], 0.008, DWOOD, false, 4); f.cup(0.02, 0.01, 0.022, 6, s * 0.17, 0.318, 0.332, IRON); f.box(0.024, 0.04, 0.024, s * 0.17, 0.338, 0.332, 0xffb15c, true); }
  for (const s of [-1, 1]) pane(f, s * 0.17, 0.56, 0.264, 0.045, 0.1, TRIM); for (const k of [1, 2, 3]) pane(side(f, k), 0, 0.74, 0.264, 0.03, 0.09, TRIM, k === 2 ? 0x3a3a40 : LIT);
  // les mâchicoulis et le parapet crénelé, le plancher
  for (let k = 0; k < 4; k++) {
    const g = side(f, k); for (let i = 0; i < 5; i++) { const u = -0.24 + i * 0.12; g.shell('bt', 0.04, 0.05, 0.075, u, 0.925, 0.29, TRIM); g.shell('bt', 0.04, 0.05, 0.035, u, 0.88, 0.275, DS); }
    g.shell('', 0.7, 0.17, 0.045, 0, 0.965, 0.3275, k % 2 ? dk(ST, 0.97) : ST); g.shell('b', 0.71, 0.014, 0.055, 0, 1.0, 0.3275, TRIM);
    for (let i = 0; i < 4; i++) g.shell('b', 0.095, 0.075, 0.045, -0.255 + i * 0.17, 1.135, 0.3275, dk(ST, 0.94 + H(i, k + 5) * 0.14));
  }
  f.box(0.62, 0.02, 0.62, 0, 1.034, 0, 0xc8b490);
  for (const k of [0, 2]) { const g = side(f, k); for (const u of k ? [0, 0.17] : [-0.255, 0.255]) { g.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 10).rotateX(PI / 2), u, 1.075, 0.358, u > 0 ? TEAM_A : TEAM_B); g.add(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 6).rotateX(PI / 2), u, 1.075, 0.362, C.gold); } }
  for (const k of [0, 1, 2, 3]) { const g = side(f, k); for (let i = 0; i < 4; i++) { const u = (i < 2 ? -0.24 : 0.16) + (i % 2) * 0.08, y = 0.05 + (i % 2) * 0.09; if (!k && y > 0.1 && u < 0.1 && u > -0.15) continue; g.add(new THREE.BoxGeometry(0.075, 0.034, 0.012).rotateX(-0.29), u, y, 0.327 - y * 0.304, dk(DS, 0.92 + H(i, k + 40) * 0.24)); } }
  // la poivrière du coin arrière : l'encorbellement, le toit pointu, le drapeau
  { const x = -0.26, z = -0.26; f.add(new THREE.CylinderGeometry(0.115, 0.02, 0.17, 10, 1, true), x, 0.8, z, DS); f.wall(0.115, 0.115, 0.6, 10, x, 0.885, z, ST); f.wall(0.128, 0.128, 0.022, 10, x, 1.2, z, TRIM); f.wall(0.135, 0.12, 0.04, 10, x, 1.45, z, TRIM);
    for (let k = 0; k < 5; k++) { const r0 = 0.155 * (1 - k / 5), r1 = 0.155 * (1 - (k + 1) / 5); f.wall(r1 + 0.003, r0 + 0.01, 0.073, 10, x, 1.485 + k * 0.072, z, dk(ROOF, 0.88 + (k % 2) * 0.12)); }
    for (const a of [0.8, -0.5, 2.1]) { const g = f.sub(x + Math.sin(a) * 0.112, z + Math.cos(a) * 0.112, a); g.plate(0.03, 0.08, 0.006, 0, 1.3, 0.003, LIT, true); g.plate(0.05, 0.012, 0.012, 0, 1.288, 0.003, TRIM); } pennon(f, x, 1.83, z, 0.36, DWOOD, 0.2, 0.11); }
  // le palan : deux montants, la flèche, ses jambes, le treuil et ses deux roues à poignées
  const tip: V3 = [0, 1.55, 0.41];
  for (const s of [-1, 1]) { f.shell('tb', 0.03, 0.42, 0.03, s * 0.07, 1.054, 0.02, DWOOD); f.tube([s * 0.07, 1.07, 0.16], [s * 0.07, 1.36, 0.02], 0.011, WOOD, false, 4); f.shell('b', 0.03, 0.2, 0.04, s * 0.095, 1.054, -0.15, DWOOD); }
  f.box(0.2, 0.03, 0.03, 0, 1.36, 0.02, DWOOD); f.tube([0, 1.2, -0.27], tip, 0.02, WOOD, false, 5); f.tube([0, 1.18, 0.1], [0, 1.42, 0.2], 0.012, DWOOD, false, 4);
  f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.17, 8, 1, true).rotateZ(PI / 2), 0, 1.21, -0.15, ROPE); f.tube([0, 1.245, -0.15], [0, 1.57, 0.395], 0.0045, ROPE, false, 3); f.add(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 8).rotateZ(PI / 2), 0, 1.555, 0.41, IRON);
  for (const s of [-1, 1]) { const g = f.sub(s * 0.125, -0.15, PI / 2); for (let k = 0; k < 4; k++) g.box(0.17, 0.012, 0.01, 0, 1.204, 0, WOOD, false, (k * PI) / 4); }
  // les deux hommes au treuil, qui n'en peuvent plus
  for (const s of [-1, 1]) folk(K, up(f, 1.054), s * 0.2, -0.13, -s * (PI / 2) + 0.1 * s, s < 0 ? 0x6a5a8a : 0x5a7a4a, { legs: 0x5a4a3a, hat: 'cap', hatColor: s < 0 ? 0x8a4a34 : 0x4a5a6a, L: [-0.04, 0.17, 0.055], R: [0.03, 0.12, 0.06], step: 0.02, work: { s: 1, amp: 0.7, freq: 0.9, phase: s } });
  // le cheval dans ses sangles, en housse à nos couleurs, qui se balance au bout de la corde
  { const pv = f.w(...tip), g = f.on(K.sway(pv, [0, 0, 1], 0.1, 0.22), pv), hy = 0.56, k = 1.32, h = up(g, hy).sub(-0.012, 0.41, 0.0, k);
    g.tube([0, hy + 0.44, 0.41], tip, 0.0055, ROPE, false, 4); horse(h, 0xe8e0d2, 0x6a5a4a, 0x8a4a34);
    h.box(0.075, 0.075, 0.062, -0.065, 0.068, 0, TEAM_A); h.box(0.04, 0.07, 0.06, 0.048, 0.072, 0, TEAM_A); for (const [x, w] of [[-0.065, 0.077], [0.048, 0.042]]) h.shell('tb', w, 0.012, 0.064, x, 0.066, 0, TEAM_B);
    for (const x of [-0.05, 0.03]) { h.box(0.018, 0.006, 0.066, x, 0.063, 0, ROPE); for (const s of [-1, 1]) g.tube([x * k - 0.012, hy + 0.09, 0.41 + s * 0.043], [0, hy + 0.44, 0.41], 0.0045, ROPE, false, 3); } h.ball(0.009, 0.145, 0.158, 0.014, DARK); }
  // le chevalier qui guide la manœuvre, l'écuyer et sa carotte au bout d'une perche
  { const g = folk(K, f, -0.27, 0.42, 0.5, STEEL, { legs: 0x9aa2ac, L: [-0.06, 0.2, 0.02], R: [0.055, 0.21, 0.02], work: { s: -1, amp: 0.4, freq: 1.3, axis: [0, 0, 1] } }); g.shell('b', 0.042, 0.042, 0.044, 0, 0.142, 0, STEEL); g.shell('b', 0.03, 0.006, 0.004, 0, 0.162, 0.022, DARK); g.box(0.012, 0.05, 0.03, 0, 0.184, -0.01, 0xd8402e, false, 0.0); g.plate(0.044, 0.06, 0.004, 0, 0.075, 0.019, TEAM_EMBLEM); }
  { folk(S, f, 0.3, 0.43, -0.5, 0xc88a3a, { legs: 0x6a4a5a, hat: 'cone', hatColor: 0x4a7a5a, L: [-0.03, 0.15, 0.05], R: [0.02, 0.19, 0.045] }); f.tube([0.31, 0.08, 0.45], [0.3, 0.67, 0.42], 0.005, WOOD, false, 3); f.tube([0.3, 0.67, 0.42], [0.262, 0.69, 0.415], 0.003, ROPE, false, 3); f.add(new THREE.ConeGeometry(0.014, 0.07, 5).rotateX(PI), 0.258, 0.65, 0.415, 0xf08a2a); f.cone(0.012, 0.022, 4, 0.258, 0.684, 0.415, 0x5a9a3a); }
  // au pied : la selle sur son tréteau, le foin, les tonneaux ; en haut, le brasero et les lances
  f.shell('b', 0.13, 0.08, 0.08, -0.41, 0, 0.29, 0xe0c878, false, 0, 0.4); f.shell('b', 0.1, 0.06, 0.07, -0.42, 0.08, 0.28, 0xd4b868, false, 0, 0.1); barrel(f, 0.42, 0, 0.27, 0.04, 0.1); barrel(f, 0.4, 0, -0.36, 0.045, 0.11);
  f.cyl(0.042, 0.026, 0.05, 7, 0.23, 1.054, -0.24, IRON); flames(f, 0.23, 1.1, -0.24, 0.8, 4, 2); for (let k = 0; k < 3; k++) { f.tube([0.1 + k * 0.03, 1.054, -0.26], [0.09 + k * 0.035, 1.43, -0.305], 0.004, WOOD, false, 3); f.add(new THREE.ConeGeometry(0.009, 0.036, 4), 0.09 + k * 0.035, 1.445, -0.307, STEEL); }
  tuft(f, 0.46, 0.14, 1); tuft(f, -0.45, 0.14, 2); tuft(f, -0.44, -0.4, 3);
}
function far2(q: Parts, v: number) {
  const f = new Lean(q), ST = [0xc2b8a6, 0xd6c8a4, 0xafacaa][v], ROOF = [0x6f7ea6, 0xb4604a, 0x5f8a78][v], TRIM = 0xe2dac8;
  sq(f, 0.335, 0.262, 0.24, 0, dk(ST, 0.82)); f.shell('tb', 0.524, 0.76, 0.524, 0, 0.2, 0, ST); f.shell('b', 0.24, 0.33, 0.1, 0, 0, 0.295, TRIM); f.plate(0.15, 0.24, 0.01, 0, 0.01, 0.345, 0x6e4a32); f.box(0.1, 0.12, 0.01, 0, 0.42, 0.27, TEAM_EMBLEM);
  for (const s of [-1, 1]) { f.plate(0.045, 0.1, 0.01, s * 0.17, 0.56, 0.262, LIT, true); f.box(0.03, 0.05, 0.03, s * 0.17, 0.33, 0.332, 0xffb15c, true); }
  sq(f, 0.262, 0.35, 0.1, 0.87, TRIM); f.shell('b', 0.62, 0.02, 0.62, 0, 1.034, 0, 0xc8b490); for (let k = 0; k < 4; k++) { const g = side(f, k); g.shell('b', 0.7, 0.17, 0.045, 0, 0.965, 0.3275, ST); for (const u of [-0.24, 0, 0.24]) g.shell('bd', 0.11, 0.075, 0.045, u, 1.135, 0.3275, ST); }
  f.wall(0.115, 0.115, 0.65, 6, -0.26, 0.83, -0.26, ST); f.wall(0, 0.165, 0.37, 6, -0.26, 1.475, -0.26, ROOF); f.box(0.016, 0.36, 0.016, -0.26, 1.83, -0.26, DWOOD); f.box(0.2, 0.11, 0.005, -0.15, 2.06, -0.26, TEAM_FLAG);
  f.box(0.17, 0.32, 0.04, 0, 1.054, 0.02, DWOOD); f.tube([0, 1.2, -0.27], [0, 1.55, 0.41], 0.02, WOOD, false, 4);
  blob(f, -0.27, 0.42, 0.06, STEEL); blob(f, 0.3, 0.43, 0.06, 0xc88a3a); for (const s of [-1, 1]) blob(f, s * 0.2, -0.13, 1.1, s < 0 ? 0x6a5a8a : 0x5a7a4a);
}

// ---------- Âge industriel : le télégraphe et les pigeons au chômage ----------

function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), BR = [0xb85a3e, 0xc88a5a, 0x9a5a52][v], STONE = 0xdcd4c2, IR = [0x34404c, 0x2f4a40, 0x4a3438][v], ZINC = 0x90a0ac, ARM = [0x2a2e38, 0x7a2a24, 0x24483c][v];
  cobbles(f, -0.45, 0.45, 0.33, 0.5, 9, 2, 0xb0a89c, 41);
  // le soubassement, le fût de brique à chaînes de pierre, le bandeau, la porte et ses fenêtres cintrées
  f.shell('b', 0.58, 0.12, 0.58, 0, 0, 0, dk(STONE, 0.84)); f.shell('b', 0.545, 0.024, 0.545, 0, 0.12, 0, STONE); f.shell('tb', 0.5, 0.96, 0.5, 0, 0.13, 0, BR); quoins(f, 0.25, 0.145, 1.06, 11, STONE, 3); stones(f, 0.25, 0.17, 1.02, 9, BR, 51);
  for (const y of [0.4, 0.765]) f.shell('b', 0.53, 0.02, 0.53, 0, y, 0, STONE);
  f.shell('b', 0.22, 0.33, 0.05, 0, 0, 0.275, STONE); arched(f, 0.02, 0.302, 0.14, 0.25, dk(STONE, 0.9), IR); f.shell('b', 0.24, 0.02, 0.07, 0, 0, 0.33, dk(STONE, 0.9)); for (const s of [-1, 1]) { f.box(0.026, 0.04, 0.026, s * 0.145, 0.27, 0.285, 0xffe6a0, true); f.cone(0.022, 0.02, 4, s * 0.145, 0.31, 0.285, IR); }
  for (const y of [0.47, 0.83]) for (const s of [-1, 1]) { const x = s * 0.105, l = (y < 0.5) === (s < 0); f.plate(0.075, 0.15, 0.006, x, y, 0.252, l ? 0xffe6a0 : 0x8aa4b4, l); f.add(new THREE.CircleGeometry(0.0375, 6, 0, PI), x, y + 0.15, 0.256, l ? 0xffe6a0 : 0x8aa4b4, l); f.plate(0.007, 0.185, 0.01, x, y, 0.253, WHITE); f.plate(0.075, 0.007, 0.01, x, y + 0.09, 0.253, WHITE); f.plate(0.1, 0.014, 0.018, x, y - 0.012, 0.252, STONE); for (let k = 0; k < 4; k++) { const a = ((k + 0.5) * PI) / 4; f.plate(0.036, 0.018, 0.01, x + Math.cos(a) * 0.047, y + 0.15 + Math.sin(a) * 0.047 - 0.009, 0.252, dk(STONE, 0.94), false, a - PI / 2); } }
  for (const k of [1, 2, 3]) for (const s of [-1, 1]) pane(side(f, k), s * 0.14, 0.2, 0.252, 0.05, 0.12, STONE, k === 2 && s > 0 ? 0x8aa4b4 : 0xffe6a0);
  // l'encorbellement, le balcon de fonte, la chambre vitrée du télégraphiste sous son toit de zinc
  sq(f, 0.25, 0.3, 0.06, 1.07, dk(BR, 0.8)); f.box(0.69, 0.028, 0.69, 0, 1.14, 0, IR);
  for (let k = 0; k < 4; k++) {
    const g = side(f, k); for (const u of [-0.2, 0.2]) g.tube([u, 0.98, 0.252], [u, 1.14, 0.33], 0.009, IR, false, 4); for (const y of [1.215, 1.275]) g.shell('', 0.68, 0.01, 0.01, 0, y, 0.335, IR); for (let i = 0; i < 9; i++) g.wall(0.0045, 0.0045, 0.105, 3, -0.335 + i * 0.084, 1.168, 0.335, IR);
    g.shell('b', 0.35, 0.06, 0.012, 0, 1.168, 0.165, dk(IR, 1.5)); g.plate(0.3, 0.12, 0.006, 0, 1.228, 0.163, 0xffe6a0, true); for (const u of [-0.075, 0.075]) g.plate(0.009, 0.12, 0.01, u, 1.228, 0.164, WHITE); g.plate(0.34, 0.012, 0.014, 0, 1.226, 0.164, WHITE); g.shell('tb', 0.03, 0.2, 0.03, 0.158, 1.168, 0.158, WHITE);
  }
  f.shell('b', 0.42, 0.016, 0.42, 0, 1.36, 0, WHITE); sq(f, 0.225, 0.1, 0.07, 1.375, ZINC); sq(f, 0.103, 0.045, 0.1, 1.445, dk(ZINC, 1.1)); for (const s of [-1, 1]) for (const t of [-1, 1]) f.tube([s * 0.225, 1.378, t * 0.225], [s * 0.1, 1.447, t * 0.1], 0.006, dk(ZINC, 0.75), false, 3);
  // le mât, ses échelons, ses haubans
  f.box(0.04, 0.4, 0.04, 0, 1.5, 0, ARM); for (let k = 0; k < 6; k++) f.shell('bd', 0.1, 0.008, 0.008, 0, 1.56 + k * 0.045, 0.022, ZINC); f.ball(0.024, 0, 1.915, 0, C.gold); for (const s of [-1, 1]) f.tube([s * 0.19, 1.38, -0.19], [0, 1.85, -0.01], 0.003, DARK, false, 3);
  // les grands bras qui basculent, et sept pigeons dessus
  { const pv = f.w(0, 1.8, 0.05), g = f.on(K.sway(pv, [0, 0, 1], 0.32, 0.11), pv), z = 0.05; g.box(0.68, 0.05, 0.022, 0, 1.775, z, ARM); for (let k = 0; k < 7; k++) g.plate(0.07, 0.006, 0.005, -0.27 + k * 0.09, 1.798, z + 0.011, dk(ARM, 1.9)); g.add(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 8).rotateX(PI / 2), 0, 1.8, z + 0.006, C.gold);
    for (const s of [-1, 1]) { const b = up(g, 1.8).sub(s * 0.33, z + 0.024), a = s < 0 ? 0.35 : PI - 0.75; b.add(new THREE.BoxGeometry(0.044, 0.2, 0.018).translate(0, 0.085, 0).rotateZ(a), 0, 0, 0, ARM); b.add(new THREE.BoxGeometry(0.046, 0.045, 0.02).translate(0, 0.165, 0).rotateZ(a), 0, 0, 0, 0xf2c23a); b.add(new THREE.CylinderGeometry(0.018, 0.018, 0.026, 6).rotateX(PI / 2), 0, 0, 0, C.gold); }
    for (const [x, ry, c] of [[-0.25, 0.3, WHITE], [-0.165, -0.4, 0xa8b0c0], [-0.09, 0.1, WHITE], [0.075, 0.5, 0x8a94a8], [0.15, -0.2, WHITE], [0.215, 0.15, 0xc8b49a]]) pigeon(g, x, 1.825, z, ry, c, 1.75); }
  pigeon(f, 0, 1.925, 0, 0.3, WHITE, 1.7);
  // sur le balcon : l'officier et sa longue-vue, qui lit n'importe quoi ; le projecteur ; notre drapeau
  { const g = folk(K, up(f, 1.168), 0.24, 0.265, 0.5, TEAM_A, { legs: 0x3a3a48, hat: 'cap', hatColor: DARK, L: [-0.02, 0.17, 0.05], R: [0.016, 0.165, 0.075] }); limb(g, [0.0, 0.165, 0.03], [0.0, 0.185, 0.14], 0.008, 0.013, C.gold, 6); }
  f.cyl(0.014, 0.022, 0.1, 6, -0.26, 1.168, 0.26, IR); limb(f, [-0.23, 1.29, 0.23], [-0.305, 1.275, 0.305], 0.045, 0.062, IR, 9); f.add(new THREE.CircleGeometry(0.056, 9).rotateX(0.15).rotateY(-PI / 4), -0.302, 1.276, 0.302, 0xfff1c9, true); f.add(new THREE.CircleGeometry(0.045, 9).rotateY(PI * 0.75), -0.23, 1.29, 0.23, IR);
  pennon(f, 0.335, 1.168, -0.335, 0.66, IR, 0.16, 0.1);
  pigeon(f, -0.05, 1.28, 0.335, 0.2, WHITE, 1.5); pigeon(f, 0.335, 1.28, 0.05, 1.8, 0xa8b0c0, 1.5); pigeon(f, 0.335, 1.28, -0.06, 1.4, WHITE, 1.5); pigeon(f, -0.335, 1.28, -0.1, -1.3, 0x8a94a8, 1.5); pigeon(f, -0.13, 0.4, 0.29, 0.5, WHITE, 1.3);
  for (const [u, t, k] of [[-0.1, 0.4, 0], [0.06, 0.75, 0], [0.13, 0.25, 0], [0.02, 0.5, 1], [-0.12, 0.2, 1], [0.05, 0.4, 2], [-0.08, 0.7, 3]]) side(f, k).add(new THREE.BoxGeometry(0.018, 0.004, 0.034).rotateX(0.51), u, 1.38 + 0.07 * t, 0.228 - 0.125 * t, WHITE);
  // en bas : le commis qui chasse les pigeons au balai, un pigeon sur la tête ; les cages ouvertes, à louer
  { const g = folk(K, f, -0.27, 0.42, 2.9, 0x4a6a8a, { legs: 0x3a3a48, apron: 0xd8ccb0, bald: true, beard: [0x6a4a30, 0.014, 0.04], L: [-0.03, 0.19, 0.03], R: [0.036, 0.2, 0.02], work: { s: 1, amp: 0.45, freq: 1.5, axis: [0, 0, 1], tool: (h, m) => { h.tube([m[0] - 0.01, m[1] - 0.1, m[2]], [m[0] + 0.03, m[1] + 0.2, m[2]], 0.005, WOOD, false, 3); h.add(new THREE.ConeGeometry(0.03, 0.08, 5).rotateZ(PI - 0.13), m[0] + 0.034, m[1] + 0.23, m[2], 0xe0c070); } } }); pigeon(g, 0, 0.178, 0, 0.4, WHITE, 1.4); }
  { const g = f.sub(0.33, 0.4, -0.35); for (const [x, y] of [[-0.055, 0], [0.055, 0], [0, 0.085]]) { g.shell('b', 0.1, 0.012, 0.08, x, y + 0.07, 0, WOOD); g.shell('b', 0.1, 0.01, 0.08, x, y, 0, WOOD); g.shell('tbf', 0.1, 0.06, 0.08, x, y + 0.01, 0, dk(WOOD, 0.7)); for (let i = 0; i < 4; i++) g.shell('tbd', 0.006, 0.06, 0.006, x - 0.042 + i * 0.028, y + 0.01, 0.038, i === 3 && y ? WOOD : 0xd8c090); } g.box(0.05, 0.06, 0.005, 0.075, 0.095, 0.05, 0xd8c090, false, 0, 0.9); pigeon(g, 0.02, 0.165, 0.0, 0.2, 0xa8b0c0, 1.5); }
  pigeon(f, 0.13, 0, 0.44, -0.8, WHITE, 1.4); pigeon(f, -0.12, 0, 0.46, 1.1, 0x8a94a8, 1.4); pigeon(f, 0.03, 0.02, 0.4, 2.4, WHITE, 1.3);
  // derrière : le tas de charbon, le baril
  for (let k = 0; k < 5; k++) f.add(new THREE.OctahedronGeometry(0.03 + H(k, 6) * 0.015, 0), -0.38 + (k % 3) * 0.045, 0.018 + (k > 2 ? 0.025 : 0), -0.38 + (k % 2) * 0.05, 0x2c2c32, false, 0.4, 0, k); barrel(f, 0.38, 0, -0.38, 0.045, 0.1, 0x6a5a48); tuft(f, 0.46, -0.26, 1); tuft(f, -0.46, -0.24, 2);
}
function far3(q: Parts, v: number) {
  const f = new Lean(q), BR = [0xb85a3e, 0xc88a5a, 0x9a5a52][v], STONE = 0xdcd4c2, IR = [0x34404c, 0x2f4a40, 0x4a3438][v], ARM = [0x2a2e38, 0x7a2a24, 0x24483c][v];
  f.shell('b', 0.58, 0.13, 0.58, 0, 0, 0, dk(STONE, 0.84)); f.shell('tb', 0.5, 1.0, 0.5, 0, 0.13, 0, BR); for (const s of [-1, 1]) for (const t of [-1, 1]) f.shell('tb', 0.07, 0.94, 0.07, s * 0.221, 0.13, t * 0.221, STONE); for (const y of [0.4, 0.765]) f.shell('b', 0.53, 0.02, 0.53, 0, y, 0, STONE);
  f.shell('b', 0.22, 0.33, 0.05, 0, 0, 0.275, STONE); f.plate(0.13, 0.23, 0.01, 0, 0.02, 0.3, IR); for (const y of [0.47, 0.83]) for (const s of [-1, 1]) f.plate(0.08, 0.18, 0.01, s * 0.105, y, 0.25, (y < 0.5) === (s < 0) ? 0xffe6a0 : 0x8aa4b4, (y < 0.5) === (s < 0));
  f.shell('', 0.69, 0.03, 0.69, 0, 1.14, 0, IR); for (let k = 0; k < 4; k++) { const g = side(f, k); g.shell('b', 0.68, 0.02, 0.01, 0, 1.25, 0.335, IR); g.shell('tb', 0.014, 0.1, 0.014, 0.335, 1.168, 0.335, IR); g.plate(0.3, 0.12, 0.01, 0, 1.228, 0.165, 0xffe6a0, true); }
  f.shell('b', 0.34, 0.19, 0.34, 0, 1.168, 0, WHITE); sq(f, 0.225, 0.045, 0.18, 1.36, 0x90a0ac); f.box(0.04, 0.4, 0.04, 0, 1.5, 0, ARM);
  f.box(0.1, 0.1, 0.09, -0.27, 1.23, 0.27, 0xfff1c9, true); f.box(0.014, 0.66, 0.014, 0.335, 1.168, -0.335, IR); f.box(0.16, 0.1, 0.005, 0.42, 1.71, -0.335, TEAM_FLAG); blob(f, 0.24, 0.265, 1.22, TEAM_A); blob(f, -0.27, 0.42, 0.06, 0x4a6a8a); f.box(0.18, 0.15, 0.08, 0.33, 0, 0.4, WOOD);
}

// ---------- Époque moderne : le poste déguisé en sapin ----------

/** Étage de branches : une jupe dentelée à `n` pointes, en teintes de camouflage, et son dessous sombre */
function tier(f: Lean, y0: number, y1: number, r0: number, r1: number, n: number, cols: number[], seed: number) {
  const m = n * 2, pt = (i: number): V3 => { const a = (i / m) * PI * 2 + seed, r = r0 * (i % 2 ? 0.8 : 1); return [Math.sin(a) * r, y0 + (i % 2 ? 0.035 : 0), Math.cos(a) * r]; }, top = (i: number): V3 => { const a = (i / m) * PI * 2 + seed; return [Math.sin(a) * r1, y1, Math.cos(a) * r1]; };
  const by = new Map<number, number[]>(), put = (c: number, ...q: V3[]) => { if (!by.has(c)) by.set(c, []); by.get(c)!.push(...q.flat()); };
  for (let i = 0; i < m; i++) { const c = cols[Math.floor(H((i >> 1) + seed * 10, seed * 7 + 2) * cols.length)]; put(c, pt(i), pt(i + 1), top(i + 1)); if (r1 > 0.005) put(c, pt(i), top(i + 1), top(i)); put(-1, pt(i + 1), pt(i), [0, y0 + 0.07, 0]); }
  for (const [c, a] of by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); f.add(g, 0, 0, 0, c < 0 ? dk(cols[0], 0.5) : c); }
}
const FIR = [[0x4f7f4a, 0x628f52, 0x3f6a42, 0x7a8a4e], [0x4a7f78, 0x5f948a, 0x3c6a66, 0x86a08e], [0x7f8a48, 0x95985a, 0x66743e, 0xa88f56]];
const TIERS: [number, number, number, number, number][] = [[0.79, 1.03, 0.475, 0.2, 9], [1.225, 1.44, 0.375, 0.16, 8], [1.395, 1.6, 0.29, 0.09, 7], [1.555, 1.75, 0.195, 0.02, 6]];
/** Étoile à cinq branches, debout, face à z, des deux côtés */
function star(f: Lean, y: number, r: number, d: number, c: number, glow: Glow) {
  const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k * PI) / 5, q = k % 2 ? r * 0.45 : r; if (k) s.lineTo(Math.sin(a) * q, Math.cos(a) * q); else s.moveTo(0, r); }
  f.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), 0, y, 0, c, glow);
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), CONC = 0xc2c0b8, CD = 0x9a9c9c, GREEN = FIR[v], BARK = 0x7a5a40, OLIVE = 0x66704a, OD = 0x454e34;
  cobbles(f, -0.14, 0.14, 0.34, 0.5, 4, 2, 0xb4b2aa, 61); for (const [x, z, r] of [[-0.34, 0.38, 0.13], [0.34, 0.4, 0.14], [0.36, -0.36, 0.1], [-0.36, -0.36, 0.1]]) dirt(f, x, z, r, 0xb89a70);
  // le blockhaus, ses créneaux de tir, sa porte blindée ; dessus, le faux tronc
  f.shell('b', 0.54, 0.33, 0.54, 0, 0, 0, CONC); f.shell('b', 0.58, 0.03, 0.58, 0, 0.328, 0, CD); for (let k = 0; k < 4; k++) { const g = side(f, k); for (const y of [0.11, 0.22]) g.plate(0.54, 0.005, 0.003, 0, y, 0.27, CD); for (const s of [-1, 1]) { g.plate(0.11, 0.045, 0.006, s * 0.165, 0.2, 0.27, DARK); g.plate(0.13, 0.014, 0.024, s * 0.165, 0.245, 0.27, CD); } }
  f.shell('b', 0.17, 0.25, 0.02, 0, 0, 0.275, CD); f.plate(0.12, 0.21, 0.01, 0, 0.01, 0.286, OD); f.plate(0.05, 0.06, 0.006, 0, 0.11, 0.292, TEAM_EMBLEM); f.shell('b', 0.24, 0.02, 0.12, 0, 0.255, 0.32, CD); f.plate(0.08, 0.012, 0.01, 0, 0.243, 0.376, 0xfff1c9, true);
  f.shell('tb', 0.3, 0.72, 0.3, 0, 0.35, 0, BARK); for (let k = 0; k < 4; k++) { const g = side(f, k); for (let i = 0; i < 7; i++) { const u = -0.125 + i * 0.042, y = 0.36 + H(i, k + 3) * 0.16; if (k % 2 && Math.abs(u) < 0.09) continue; g.plate(0.018, 0.2 + H(i, k + 7) * 0.24, 0.012, u, y, 0.15, dk(BARK, 0.72 + H(i, k) * 0.55)); } }
  const root = (q: V3[]) => { for (let i = 0; i < q.length - 1; i++) limb(f, q[i], q[i + 1], 0.034 + i * 0.006 - (i > 1 ? 0.014 : 0), 0.04 - (i > 1 ? 0.026 : 0), dk(BARK, 0.88 + (i % 2) * 0.1), 6); for (const c of q.slice(1, -1)) f.ball(0.04, c[0], c[1], c[2], dk(BARK, 0.92), false, 1, 1, 1, 0); };
  root([[0.09, 0.5, 0.13], [0.165, 0.37, 0.285], [0.255, 0.17, 0.355], [0.345, 0, 0.4]]); root([[-0.1, 0.56, 0.12], [-0.23, 0.37, 0.25], [-0.31, 0.2, 0.3], [-0.45, 0, 0.27]]); root([[0.12, 0.54, -0.1], [0.25, 0.37, -0.24], [0.31, 0.18, -0.3], [0.4, 0, -0.42]]); root([[-0.1, 0.5, -0.12], [-0.2, 0.37, -0.28], [-0.27, 0.16, -0.33], [-0.32, 0, -0.45]]);
  // la cabine vitrée entre deux étages de branches, les guetteurs, les jumelles
  f.shell('b', 0.5, 0.03, 0.5, 0, 1.0, 0, OD); for (let k = 0; k < 4; k++) { const g = side(f, k); g.plate(0.44, 0.16, 0.006, 0, 1.05, 0.232, 0xffe8b0, true); for (const u of [-0.22, -0.075, 0.075, 0.22]) g.shell('tbd', 0.014, 0.2, 0.014, u, 1.03, 0.236, OD); g.plate(0.47, 0.024, 0.014, 0, 1.03, 0.236, OD); }
  f.shell('b', 0.52, 0.03, 0.52, 0, 1.21, 0, OD); for (const [k, u] of [[0, -0.15], [1, 0], [2, 0.15], [3, 0]]) { const g = side(f, k); g.plate(0.05, 0.07, 0.006, u, 1.056, 0.236, OLIVE); g.plate(0.04, 0.04, 0.008, u, 1.125, 0.236, 0xe8b894); g.shell('b', 0.05, 0.026, 0.012, u, 1.158, 0.238, OD); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.011, 0.014, 0.03, 6).rotateX(PI / 2), u + s * 0.013, 1.138, 0.254, DARK); }
  // les branches de tôle peinte, les feux de position qui font boules de Noël, le radar pour étoile
  TIERS.forEach(([y0, y1, r0, r1, n], i) => { tier(f, y0, y1, r0, r1, n, GREEN, i + 1); tier(f, y0 + (y1 - y0) * 0.34, y1 + 0.004, r1 + (r0 - r1) * 0.86, r1 * 0.96, n + 1, GREEN.map((c) => dk(c, 1.14)), i + 1.35); for (let k = 0; k < n; k++) { if ((k + i) % 2 && i < 2) continue; const a = (k / n) * PI * 2 + i + 1; f.add(new THREE.OctahedronGeometry(0.02, 0), Math.sin(a) * r0 * 0.985, y0 - 0.012, Math.cos(a) * r0 * 0.985, [0xff4a3a, 0xffc23a, 0x5ad0ff, 0xff4a3a][(k + i) % 4], 'neon'); } });
  f.cyl(0.011, 0.014, 0.09, 6, 0, 1.73, 0, OD); { const pv = f.w(0, 1.87, 0), g = f.on(K.turn(pv, [0, 1, 0], 0.22), pv); star(g, 1.895, 0.1, 0.024, 0xf2c23a, false); star(g, 1.895, 0.06, 0.03, 0xffe890, true); g.box(0.03, 0.03, 0.03, 0, 1.795, 0, OD); }
  // le bûcheron, qui a trouvé son sapin : il attaque déjà une racine ; la sentinelle qui proteste
  { const g = folk(K, f, 0.43, 0.415, -2.0, 0xc83a30, { legs: 0x3a4a6a, hat: 'cap', hatColor: 0x2f5a3a, beard: [0x8a5030, 0.035, 0.036], L: [-0.012, 0.14, 0.055], R: [0.03, 0.17, 0.05], step: 0.024, work: { s: 1, amp: 0.55, freq: 1.0, tool: (h, m) => { h.tube([m[0], m[1] - 0.05, m[2] - 0.015], [m[0] - 0.004, m[1] + 0.1, m[2] + 0.05], 0.0055, WOOD, false, 4); h.box(0.012, 0.03, 0.045, m[0] - 0.004, m[1] + 0.085, m[2] + 0.062, STEEL); } } }); for (const y of [0.088, 0.118]) g.shell('tb', 0.0565, 0.008, 0.0365, 0, y, 0, 0x3a2024); for (const [x, z] of [[0.3, 0.42], [0.27, 0.36], [0.36, 0.45], [0.33, 0.47]]) f.box(0.022, 0.006, 0.014, x, 0, z, 0xe8c898, false, 0, x * 30); f.box(0.05, 0.035, 0.03, 0.318, 0.065, 0.405, 0xf0d4a4, false, -0.6, -0.3); }
  { folk(K, f, 0.13, 0.42, 1.3, OLIVE, { legs: OD, hat: 'helmet', hatColor: OD, L: [-0.05, 0.2, 0.03], R: [0.05, 0.2, 0.03], work: { s: -1, amp: 0.5, freq: 2.2, axis: [0, 0, 1] } }); }
  // le soldat déguisé en buisson, immobile, et le chien qui lève la patte dessus ; son maître est loin
  { const x = -0.35, z = 0.36, g = f.sub(x, z, 0.5); for (const s of [-1, 1]) g.shell('tb', 0.022, 0.05, 0.024, s * 0.02, 0, 0, OD); for (const [dx, y, dz, r, c] of [[0, 0.1, 0, 0.066, 0], [0.036, 0.075, 0.015, 0.045, 1], [-0.038, 0.08, -0.005, 0.046, 2], [0.0, 0.158, 0, 0.042, 1]]) g.ball(r, dx, y, dz, GREEN[c]); g.shell('d', 0.05, 0.018, 0.02, 0, 0.13, 0.055, 0xe8b894); for (const s of [-1, 1]) g.box(0.009, 0.009, 0.006, s * 0.012, 0.135, 0.066, DARK); g.tube([0.05, 0.1, 0.03], [0.075, 0.24, 0.02], 0.006, DARK, false, 4); g.ball(0.018, -0.01, 0.2, 0.0, 0xd84a3a);
    const d = f.sub(-0.24, 0.45, -2.75); hound(d, 0, 0, 0, 0xc88a4a); d.box(0.01, 0.034, 0.03, -0.034, 0.03, 0.022, 0xc88a4a, false, 0, 0); }
  // le drapeau, les sacs de sable, les caisses
  pennon(f, -0.455, 0, 0.17, 0.66, 0xdcdcd4, 0.17, 0.1); f.cup(0.03, 0.036, 0.03, 6, -0.455, 0, 0.17, CD); for (let k = 0; k < 5; k++) bag(f, -0.4 + (k % 3) * 0.092 + (k > 2 ? 0.046 : 0), k > 2 ? 0.034 : 0, -0.42, (k % 2) * 0.1, k); for (const s of [-1, 1]) f.shell('d', 0.01, 0.66, 0.01, s * 0.04, 0.36, -0.17, STEEL); for (let k = 0; k < 9; k++) f.shell('', 0.08, 0.008, 0.008, 0, 0.4 + k * 0.066, -0.17, STEEL);
  for (const [x, y, z, w, ry, c] of [[0.43, 0, 0.14, 0.1, 0.2, OLIVE], [0.425, 0.066, 0.145, 0.07, -0.3, OD], [0.4, 0, -0.2, 0.085, 0.5, OLIVE]] as number[][]) { const g = up(f, y).sub(x, z, ry); g.shell('b', w, 0.064, w * 0.8, 0, 0, 0, c); g.shell('b', w + 0.004, 0.067, 0.014, 0, 0, 0, TEAM_A); g.shell('b', 0.014, 0.067, w * 0.8 + 0.004, 0, 0, 0, TEAM_A); for (const s of [-1, 1]) g.box(0.026, 0.014, 0.012, s * 0.014, 0.066, 0, TEAM_A, false, s * 0.4); } tuft(f, 0.46, 0.18, 1); tuft(f, 0.45, -0.22, 2); tuft(f, -0.45, -0.2, 3);
}
function far4(q: Parts, v: number) {
  const f = new Lean(q), GREEN = FIR[v], BARK = 0x7a5a40, OD = 0x454e34;
  f.shell('b', 0.56, 0.35, 0.56, 0, 0, 0, 0xc2c0b8); f.plate(0.12, 0.21, 0.01, 0, 0.01, 0.282, OD); f.shell('b', 0.24, 0.02, 0.12, 0, 0.255, 0.32, 0x9a9c9c); for (const k of [0, 1, 3]) for (const s of [-1, 1]) side(f, k).plate(0.11, 0.05, 0.006, s * 0.165, 0.2, 0.28, DARK);
  f.shell('tb', 0.3, 0.7, 0.3, 0, 0.35, 0, BARK); for (const s of [-1, 1]) for (const t of [-1, 1]) limb(f, [s * 0.2, 0.38, t * 0.26], [s * 0.38, 0, t * 0.4], 0.045, 0.025, BARK, 3); f.shell('b', 0.5, 0.23, 0.5, 0, 1.0, 0, OD); for (let k = 0; k < 4; k++) side(f, k).plate(0.43, 0.15, 0.006, 0, 1.055, 0.25, 0xffe8b0, true);
  TIERS.forEach(([y0, y1, r0, r1], i) => { f.wall(r1, r0 * 0.93, y1 - y0, 7, 0, y0, 0, GREEN[i % 3]); for (let k = 0; k < 4; k++) { const a = k * 1.57 + i; f.shell('tb', 0.03, 0.03, 0.03, Math.sin(a) * r0 * 0.92, y0 - 0.01, Math.cos(a) * r0 * 0.92, [0xff4a3a, 0xffc23a, 0x5ad0ff][(k + i) % 3], 'neon'); } });
  f.box(0.014, 0.66, 0.014, -0.455, 0, 0.17, 0xdcdcd4); f.box(0.17, 0.1, 0.005, -0.362, 0.54, 0.17, TEAM_FLAG); f.ball(0.075, -0.35, 0.1, 0.36, GREEN[0]); blob(f, 0.43, 0.415, 0.06, 0xc83a30); blob(f, 0.13, 0.42, 0.06, 0x66704a);
}

// ---------- Âge futuriste : l'hologramme et le chat ----------

/** Tranche de lumière : ellipse sans son dessous, au centre (x, z) */
function slice(f: Lean, x: number, y: number, z: number, rx: number, rz: number, h: number, n: number, c: number) {
  const g = new THREE.CylinderGeometry(1, 1, h, n), ix = Array.from(g.index!.array); g.setIndex(ix.slice(0, ix.length - n * 3)); f.add(g.scale(rx, 1, rz), x, y, z, c, 'neon');
}
/** Contour du chat assis, de bas en haut (part de sa hauteur) : milieu en z, demi-largeur, demi-profondeur */
const CAT_BODY: [number, number, number][] = [[0, 0.17, 0.185], [0.002, 0.178, 0.19], [0.004, 0.176, 0.182], [0.008, 0.168, 0.17], [0.014, 0.155, 0.153], [0.02, 0.14, 0.136], [0.027, 0.124, 0.12], [0.034, 0.108, 0.104], [0.04, 0.094, 0.09]];
const CAT_HEAD: [number, number, number][] = [[0.07, 0.075, 0.07], [0.068, 0.115, 0.098], [0.065, 0.134, 0.11], [0.062, 0.138, 0.112], [0.058, 0.126, 0.104], [0.054, 0.1, 0.084]];
const BLUE = [0x46d6ff, 0xff7ad0, 0xffb648], PALE = [0xa8f0ff, 0xffc4ec, 0xffe2a8];
/** Le chat géant, corps et queue : `n` pans, une tranche sur `step` */
function catBody(f: Lean, y: number, n: number, step: number, v: number) {
  const d = 0.034 * step; for (let i = 0; i < CAT_BODY.length; i += step) { const [z, rx, rz] = CAT_BODY[i]; slice(f, 0, y + 0.012 + i * 0.034, z - 0.02, rx, rz, d * 0.62, n, i % (2 * step) ? PALE[v] : BLUE[v]); }
  for (const s of [-1, 1]) slice(f, s * 0.055, y + 0.014, 0.17, 0.042, 0.05, 0.03, 6, PALE[v]);
}
function catHead(g: Lean, y: number, n: number, step: number, v: number) {
  for (let i = 0; i < CAT_HEAD.length; i += step) { const [z, rx, rz] = CAT_HEAD[i]; slice(g, 0, y + 0.31 + i * 0.034, z - 0.02, rx, rz, 0.034 * step * 0.62, n, i % (2 * step) ? PALE[v] : BLUE[v]); }
  for (const s of [-1, 1]) { const y0 = y + 0.31 + 6 * 0.034; g.add(new THREE.ConeGeometry(0.052, 0.1, 4).scale(1, 1, 0.55), s * 0.078, y0 + 0.03, 0.03, BLUE[v], 'neon', -s * 0.2); g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.014, 6).rotateX(PI / 2).scale(0.8, 1.15, 1), s * 0.056, y + 0.4, 0.142, 0xf4ff7a, 'neon'); g.box(0.013, 0.05, 0.008, s * 0.056, y + 0.375, 0.149, 0x14202c); }
  g.add(new THREE.ConeGeometry(0.016, 0.022, 3).rotateZ(PI), 0, y + 0.355, 0.16, 0xff6a8a, 'neon');
}
/** Le vrai chat, assis, tourné vers +z local */
function kitty(f: Lean, x: number, y: number, z: number, ry: number, c: number, k = 1) {
  const g = up(f, y).sub(x, z, ry, k); g.wall(0.014, 0.027, 0.05, 6, 0, 0, 0, c); g.ball(0.022, 0, 0.066, 0.008, c, false, 1.05, 0.9, 0.95); for (const s of [-1, 1]) { g.cone(0.008, 0.018, 3, s * 0.012, 0.079, 0.006, c); g.shell('b', 0.01, 0.01, 0.02, s * 0.01, 0, 0.024, WHITE); g.box(0.005, 0.006, 0.004, s * 0.008, 0.066, 0.028, DARK); } g.tube([0, 0.008, -0.022], [0.035, 0.006, -0.012], 0.006, c, false, 4); g.tube([0.035, 0.006, -0.012], [0.038, 0.006, 0.018], 0.006, WHITE, false, 4); g.shell('d', 0.018, 0.03, 0.006, 0, 0.018, 0.02, WHITE);
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), WALL = 0xeef2f6, GREY = 0xc4ced8, DK = 0x3c4858, N1 = BLUE[v], D = 1.228;
  // l'embase et ses bornes, le fût qui s'affine, ses arêtes de lumière, le sas
  f.cup(0.43, 0.46, 0.04, 8, 0, 0, 0, DK); f.cup(0.4, 0.41, 0.03, 8, 0, 0.038, 0, GREY); f.wall(0.432, 0.432, 0.008, 8, 0, 0.032, 0, N1, 'neon');
  sq(f, 0.195, 0.15, 0.52, 0.066, WALL); f.shell('tb', 0.3, 0.58, 0.3, 0, 0.58, 0, WALL); for (const s of [-1, 1]) for (const t of [-1, 1]) { f.tube([s * 0.196, 0.07, t * 0.196], [s * 0.151, 0.586, t * 0.151], 0.012, DK, false, 4); f.shell('tb', 0.024, 0.53, 0.024, s * 0.146, 0.58, t * 0.146, DK); f.shell('tb', 0.01, 0.5, 0.01, s * 0.156, 0.6, t * 0.156, N1, 'neon'); }
  for (const y of [0.57, 0.98]) f.shell('', 0.33, 0.022, 0.33, 0, y, 0, DK); for (const k of [0, 2]) { const g = side(f, k); for (const y of [0.64, 0.74, 0.84]) { g.plate(0.17, 0.06, 0.008, 0, y, 0.15, GREY); } if (!k) { g.shell('b', 0.17, 0.014, 0.02, 0, 0.93, 0.155, DK); g.box(0.14, 0.29, 0.006, 0, 0.635, 0.165, TEAM_BANNER); } } for (const k of [1, 3]) side(f, k).plate(0.1, 0.012, 0.008, 0, 0.94, 0.15, N1, 'neon');
  f.shell('b', 0.21, 0.29, 0.12, 0, 0.066, 0.23, GREY); f.shell('b', 0.23, 0.02, 0.14, 0, 0.356, 0.23, DK); f.plate(0.13, 0.22, 0.008, 0, 0.068, 0.29, 0xa8ecff, 'neon'); f.plate(0.008, 0.22, 0.012, 0, 0.068, 0.291, DK); f.plate(0.07, 0.05, 0.008, 0, 0.3, 0.29, TEAM_EMBLEM); for (let k = 0; k < 2; k++) f.shell('b', 0.2, 0.034 - k * 0.014, 0.05, 0, 0, 0.43 + k * 0.045, GREY);
  // les anneaux du bouclier autour du fût
  for (const [y, r] of [[0.46, 0.27], [1.05, 0.25]]) { f.add(new THREE.TorusGeometry(r, 0.01, 4, 20).rotateX(PI / 2), 0, y, 0, N1, 'neon'); for (let k = 0; k < 4; k++) { const a = (k + 0.5) * (PI / 2); f.tube([Math.sin(a) * 0.2, y, Math.cos(a) * 0.2], [Math.sin(a) * r, y, Math.cos(a) * r], 0.008, DK, false, 4); f.box(0.03, 0.03, 0.03, Math.sin(a) * r, y - 0.015, Math.cos(a) * r, DK, false, 0, a); } }
  // la plate-forme et son garde-corps de verre, les deux canons à énergie
  sq(f, 0.15, 0.32, 0.1, 1.1, GREY); f.box(0.68, 0.03, 0.68, 0, 1.198, 0, WALL); for (let k = 0; k < 4; k++) { const g = side(f, k); g.plate(0.68, 0.01, 0.006, 0, 1.208, 0.341, N1, 'neon'); g.shell('tb', 0.016, 0.07, 0.016, 0.33, D, 0.33, DK); g.shell('b', 0.65, 0.01, 0.01, 0, D + 0.066, 0.33, DK); }
  for (const s of [-1, 1]) { const g = up(f, D).sub(s * 0.265, -0.265, s * 2.3); g.cup(0.04, 0.05, 0.05, 8, 0, 0, 0, DK); g.box(0.07, 0.05, 0.08, 0, 0.05, 0, WALL); for (const t of [-1, 1]) { g.add(new THREE.CylinderGeometry(0.009, 0.011, 0.13, 6, 1, true).rotateX(PI / 2), t * 0.02, 0.08, 0.1, DK); g.add(new THREE.CylinderGeometry(0.013, 0.013, 0.016, 6).rotateX(PI / 2), t * 0.02, 0.08, 0.165, N1, 'neon'); } g.shell('b', 0.072, 0.012, 0.05, 0, 0.1, -0.01, TEAM_A); }
  // le projecteur, le chat géant tout en tranches de lumière ; la tête regarde de gauche à droite, le grelot au cou
  f.cup(0.16, 0.19, 0.022, 12, 0, D, -0.03, DK); f.wall(0.192, 0.192, 0.01, 12, 0, D, -0.03, N1, 'neon'); const cy = D + 0.028, g0 = f.sub(0, -0.03); catBody(g0, cy, 10, 1, v);
  { let a: V3 | null = null; for (const b of [[0.1, 0.03, -0.17], [0.19, 0.035, -0.13], [0.235, 0.04, -0.03], [0.21, 0.045, 0.07], [0.16, 0.06, 0.12]] as V3[]) { const c: V3 = [b[0], cy + b[1], b[2]]; if (a) g0.tube(a, c, 0.022, PALE[v], 'neon', 5); a = c; } }
  { const pv = g0.w(0, cy + 0.31, 0.05), h = g0.on(K.sway(pv, [0, 1, 0], 0.4, 0.13), pv); catHead(h, cy, 10, 1, v); h.wall(0.088, 0.094, 0.018, 10, 0, cy + 0.296, 0.03, 0xd8402e); h.ball(0.02, 0, cy + 0.285, 0.13, C.gold); for (const s of [-1, 1]) for (const d of [-1, 1]) h.tube([s * 0.05, cy + 0.36 + d * 0.006, 0.14], [s * 0.19, cy + 0.36 + d * 0.026, 0.11], 0.003, WHITE, false, 3); }
  // le vrai chat sur la plaque du capteur, le rayon qui le lit, le garde qui agite un poisson pour l'en faire partir
  { const g = up(f, D); g.cup(0.052, 0.06, 0.03, 8, 0.25, 0, 0.24, DK); g.wall(0.056, 0.056, 0.007, 8, 0.25, 0.024, 0.24, N1, 'neon'); kitty(g, 0.25, 0.03, 0.24, -0.35, [0xe8903c, 0x4a4a54, 0x9a6a48][v], 1.15); g.tube([0.31, 0, 0.19], [0.31, 0.16, 0.19], 0.006, DK, false, 4); g.box(0.03, 0.02, 0.04, 0.3, 0.155, 0.2, N1, 'neon'); }
  { folk(K, up(f, D), -0.2, 0.26, 1.45, WALL, { legs: 0x8a98a8, hat: 'helmet', hatColor: TEAM_A, L: [-0.045, 0.09, 0.02], R: [0.02, 0.13, 0.06], work: { s: 1, amp: 0.4, freq: 1.6, tool: (h, m) => { h.tube([m[0], m[1], m[2]], [m[0], m[1] + 0.06, m[2] + 0.13], 0.004, DK, false, 3); h.tube([m[0], m[1] + 0.06, m[2] + 0.13], [m[0], m[1] + 0.01, m[2] + 0.135], 0.002, WHITE, false, 3); h.add(new THREE.OctahedronGeometry(0.02, 0).scale(0.5, 0.7, 1.4), m[0], m[1], m[2] + 0.137, 0x7ab0d8); h.add(new THREE.ConeGeometry(0.012, 0.018, 3).rotateX(PI / 2), m[0], m[1], m[2] + 0.108, 0x7ab0d8); } } }); }
  // en bas : le chien qui aboie au monstre et son maître tiré par la laisse, la souris mécanique qui file
  { const d = (q: Parts) => { const g = up(f.on(q, [0, 0, 0]), 0).sub(0.29, 0.4, 2.5); hound(g, 0, 0, 0, 0x9a6a44); g.shell('b', 0.028, 0.006, 0.02, 0.07, 0.05, 0, 0xc85a5a); }; if (K.fan) K.fan(d, f.w(0.3, 0, 0.4), [Math.cos(2.5 + PI / 2), 0, -Math.sin(2.5 + PI / 2)], 0.14, 2.2, 0, 0.012); else d(p); folk(K, f, 0.43, 0.44, -1.1, 0xf2a63a, { legs: 0x5a6a8a, long: true, hair: 0x6a4030, L: [-0.02, 0.12, 0.055], R: [0.012, 0.115, 0.058], step: 0.036 }); f.tube(((q: V3): V3 => [0.43 + (q[2] * Math.sin(-1.1)), q[1], 0.44 + q[2] * Math.cos(-1.1)])([0, 0.118, 0.06]), [0.28, 0.07, 0.385], 0.0025, 0xd8402e, false, 3) }
  folk(K, f, -0.33, 0.42, 2.7, WALL, { legs: 0x8a98a8, hat: 'helmet', hatColor: TEAM_A, L: [-0.04, 0.09, 0.02], R: [0.012, 0.2, 0.05] });
  { const g = f.sub(-0.13, 0.455, 2.2); g.add(new THREE.OctahedronGeometry(0.02, 0).scale(0.8, 0.8, 1.5), 0, 0.014, 0, GREY); for (const s of [-1, 1]) { g.add(new THREE.CircleGeometry(0.01, 6), s * 0.011, 0.03, 0.006, 0xff8ab0); g.box(0.004, 0.004, 0.004, s * 0.006, 0.018, 0.024, N1, 'neon'); } g.tube([0, 0.01, -0.028], [0.012, 0.022, -0.07], 0.002, DK, false, 3); }
  // le drapeau, les bornes de lumière, les arbustes en bulle
  pennon(f, 0.33, D, -0.33, 0.5, DK, 0.17, 0.1); for (const [x, z] of [[-0.45, 0.2], [0.45, 0.2], [-0.45, -0.3], [0.45, -0.3]]) { f.cyl(0.01, 0.012, 0.08, 5, x, 0, z, DK); f.cyl(0.013, 0.013, 0.016, 5, x, 0.08, z, N1, 'neon'); } for (const s of [-1, 1]) { f.cup(0.05, 0.038, 0.04, 8, s * 0.4, 0, -0.42, WALL); f.ball(0.052, s * 0.4, 0.075, -0.42, 0x5ab88a, false, 1, 0.9, 1); }
}
function far5(q: Parts, v: number) {
  const f = new Lean(q), WALL = 0xeef2f6, DK = 0x3c4858, N1 = BLUE[v], D = 1.228, g = f.sub(0, -0.03);
  f.cup(0.42, 0.46, 0.066, 8, 0, 0, 0, DK); sq(f, 0.195, 0.15, 0.52, 0.066, WALL); f.shell('tb', 0.3, 0.58, 0.3, 0, 0.58, 0, WALL); for (const s of [-1, 1]) for (const t of [-1, 1]) f.shell('tb', 0.02, 0.5, 0.02, s * 0.15, 0.6, t * 0.15, N1, 'neon'); f.shell('b', 0.21, 0.29, 0.12, 0, 0.066, 0.23, 0xc4ced8); f.plate(0.13, 0.22, 0.008, 0, 0.068, 0.29, 0xa8ecff, 'neon');
  f.wall(0.27, 0.27, 0.018, 8, 0, 0.45, 0, N1, 'neon'); f.box(0.14, 0.29, 0.01, 0, 0.635, 0.156, TEAM_BANNER); sq(f, 0.15, 0.32, 0.1, 1.1, 0xc4ced8); f.shell('b', 0.68, 0.03, 0.68, 0, 1.198, 0, WALL); for (const k of [0, 1, 3]) side(f, k).plate(0.68, 0.012, 0.006, 0, 1.208, 0.341, N1, 'neon'); for (const s of [-1, 1]) f.box(0.09, 0.1, 0.09, s * 0.27, D, -0.27, DK);
  for (const [i, z, rx, rz] of [[0, -0.015, 0.175, 0.185], [3, -0.01, 0.155, 0.155], [6, 0.01, 0.11, 0.105]]) slice(g, 0, D + 0.05 + i * 0.034, z, rx, rz, 0.07, 6, i % 2 ? PALE[v] : BLUE[v]);
  f.box(0.05, 0.1, 0.05, 0.25, D, 0.24, [0xe8903c, 0x4a4a54, 0x9a6a48][v]); f.box(0.014, 0.5, 0.014, 0.33, D, -0.33, DK); f.box(0.17, 0.1, 0.005, 0.42, D + 0.38, -0.33, TEAM_FLAG); blob(f, -0.2, 0.26, D + 0.05, WALL); blob(f, 0.43, 0.44, 0.05, 0xf2a63a); f.box(0.09, 0.07, 0.04, 0.29, 0.02, 0.4, 0x9a6a44, false, 0, 2.5); blob(f, -0.33, 0.42, 0.06, WALL);
}

/** La tour de garde (les versions de loin ne redessinent pas ce qui bouge, toujours affiché) ; `camp` : celle de la tête de pont */
export function watchtowerModel(p: Parts, age: number, K: ModelKit, v: number, camp = false) {
  const a = Math.max(1, Math.min(5, age)), w = v % 3;
  [age1, age2, age3, age4, age5][a - 1](p, K, w);
  if (camp) campBits(new Lean(p), a);
  const q = K.far?.();
  if (!q) return;
  [far1, far2, far3, far4, far5][a - 1](q, w);
  if (camp) farCamp(new Lean(q), a);
}
