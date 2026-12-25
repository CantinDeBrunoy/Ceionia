import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { type ModelKit, type V3, PI, quad } from './frame';
import { Lean, C, IRON, H, dk, horse, neonWord, blob, dog } from './maquette';
import { folk, type FolkO } from './barber';
import { mark, cobbles, lampPost, wheel } from './police';
import { up } from './fire';
import { tilted, ground } from './stable';
import { still } from './health';
import { TEAM_FLAG } from './teamPaint';

/**
 * La gare centrale (3 × 3) façon maquette (lot 14i, 25 déc. 2026), âges 3 à 5, de -1,5 à 1,5, façade vers +z. Une ancienne gare
 * de 2 × 2 garde son petit modèle (`terminal` de models.ts).
 * Les trois voies (x = -0,9, 0 et 0,9), leurs quais (dessus à 0,08 au-dessus du sol) et leurs butoirs sont là où le jeu les
 * attend (`LANES`, `LANE`, `TERM_Z` de sim/railway.ts) : les trains entrent par l'arrière (-z), sous la halle ouverte au milieu
 * pour qu'on les voie. Rien sous 0,6 au-dessus des voies.
 * Restent à tous les âges l'hôtel de brique, la tour de l'horloge, la halle, et le même monsieur à la valise rouge, toujours
 * en retard.
 * - Âge industriel, retenir l'heure : le train va partir, il court encore. Le chef de gare s'est pendu à la grande aiguille.
 * - Époque moderne, la voie vient de s'afficher : tout le parvis court d'un seul coup vers le porche. Lui court dans l'autre sens.
 * - Âge futuriste, le train des étoiles : la vieille locomotive à vapeur monte au ciel sur des rails de lumière qui s'enroulent
 *   autour de la tour. Il court derrière, sur la voie.
 */
const ZB = -1.48, ZF = 0.66, QY = 0.068, TRACKS = [-0.9, 0, 0.9], QUAIS: [number, number][] = [[-0.45, 0.5], [0.45, 0.5], [-1.3, 0.34], [1.3, 0.34]];
/** La halle : demi-portée, naissance des arcs, flèche, pans de la voûte, bout vers la rue */
const R = 1.44, Y0 = 0.36, HA = 0.86, N = 12, ZH = 0.8;
/** L'hôtel : sa façade ; la tour de l'horloge : son milieu, son côté, la hauteur du milieu des cadrans */
const HF = 1.08, TX = 1.15, TZ = 0.97, TW = 0.5, DY = 1.44;
const LIT = 0xffe2a0, FACE = 0xfff0c8, WHITE = 0xf4f2ee, CREAM = 0xf0e2c6, SLATE = 0x59647a, BRASS = 0xd8a848, INK = 0x26262e, RED = 0xd8382c, STEEL = 0x8a96a2, NEON = 0x5ae0f0;
/** Point de la voûte, de la naissance gauche (0) à la droite (N) */
const vault = (i: number): [number, number] => { const u = -Math.cos((i / N) * PI); return [u * R, Y0 + HA * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.13 * Math.abs(u))]; };

// ---------- Pièces ----------

/** Fenêtre ou porte en ogive, tournée vers +z local : l'encadrement et la vitre allumée */
function ogive(f: Lean, x: number, y: number, z: number, w: number, h: number, trim: number, glass: number, glow: Glow = true, m = 0.014) {
  const s = (a: number, b: number, t: number) => { const q = new THREE.Shape(); q.moveTo(-a / 2, 0); q.lineTo(a / 2, 0); q.lineTo(a / 2, b); q.lineTo(0, b + t); q.lineTo(-a / 2, b); return new THREE.ShapeGeometry(q); };
  f.add(s(w + m * 2, h + m, w * 0.62 + m * 0.4), x, y - m, z, trim); f.add(s(w, h, w * 0.6), x, y, z + 0.004, glass, glow);
}
/** Les trois voies (ballast, traverses, rails, butoirs) et les quatre quais, leur bord peint ; le dallage du hall des voyageurs */
function lanes(f: Lean, o: { bed: number; sleeper: number; top: number; side: number; edge: number; buffer: number }) {
  const L = ZF - ZB, c = (ZB + ZF) / 2;
  for (const x of TRACKS) {
    f.box(0.42, 0.012, L, x, -0.012, c, o.bed); for (let z = ZB + 0.06; z < ZF; z += 0.13) f.shell('b', 0.24, 0.012, 0.045, x, -0.006, z, o.sleeper);
    for (const d of [-0.06, 0.06]) f.shell('bfd', 0.014, 0.02, L, x + d, 0.004, c, C.metal);
    f.shell('b', 0.3, 0.06, 0.03, x, 0.07, ZF - 0.01, o.buffer); for (const s of [-1, 1]) { f.shell('b', 0.03, 0.08, 0.05, x + s * 0.09, 0, ZF + 0.01, IRON); f.shell('bd', 0.046, 0.034, 0.026, x + s * 0.09, 0.084, ZF - 0.036, WHITE); }
  }
  for (const [x, w] of QUAIS) {
    const l = L - 0.06, z = c + 0.03; f.shell('bt', w - 0.014, 0.056, l, x, 0, z, o.side); f.shell('b', w, 0.012, l, x, 0.056, z, o.top);
    for (const s of [-1, 1]) if (Math.abs(x + (s * w) / 2) < 1.2) mark(f, x + s * (w / 2 - 0.022), z, 0.024, l, o.edge, QY + 0.002);
  }
  f.shell('b', 2.86, QY, ZH - ZF, 0, 0, (ZF + ZH) / 2, o.top); f.shell('bf', 1.3, QY, HF - ZH + 0.02, 0, 0, (HF + ZH) / 2 + 0.01, o.top);
}
/** Murs de côté : brique, contreforts, couronnement de pierre, fenêtres en ogive allumées */
function flanks(f: Lean, brick: number, trim: number, coping: number, glass = LIT) {
  const L = ZH - ZB, zc = (ZH + ZB) / 2;
  for (const s of [-1, 1]) {
    f.shell('b', 0.05, Y0 - 0.02, L, s * 1.45, 0, zc, brick); f.shell('b', 0.085, 0.03, L + 0.01, s * 1.45, Y0 - 0.02, zc, coping); f.shell('btlr', 0.05, 0.05, L, s * 1.45, 0, zc, trim);
    const g = f.sub(s * 1.4755, zc, (s * PI) / 2);
    for (let k = 0; k < 6; k++) ogive(g, -L / 2 + (k + 0.5) * (L / 6), 0.08, 0, 0.15, 0.12, trim, glass);
    for (let k = 0; k <= 6; k++) g.shell('bd', 0.05, Y0 - 0.05, 0.024, Math.max(-L / 2 + 0.026, Math.min(L / 2 - 0.026, -L / 2 + (k * L) / 6)), 0, 0.01, dk(brick, 0.86));
  }
}
/** Arc de la halle au plan z */
function rib(f: Lean, z: number, t: number, d: number, c: number, i0 = 0, i1 = N) {
  for (let i = i0; i < i1; i++) { const a = vault(i), b = vault(i + 1); f.add(slat(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.012, t, d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, c, false, Math.atan2(b[1] - a[1], b[0] - a[0])); }
}
/** Latte sans ses deux bouts, centrée */
function slat(w: number, h: number, d: number) { const g = new THREE.BoxGeometry(w, h, d); g.setIndex(Array.from(g.index!.array).slice(12)); return g; }
/** Pan de couverture entre deux arêtes de la voûte, de z0 à z1, soulevé de `out` */
function pane(f: Lean, i: number, z0: number, z1: number, out: number, c: number, glow: Glow = false, i1 = i + 1) {
  const a = vault(i), b = vault(i1), t = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(t) * out, ny = Math.cos(t) * out, e = out * 0.17, ex = Math.cos(t) * e, ey = Math.sin(t) * e;
  quad(f.p, f.w(a[0] + nx - ex, a[1] + ny - ey, z1), f.w(b[0] + nx + ex, b[1] + ny + ey, z1), f.w(b[0] + nx + ex, b[1] + ny + ey, z0), f.w(a[0] + nx - ex, a[1] + ny - ey, z0), c, glow, true);
}
/** Pignon de la halle au-dessus de `y`, tourné vers la rue (s = 1) ou vers les voies (s = -1) : vitrage, poutre, meneaux en éventail */
function gableEnd(f: Lean, s: number, z: number, y: number, glass: number, bar: number, glow: Glow = true) {
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= N; i++) { const [x, h] = vault(i); if (h > y) pts.push(new THREE.Vector2(x, h - 0.012)); }
  const x0 = pts[0].x - 0.05; pts.unshift(new THREE.Vector2(x0, y)); pts.push(new THREE.Vector2(-x0, y));
  f.add(new THREE.ShapeGeometry(new THREE.Shape(pts.reverse())), 0, 0, z, glass, glow, 0, 0, s > 0 ? 0 : PI);
  if (s < 0) f.box(R * 2 - 0.04, 0.045, 0.04, 0, y - 0.03, z - 0.01, bar);
  for (let i = 2; i <= N - 2; i++) { const [x, h] = vault(i); f.tube([x * 0.42, y, z + s * 0.012], [x, h, z + s * 0.012], 0.009, bar, false, 3); }
}
/** Cadran de l'horloge, au milieu du repère, face à +z : cercle doré, face allumée, douze traits, et ses deux aiguilles si `hands` */
function dial(g: Lean, y: number, z: number, r: number, face: number, hands = true, glow: Glow = true, rim = BRASS) {
  g.add(new THREE.CylinderGeometry(r * 1.13, r * 1.13, 0.03, 16).rotateX(PI / 2), 0, y, z, rim); g.add(new THREE.CircleGeometry(r, 16), 0, y, z + 0.0165, face, glow);
  for (let k = 0; k < 12; k++) { const a = (k * PI) / 6, q = r * (k % 3 ? 0.88 : 0.82); g.add(new THREE.PlaneGeometry(k % 3 ? 0.01 : 0.016, r * (k % 3 ? 0.12 : 0.24)), Math.sin(a) * q, y + Math.cos(a) * q, z + 0.02, INK, false, -a); }
  hand(g, y, z + 0.024, r * 0.55, 0.026, 0.16); if (hands) hand(g, y, z + 0.028, r * 0.86, 0.018, 1.05);
}
/** Aiguille longue de `l`, inclinée de `a` vers la gauche */
const hand = (g: Lean, y: number, z: number, l: number, w: number, a: number) => g.add(new THREE.BoxGeometry(w, l, 0.006).translate(0, l * 0.42, 0), 0, y, z, INK, false, a);
/** Valise debout, sa poignée ; `s` : sa taille */
function bag(f: Lean, x: number, y: number, z: number, ry: number, c: number, s = 1) { const g = up(f.sub(x, z, ry, s), y); g.shell('', 0.075, 0.056, 0.028, 0, 0, 0, c); g.shell('b', 0.024, 0.01, 0.008, 0, 0.056, 0, dk(c, 0.5)); for (const d of [-0.022, 0.022]) g.shell('rltb', 0.007, 0.056, 0.03, d, 0, 0, dk(c, 0.6)); }
/** Quelqu'un qui court vers +x local, penché en avant, au pied en (x, y, z) ; `load` : ce qu'il porte */
function runner(K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, c: number, o: FolkO = {}, load?: (g: Lean) => void, lean = 0.26) {
  tilted(f, x, y, z, ry, -lean, (g) => { const q = folk(still(K), g, 0, 0, PI / 2, c, { step: 0.05, L: [-0.05, 0.1, 0.04], R: [0.05, 0.12, -0.035], ...o }); load?.(q); });
}
/** Le monsieur en retard : manteau clair, cheveux roux, la valise rouge (à main droite, à gauche si `m` vaut -1) dont une manche dépasse, et derrière lui son chapeau et ses affaires */
function late(K: ModelKit, f: Lean, x: number, y: number, z: number, ry: number, k = 1.3, m = 1) {
  const g = up(f.sub(x, z, ry, k), y);
  runner(K, g, 0, 0, 0, 0, 0xe8c890, { hair: 0xc8602a, skin: 0xe8b894, legs: 0x4a3a6a, step: 0.06, ...(m > 0 ? { L: [-0.045, 0.165, 0.055], R: [0.05, 0.075, -0.05] } : { R: [0.045, 0.165, 0.055], L: [-0.05, 0.075, -0.05] }) }, (q) => { bag(q, m * 0.058, 0.012, -0.06, 0.2, RED, 1.15); q.box(0.012, 0.008, 0.06, m * 0.06, 0.03, -0.12, WHITE, false, 0.5); });
  g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.005, 8), -0.14, 0.215, 0.01, 0x7a5a3a, false, 0.5); g.add(new THREE.CylinderGeometry(0.019, 0.021, 0.024, 7), -0.147, 0.227, 0.01, 0x7a5a3a, false, 0.5);
  return g;
}
/** Chariot chargé d'une montagne de malles */
function trunks(f: Lean, x: number, y: number, z: number, ry: number) {
  const g = up(f.sub(x, z, ry), y); g.box(0.26, 0.014, 0.13, 0, 0.03, 0, C.wood); for (const u of [-0.08, 0.08]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 7).rotateX(PI / 2), u, 0.018, s * 0.066, IRON);
  for (const [u, h, w, q, d, c] of [[-0.06, 0.044, 0.11, 0.06, 0.1, 0x8a5a3a], [0.06, 0.044, 0.1, 0.075, 0.09, 0x4a6a8a], [-0.045, 0.104, 0.1, 0.05, 0.08, 0xb0483a], [0.055, 0.119, 0.08, 0.045, 0.07, 0xd0a050], [0, 0.166, 0.09, 0.04, 0.06, 0x5a7a4a]]) { g.shell('b', w, q, d, u, h, 0, c, false, 0, u); g.shell('tb', 0.01, q, d + 0.004, u, h, 0, dk(c, 0.6), false, 0, u); }
}

// ---------- L'hôtel et la tour ----------

interface Look { brick: number; trim: number; roof: number; co: number; glass: number; v: number }
/** Aile de l'hôtel, de x0 à x1 : brique rayée de pierre, deux rangs de fenêtres en ogive, toit d'ardoise raide et ses lucarnes */
function wing(f: Lean, o: Look, x0: number, x1: number, wins: number[], attic: number[]) {
  const w = x1 - x0, x = (x0 + x1) / 2, d = HF - ZH, z = (HF + ZH) / 2, h = 0.6;
  f.shell('b', w, h, d, x, 0, z, o.brick); for (const y of [0, 0.29, 0.57]) f.shell(y ? 'b' : 'b', w + 0.012, y ? 0.024 : 0.05, d + 0.016, x, y, z, o.trim); f.plate(w, 0.018, 0.003, x, 0.44, HF, o.trim); f.plate(w, 0.018, 0.003, x, 0.16, HF, o.trim);
  f.gable(w + 0.02, 0.32, d + 0.06, x, h - 0.005, z, o.roof); f.shell('b', w + 0.02, 0.018, 0.022, x, h + 0.305, z, dk(o.roof, 0.7));
  for (const u of wins) { ogive(f, u, 0.09, HF + 0.006, 0.075, 0.12, o.trim, LIT); ogive(f, u, 0.35, HF + 0.006, 0.075, 0.13, o.trim, LIT); }
  for (const u of attic) { f.shell('bd', 0.12, 0.13, 0.12, u, h, HF - 0.05, o.brick); ogive(f, u, h + 0.03, HF + 0.013, 0.05, 0.05, o.trim, LIT); f.sub(u, HF - 0.05, PI / 2).gable(0.15, 0.08, 0.15, 0, h + 0.13, 0, dk(o.roof, 0.88)); }
}
/** Le grand porche : le mur rond percé d'un éventail de verre, ses deux piles à clocheton, trois portes allumées, le toit voûté derrière */
function porch(f: Lean, o: Look, fan = true) {
  const z = HF + 0.04, r = 0.63, y = 0.44, s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, y); s.absarc(0, y, r, 0, PI, false); s.lineTo(-r, 0);
  f.add(new THREE.ShapeGeometry(s, 7), 0, 0, z, o.brick); f.add(new THREE.ShapeGeometry(s, 5), 0, 0, z - 0.02, dk(o.brick, 0.7), false, 0, 0, PI); f.add(new THREE.TorusGeometry(r, 0.026, 4, 14, PI), 0, y, z, o.trim);
  for (let k = 0; k < 10; k++) { const a = (k * PI) / 10, b = ((k + 1) * PI) / 10, P = (t: number, q: number) => f.w(Math.cos(t) * r, y + Math.sin(t) * r, q); quad(f.p, P(a, z), P(a, ZH - 0.12), P(b, ZH - 0.12), P(b, z), dk(o.roof, k % 2 ? 1 : 0.94)); }
  for (const u of [-1, 1]) { f.shell('b', 0.11, 0.8, 0.12, u * 0.665, 0, z - 0.03, o.brick); for (const h of [0.16, 0.3, 0.44, 0.58, 0.72]) f.shell('tb', 0.116, 0.02, 0.126, u * 0.665, h, z - 0.03, o.trim); f.box(0.14, 0.03, 0.15, u * 0.665, 0.8, z - 0.03, o.trim); f.wall(0, 0.075, 0.24, 4, u * 0.665, 0.83, z - 0.03, o.roof); f.ball(0.018, u * 0.665, 1.08, z - 0.03, BRASS); }
  f.plate(1.22, 0.022, 0.004, 0, 0.4, z, o.trim); for (const u of [-0.36, 0, 0.36]) ogive(f, u, 0.0, z + 0.006, u ? 0.18 : 0.22, u ? 0.17 : 0.2, o.trim, 0xffd890, true, 0.024);
  if (!fan) return;
  // l'éventail : trois couronnes de verre, les meneaux de pierre
  for (const [a, b, c, g] of [[0, 0.17, 0xffca70, 1], [0.17, 0.35, 0xffe8b8, 1], [0.35, 0.52, o.glass, 1]]) f.add(new THREE.RingGeometry(a, b, 14, 1, 0, PI), 0, y, z + 0.005, c, !!g);
  for (const q of [0.17, 0.35, 0.525]) f.add(new THREE.TorusGeometry(q, 0.0105, 3, 14, PI), 0, y, z + 0.008, o.trim); for (let k = 1; k < 10; k++) { const a = (k * PI) / 10 - PI / 2; f.add(new THREE.PlaneGeometry(0.014, 0.36).translate(0, 0.345, 0), 0, y, z + 0.011, o.trim, false, a); }
}
/** La tour de l'horloge : le fût rayé, l'étage du cadran, la flèche et ses quatre clochetons ; `front` dessine le cadran de la rue */
function tower(f: Lean, o: Look, front: (g: Lean) => void, face = FACE) {
  const b = 0.18, w = TW, h = 1.16;
  f.shell('b', w, h, w, TX, 0, TZ, o.brick); f.shell('b', w + 0.05, 0.08, w + 0.05, TX, 0, TZ, o.trim); for (let k = 1; k < 7; k++) f.shell('tb', w + 0.012, 0.022, w + 0.012, TX, k * 0.16 + 0.03, TZ, o.trim);
  for (const s of [-1, 1]) for (const t of [-1, 1]) f.shell('tb', 0.07, h, 0.07, TX + s * (w / 2 - 0.02), 0, TZ + t * (w / 2 - 0.02), dk(o.brick, 0.88));
  for (const a of [0, PI / 2, PI]) { const g = f.sub(TX, TZ, a); for (const u of [-0.085, 0.085]) { if (a !== PI) ogive(g, u, 0.29, w / 2 + 0.008, 0.075, 0.13, o.trim, LIT); ogive(g, u, 0.66, w / 2 + 0.008, 0.075, 0.27, o.trim, LIT); } }
  f.box(w + 0.1, 0.035, w + 0.1, TX, h, TZ, o.trim); f.shell('b', w + 0.05, 0.5, w + 0.05, TX, h + 0.03, TZ, dk(o.trim, 0.98)); for (const s of [-1, 1]) for (const t of [-1, 1]) f.shell('tb', 0.06, 0.5, 0.06, TX + s * (w / 2 + 0.006), h + 0.03, TZ + t * (w / 2 + 0.006), o.brick);
  for (const a of [0, PI / 2, PI, -PI / 2]) { const g = f.sub(TX, TZ, a); if (a) dial(g, DY, w / 2 + 0.035, 0.205, face); else front(g); }
  f.box(w + 0.13, 0.04, w + 0.13, TX, h + 0.53, TZ, o.trim); f.add(new THREE.ConeGeometry((w + 0.08) * 0.7071, 0.68, 4, 1, true).rotateY(PI / 4), TX, h + 0.57 + 0.34, TZ, o.roof);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = TX + s * (w / 2 + 0.02), z = TZ + t * (w / 2 + 0.02); f.shell('b', 0.055, 0.08, 0.055, x, h + 0.57, z, o.trim); f.wall(0, 0.042, b, 4, x, h + 0.65, z, o.roof); }
  for (const a of [0, PI / 2]) { const g = f.sub(TX, TZ, a); g.shell('b', 0.1, 0.13, 0.1, 0, h + 0.6, 0.2, o.trim); ogive(g, 0, h + 0.62, 0.254, 0.05, 0.06, o.roof, LIT); g.sub(0, 0.2, PI / 2).gable(0.13, 0.07, 0.13, 0, h + 0.73, 0, dk(o.roof, 0.88)); }
  f.tube([TX, h + 1.2, TZ], [TX, h + 1.36, TZ], 0.006, BRASS, false, 4); f.ball(0.022, TX, h + 1.25, TZ, BRASS);
}
/** Le petit pavillon de gauche, qui répond à la tour */
function pavilion(f: Lean, o: Look) {
  const x = -1.33, z = HF - 0.12, w = 0.27; f.shell('b', w, 0.86, w, x, 0, z, o.brick); f.shell('b', w + 0.03, 0.06, w + 0.03, x, 0, z, o.trim); for (const y of [0.16, 0.29, 0.44, 0.57, 0.72]) f.shell('tb', w + 0.012, 0.02, w + 0.012, x, y, z, o.trim); f.box(w + 0.06, 0.03, w + 0.06, x, 0.86, z, o.trim);
  f.add(new THREE.ConeGeometry((w + 0.05) * 0.7071, 0.4, 4, 1, true).rotateY(PI / 4), x, 1.09, z, o.roof); f.ball(0.018, x, 1.3, z, BRASS); for (const y of [0.09, 0.33]) ogive(f, x, y, z + w / 2 + 0.008, 0.08, 0.13, o.trim, LIT); ogive(f, x, 0.61, z + w / 2 + 0.008, 0.08, 0.13, o.trim, LIT); ogive(f.sub(x, z, -PI / 2), 0, 0.61, w / 2 + 0.008, 0.08, 0.13, o.trim, LIT);
}
/** De loin : tout le bâtiment en grands blocs ; `ribs`, `cover`, `glass` : la halle */
function farStation(q: Lean, o: Look, h: { bed: number; top: number; rib: number; cover: number; glass: number; dim?: boolean }) {
  const c = (ZB + ZF) / 2; q.shell('b', 2.86, 0.012, ZF - ZB, 0, -0.004, c, h.bed);
  for (const x of TRACKS) for (const d of [-0.06, 0.06]) q.shell('blrfd', 0.022, 0.02, ZF - ZB, x + d, 0.004, c, C.metal); for (const [x, w] of QUAIS) q.shell('bd', w, QY, ZF - ZB - 0.04, x, 0, c, h.top); q.shell('b', 2.86, QY, ZH - ZF, 0, 0, (ZF + ZH) / 2, h.top);
  for (const s of [-1, 1]) { q.shell('b', 0.06, Y0, ZH - ZB, s * 1.45, 0, (ZH + ZB) / 2, o.brick); const g = q.sub(s * 1.483, (ZH + ZB) / 2, (s * PI) / 2); for (let k = 0; k < 6; k++) g.add(new THREE.PlaneGeometry(0.16, 0.2), -1.14 + (k + 0.5) * 0.38, 0.19, 0, LIT, true); }
  for (let k = 0; k <= 4; k++) for (let i = k % 4 ? 4 : 0; i < (k % 4 ? N - 4 : N); i += 2) { const a = vault(i), b = vault(i + 2); q.add(slat(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.04, 0.04), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ZB + 0.02 + (k * (ZH - ZB - 0.04)) / 4, h.rib, false, Math.atan2(b[1] - a[1], b[0] - a[0])); }
  for (const i of [0, N - 3]) for (const [a, b] of [[0, 1], [1, 3]]) { const u = i ? N - b : a, w = i ? N - a : b; pane(q, u, ZB, ZH, 0.03, dk(h.cover, a ? 1 : 0.9), false, w); } for (const i of [3, N - 4]) pane(q, i, ZB, ZH, 0.02, h.glass, !h.dim);
  gableEnd(q, 1, ZH, 0.6, o.glass, h.rib, !h.dim); gableEnd(q, -1, ZB + 0.02, 0.62, o.glass, h.rib, !h.dim);
  const d = HF - ZH, z = (HF + ZH) / 2; for (const [a, b] of [[-1.46, -0.6], [0.6, 0.92]]) { q.shell('b', b - a, 0.6, d, (a + b) / 2, 0, z, o.brick); q.gable(b - a, 0.32, d + 0.06, (a + b) / 2, 0.6, z, o.roof); for (const y of [0.1, 0.36]) for (let u = a + 0.36; u < b - 0.02; u += 0.18) q.add(new THREE.PlaneGeometry(0.085, 0.17), u, y + 0.09, HF + 0.006, LIT, true); }
  q.shell('b', 0.27, 0.88, 0.27, -1.33, 0, HF - 0.12, o.brick); q.add(new THREE.ConeGeometry(0.226, 0.4, 4, 1, true).rotateY(PI / 4), -1.33, 1.08, HF - 0.12, o.roof);
  { const s = new THREE.Shape(); s.moveTo(-0.7, 0); s.lineTo(0.7, 0); s.lineTo(0.7, 0.5); s.absarc(0, 0.44, 0.65, 0, PI, false); q.add(new THREE.ShapeGeometry(s, 5), 0, 0, HF + 0.04, o.brick); q.add(new THREE.RingGeometry(0, 0.53, 9, 1, 0, PI), 0, 0.44, HF + 0.046, h.dim ? 0x24305e : 0xffe2a0, !h.dim); for (const u of [-0.36, 0, 0.36]) q.add(new THREE.PlaneGeometry(0.19, 0.25), u, 0.13, HF + 0.046, 0xffd890, true); }
  q.shell('b', TW, 1.16, TW, TX, 0, TZ, o.brick); for (const y of [0.35, 0.67, 0.99]) q.shell('tb', TW + 0.02, 0.03, TW + 0.02, TX, y, TZ, o.trim); q.shell('b', TW + 0.07, 0.54, TW + 0.07, TX, 1.16, TZ, o.trim); q.add(new THREE.ConeGeometry((TW + 0.09) * 0.7071, 0.7, 4, 1, true).rotateY(PI / 4), TX, 2.05, TZ, o.roof);
  for (let k = 0; k < 4; k++) { const g = q.sub(TX, TZ, (k * PI) / 2); g.add(new THREE.CircleGeometry(0.225, 9), 0, DY, TW / 2 + 0.04, BRASS); g.add(new THREE.CircleGeometry(0.2, 9), 0, DY, TW / 2 + 0.044, FACE, true); hand(g, DY, TW / 2 + 0.048, 0.18, 0.03, 1.05); }
}

// ---------- Âge industriel : retenir l'heure ----------

/** Fiacre et son cheval, tournés vers +x local : la caisse, les grandes roues, le cocher derrière */
function hansom(K: ModelKit, f: Lean, x: number, z: number, ry: number, c: number, coat: number) {
  const g = f.sub(x, z, ry); g.shell('b', 0.12, 0.13, 0.11, -0.04, 0.05, 0, c); g.box(0.14, 0.012, 0.125, -0.04, 0.18, 0, 0x2a2a30); g.shell('b', 0.08, 0.02, 0.1, 0.05, 0.05, 0, c); for (const s of [-1, 1]) { g.plate(0.07, 0.055, 0.003, -0.03, 0.11, s * 0.056, 0xffe2a0, true, 0, s < 0 ? PI : 0); g.tube([0.02, 0.075, s * 0.05], [0.27, 0.095, s * 0.035], 0.005, C.darkwood, false, 3); }
  for (const s of [-1, 1]) wheel(g.sub(-0.045, s * 0.07, PI / 2), 0, 0.058, 0, 0.058, -s, 0x3a2a20, BRASS, 0.014);
  horse(g.sub(0.2, 0), coat, 0x2a2018); folk(K, g, -0.12, 0, PI / 2, 0x3a3a44, { y: 0.15, sit: true, hat: 'top', hatColor: 0x26262c, R: [0.04, 0.2, 0.08], L: [-0.04, 0.2, 0.08] });
}
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), o: Look = { brick: [0xb85c40, 0xa84c42, 0xc08050][v], trim: CREAM, roof: [SLATE, 0x546a68, 0x66607a][v], co: [0x3f6a52, 0x8a3a34, 0x2f4a7a][v], glass: 0xcfe2dc, v }, S = still(K), iron = [0x4c5e58, 0x6a4640, 0x465470][v];
  lanes(f, { bed: 0x978c80, sleeper: 0x5e4836, top: 0xd2c6b0, side: 0xa89a84, edge: 0xf4eee0, buffer: RED }); flanks(f, o.brick, o.trim, o.trim);
  // la halle : arcs de fonte, ardoise en bas, un rang de verre, le milieu ouvert, le lanterneau
  const L = ZH - ZB; for (let k = 0; k < 7; k++) rib(f, ZB + 0.025 + (k * (L - 0.05)) / 6, k % 6 ? 0.034 : 0.05, k % 6 ? 0.03 : 0.045, iron);
  for (let k = 0; k < 6; k++) { const z0 = ZB + (k * L) / 6, z1 = z0 + L / 6; for (const i of [0, 1, 2, N - 3, N - 2, N - 1]) pane(f, i, z0, z1, 0.022, dk(o.roof, 0.94 + H(k * 7 + i, 41) * 0.16)); for (const i of [3, N - 4]) pane(f, i, z0 + 0.012, z1 - 0.012, 0.02, 0xc4d8d4, true); for (let i = 4; i < N - 4; i++) { const a = vault(i), b = vault(i + 1), z = (z0 + z1) / 2; f.tube([a[0], a[1], z], [b[0], b[1], z], 0.007, iron, false, 3); } }
  for (let i = 3; i <= N - 3; i++) { const [x, y] = vault(i); f.tube([x, y + 0.01, ZB], [x, y + 0.01, ZH], 0.009, iron, false, 3); }
  { const y = vault(N / 2)[1], g = f.sub(0, (ZB + ZH) / 2, PI / 2); g.shell('tb', L, 0.07, 0.16, 0, y + 0.01, 0, 0xffe2a0, true); for (let k = 0; k <= 12; k++) g.shell('tb', 0.016, 0.07, 0.17, -L / 2 + 0.01 + (k * (L - 0.02)) / 12, y + 0.01, 0, iron); g.gable(L + 0.02, 0.07, 0.24, 0, y + 0.08, 0, o.roof); }
  gableEnd(f, 1, ZH, 0.6, 0xc4d8d4, iron); gableEnd(f, -1, ZB + 0.02, 0.63, 0xc4d8d4, iron);
  [1, 2, 3].forEach((n, k) => { const g = f.sub(TRACKS[2 - k], ZB + 0.0, PI); g.shell('d', 0.14, 0.13, 0.014, 0, 0.6, 0.008, o.co); neonWord(g, `${n}`, 0, 0.624, 0.018, 1, WHITE, WHITE, false); });
  // l'hôtel, le porche et sa marquise de fonte et de verre
  wing(f, o, -1.2, -0.7, [-1.08, -0.94, -0.8], [-0.95]); wing(f, o, 0.7, 0.92, [0.8], []); pavilion(f, o); porch(f, o);
  f.box(0.09, 0.3, 0.09, -0.8, 0.74, 0.9, dk(o.brick, 0.9)); f.box(0.12, 0.03, 0.12, -0.8, 1.04, 0.9, o.trim); K.smoke(...f.w(-0.8, 1.1, 0.9), 0);
  { const z = HF + 0.05; f.add(new THREE.BoxGeometry(1.14, 0.012, 0.2), 0, 0.335, z + 0.1, 0xa8c4c0, false, 0, 0.16); for (let k = 0; k <= 8; k++) f.add(new THREE.BoxGeometry(0.012, 0.014, 0.205), -0.56 + k * 0.14, 0.338, z + 0.1, o.co, false, 0, 0.16); f.shell('b', 1.16, 0.026, 0.014, 0, 0.3, z + 0.2, o.co); for (let k = 0; k < 16; k++) f.add(new THREE.CircleGeometry(0.03, 3).rotateZ(-PI / 2), -0.54 + k * 0.072, 0.294, z + 0.206, o.co); for (const s of [-1, 1]) f.wall(0.009, 0.013, 0.3, 6, s * 0.53, 0, z + 0.18, o.co); }
  // la tour : le chef de gare s'est pendu à la grande aiguille, elle tire, il tient bon
  tower(f, o, (g) => {
    const z = TW / 2 + 0.035; dial(g, DY, z, 0.215, FACE, false);
    const piv = g.w(0, DY, z + 0.03), q = g.on(K.sway(piv, [0, 0, 1], 0.055, 1.5), piv); hand(q, DY, z + 0.03, 0.27, 0.024, 1.0); q.add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateX(PI / 2), 0, DY, z + 0.032, BRASS);
    const k = 1.35, m = up(q.sub(-0.19, z + 0.056, 0, k), DY + 0.135 - 0.226 * k); folk(S, m, 0, 0, 0, 0x2c3e6a, { legs: 0x2c3e6a, hat: 'cap', hatColor: RED, L: [-0.02, 0.222, -0.006], R: [0.024, 0.212, -0.006], step: 0.02, beard: [0x8a8a8e, 0.02, 0.034] }); for (const y of [0.085, 0.105, 0.125]) m.plate(0.006, 0.006, 0.002, 0, y, 0.018, BRASS);
  });
  // les quais : la montagne de malles et son porteur, l'adieu au mouchoir, les réverbères
  const q = up(f, QY); for (const x of [-0.45, 0.45]) for (const z of [-1.15, -0.45, 0.3]) lampPost(q, x, z, 0.26, iron);
  trunks(q, 0.45, 0, -0.1, PI / 2 + 0.1); folk(S, q, 0.45, 0.09, PI, 0x5a6a8a, { hat: 'cap', hatColor: RED, L: [-0.03, 0.12, 0.05], R: [0.03, 0.12, 0.05], step: 0.03 }); folk(S, q, -0.4, -0.78, 1.5, 0xc86a7a, { skirt: 0xa84a5e, long: true, hat: 'brim', hatColor: 0xf0d8a0 }); folk(S, q, -0.36, -0.7, 1.7, 0x4a6a4a, { hat: 'cap' }); folk(S, q, -0.52, 0.12, 1.4, 0x7a5a8a, { skirt: 0x5a4270, long: true, R: [0.06, 0.23, 0.02] }); q.box(0.034, 0.03, 0.004, -0.5, 0.235, 0.06, WHITE, false, 0.3); folk(S, q, 0.52, -0.8, -1.5, 0x3a3a44, { hat: 'top' }); bag(q, 0.45, 0, -0.72, 0.4, 0x8a5a3a); dog(q, -0.42, -0.24, 0.6, 0xe8dcc4);
  // le parvis : il court, il sème ses affaires ; le fiacre, le crieur de journaux qui montre l'horloge du doigt
  ground(f, 0, 1.3, 1.46, 0.2, 0xc8bba4, 7, -0.004, 22, 6); cobbles(f, -1.36, 1.38, 1.18, 1.46, 20, 3, 0xb4a690, 9, 0.35);
  late(S, f, -0.42, 0, 1.37, 0.1, 1.3, -1); for (const [x, z, w, d, c, a] of [[-0.66, 1.4, 0.05, 0.03, WHITE, 0.4], [-0.82, 1.36, 0.02, 0.06, 0x4a78c0, 1], [-0.98, 1.42, 0.045, 0.02, 0xe0a030, 0.2]]) mark(f, x, z, w, d, c, 0.004, a);
  hansom(S, f, 0.86, 1.38, PI, o.co, [0x7a4a2a, 0xd8d0c0, 0x3a2c24][v]); folk(S, f, 0.34, 1.4, 2.5, 0x9a6a3a, { hat: 'cap', hatColor: 0x6a5a48, R: [0.075, 0.2, 0.03] }); f.box(0.05, 0.04, 0.03, 0.31, 0.07, 1.42, WHITE); for (const x of [-1.2, 0.56]) lampPost(f, x, 1.42, 0.3, iron);
}
function far3(p: Parts, v: number) {
  const q = new Lean(p), o: Look = { brick: [0xb85c40, 0xa84c42, 0xc08050][v], trim: CREAM, roof: [SLATE, 0x546a68, 0x66607a][v], co: 0x3f6a52, glass: 0xcfe2dc, v };
  farStation(q, o, { bed: 0x978c80, top: 0xd2c6b0, rib: [0x4c5e58, 0x6a4640, 0x465470][v], cover: o.roof, glass: 0xc4d8d4 }); q.shell('b', 0.2, 0.09, ZH - ZB, 0, vault(N / 2)[1], (ZB + ZH) / 2, o.roof); q.shell('b', 0.07, 0.17, 0.05, TX - 0.19, DY - 0.17, TZ + TW / 2 + 0.08, 0x2c3e6a); q.shell('b', 0.05, 0.05, 0.05, TX - 0.19, DY, TZ + TW / 2 + 0.08, RED);
  q.shell('b', 1.14, 0.03, 0.2, 0, 0.32, HF + 0.15, o.co); q.shell('b', 2.86, 0.006, 0.36, 0, -0.004, 1.29, 0xc0b39c); blob(q, -0.42, 1.37, 0.05, 0xe8c890); q.box(0.09, 0.07, 0.04, -0.38, 0.02, 1.42, RED); q.box(0.14, 0.16, 0.12, 0.92, 0.03, 1.38, o.co); q.box(0.2, 0.1, 0.06, 0.66, 0.05, 1.38, 0x7a4a2a);
}

// ---------- Époque moderne : la voie vient de s'afficher ----------

/** Voûte de verre en losanges d'acier : le réseau blanc, et des vitres bleues ici et là */
function diagrid(f: Lean, steel: number, glass: number[], J: number, r: number, seed: number) {
  const L = ZH - ZB, P = (i: number, j: number, out = 0): V3 => { const [x, y] = vault(i), a = vault(Math.max(0, i - 1)), b = vault(Math.min(N, i + 1)), t = Math.atan2(b[1] - a[1], b[0] - a[0]); return [x - Math.sin(t) * out, y + Math.cos(t) * out, ZB + (j * L) / J]; };
  const tri = (a: V3, b: V3, c: V3, col: number, lit: boolean) => quad(f.p, f.w(...a), f.w(...b), f.w(...c), f.w(...c), col, lit, true);
  for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) {
    const odd = (i + j) % 2, a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), low = i < 2 || i > N - 3, k = i + j * N, n = Math.min(i, N - 1 - i);
    if (odd) f.tube(a, c, r, steel, false, 3); else f.tube(b, d, r, steel, false, 3);
    // (en bas, tout est vitré : c'est là qu'on ne voit rien ; en haut, presque rien, pour voir les trains)
    const q = [0.99, 0.9, 0.55, 0.16, 0.1, 0.06][n], col = glass[Math.floor(H(k, seed) * glass.length)];
    if (H(k, seed + 1) < q) { if (odd) tri(a, b, c, col, low || H(k, seed + 2) < 0.7); else tri(a, b, d, col, low || H(k, seed + 2) < 0.7); }
    if (H(k, seed + 3) < q) { if (odd) tri(a, c, d, dk(col, 0.94), low); else tri(b, c, d, dk(col, 0.94), low); }
  }
}
/** Le grand tableau des départs : quatre lignes, et la voie qui vient de s'afficher */
function board(f: Lean, y: number, z: number, amber: number) {
  f.shell('b', 1.18, 0.5, 0.05, 0, y, z, 0x1c2230); f.shell('b', 1.22, 0.026, 0.07, 0, y + 0.5, z, WHITE); f.shell('', 1.22, 0.022, 0.07, 0, y - 0.022, z, WHITE);
  for (let k = 0; k < 5; k++) { const h = y + 0.41 - k * 0.092; f.plate(0.72, 0.074, 0.003, -0.2, h, z + 0.026, 0x2c3446); f.add(new THREE.PlaneGeometry(0.1, 0.034), -0.49, h + 0.037, z + 0.031, WHITE, true); f.add(new THREE.PlaneGeometry(0.2 + H(k, 61) * 0.16, 0.034), -0.4 + 0.1 + H(k, 61) * 0.08, h + 0.037, z + 0.031, k === 2 ? 0xffd23a : amber, true); f.add(new THREE.PlaneGeometry(0.05, 0.034), 0.1, h + 0.037, z + 0.031, k === 2 ? 0xffd23a : 0x8fd0a0, k === 2 || k % 2 === 0); }
  f.plate(0.36, 0.45, 0.004, 0.385, y + 0.025, z + 0.026, 0xffd23a, true); f.plate(0.32, 0.41, 0.004, 0.385, y + 0.045, z + 0.028, 0x1c2230); neonWord(f, '3', 0.385, y + 0.09, z + 0.036, 3.9, 0xffd23a, 0xffd23a, true);
}
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), o: Look = { brick: [0xc46a4a, 0xb45850, 0xcc8c5c][v], trim: 0xf6eedc, roof: [0x5c6f88, 0x5a7878, 0x706a88][v], co: [0x2c5a9a, 0xb03a3a, 0x2a7a6a][v], glass: 0xa8d4e6, v }, S = still(K), steel = 0xf0f4f6;
  lanes(f, { bed: 0xa8a49c, sleeper: 0xc4c0b8, top: 0xd8d6d0, side: 0xb4b2ac, edge: 0xf2c84b, buffer: RED }); flanks(f, o.brick, o.trim, o.trim, 0xfff0c8);
  diagrid(f, steel, [0x9ccbe2, 0xb4dcec, 0x86b8d6, 0xc8e8f2], 8, 0.0115, 71); rib(f, ZB + 0.025, 0.05, 0.05, steel); rib(f, ZH - 0.02, 0.04, 0.04, steel); gableEnd(f, -1, ZB + 0.03, 0.63, 0xa8d4e6, steel); gableEnd(f, 1, ZH, 0.6, 0xa8d4e6, steel);
  [1, 2, 3].forEach((n, k) => { const g = f.sub(TRACKS[2 - k], ZB, PI); g.shell('d', 0.16, 0.14, 0.014, 0, 0.6, 0.008, o.co); neonWord(g, `${n}`, 0, 0.63, 0.018, 1, WHITE, WHITE, true); });
  wing(f, o, -1.2, -0.7, [-1.08, -0.94, -0.8], [-0.95]); wing(f, o, 0.7, 0.92, [0.8], []); pavilion(f, o); porch(f, o, false);
  f.add(new THREE.RingGeometry(0, 0.55, 14, 1, 0, PI), 0, 0.44, HF + 0.045, o.glass, true); for (let k = 1; k < 8; k++) { const a = (k * PI) / 8 - PI / 2; f.add(new THREE.PlaneGeometry(0.014, 0.55).translate(0, 0.275, 0), 0, 0.44, HF + 0.05, steel, false, a); }
  board(f, 0.4, HF + 0.11, 0xffb84a); f.shell('b', 1.3, 0.02, 0.24, 0, 0.345, HF + 0.16, steel); f.add(new THREE.PlaneGeometry(1.2, 0.2).rotateX(PI / 2), 0, 0.343, HF + 0.16, 0xfff0c8, true); for (const s of [-1, 1]) f.wall(0.01, 0.01, 0.345, 6, s * 0.6, 0, HF + 0.25, steel);
  tower(f, o, (g) => dial(g, DY, TW / 2 + 0.035, 0.215, FACE));
  { const piv = f.w(-1.33, 1.3, HF - 0.12), g = f.on(K.sway(piv, [0, 1, 0], 0.3, 1.2), piv); g.wall(0.006, 0.006, 0.3, 4, -1.33, 1.28, HF - 0.12, STEEL); g.box(0.2, 0.12, 0.005, -1.225, 1.45, HF - 0.12, TEAM_FLAG); }
  // les quais, vides d'un coup : bancs, écrans, un sandwich entamé, et celui qui dort encore
  const q = up(f, QY); for (const x of [-0.45, 0.45]) { for (const z of [-1.1, 0.35]) { q.wall(0.008, 0.008, 0.3, 5, x, 0, z, STEEL); q.box(0.2, 0.09, 0.02, x, 0.27, z, 0x1c2230); for (const s of [-1, 1]) q.sub(x, z, s < 0 ? PI : 0).add(new THREE.PlaneGeometry(0.17, 0.06), 0, 0.315, 0.012, 0xffb84a, true); } for (const z of [-0.75, -0.2]) { q.box(0.09, 0.012, 0.26, x, 0.05, z, o.co); q.shell('b', 0.012, 0.06, 0.26, x, 0.062, z, o.co); q.shell('t', 0.03, 0.05, 0.2, x, 0, z, STEEL); } }
  { const g = up(q, 0.075).sub(0.48, -0.2, PI / 2); g.shell('b', 0.1, 0.03, 0.055, 0, 0, 0, 0x6a8a5a); g.shell('b', 0.09, 0.024, 0.05, -0.085, 0, 0, 0x3c4a6a); g.box(0.032, 0.03, 0.034, 0.07, 0.004, 0, 0xe8b894); g.box(0.034, 0.012, 0.036, 0.075, 0.03, 0, 0x4a3426); } bag(q, 0.36, 0, -0.12, 0.3, 0x4fa860);
  // le parvis : la rivière de gens pressés, une petite qui s'envole au bout du bras de son père, et lui, à contre-courant
  ground(f, 0, 1.3, 1.46, 0.2, 0xd4cfc4, 7, -0.004, 22, 6); cobbles(f, -1.36, 1.38, 1.18, 1.46, 14, 2, 0xc2bcb0, 9, 0.3); for (const s of [-1, 1]) mark(f, s * 0.62, 1.45, 0.5, 0.012, 0xf2c84b, 0.002);
  const COATS = [0x3a78c8, 0xf2b83a, 0x4fa860, 0x8a5ac0, 0xf08a4a, 0x2f8a8a, 0xe87ab0, 0x5a6a8a, 0xf4f2ee, 0x9a6a3a];
  ([[-1.38, 1.4, 0.05], [-1.2, 1.3, 0.0], [-1.03, 1.42, 0.15], [-0.86, 1.31, 0.05], [-0.68, 1.4, 0.3], [-0.5, 1.31, 0.35], [-0.31, 1.33, 0.7], [0.32, 1.34, 2.5], [0.52, 1.28, 2.8], [0.72, 1.36, 2.85], [0.94, 1.38, 2.95]] as V3[]).forEach(([x, z, ry], k) => runner(S, f, x, 0, z, ry, COATS[k % 10], { hat: k % 5 === 2 ? 'cap' : undefined, hatColor: RED, long: k % 3 === 1, legs: [0x3c4a6a, 0x4a4a52, 0x6a5a48][k % 3], R: k % 4 ? [0.05, 0.08, -0.05] : [0.05, 0.22, 0.03] }, (g) => { if (k % 4) bag(g, 0.06, 0.012, -0.06, 0.2, COATS[(k * 3 + 1) % 10], 0.95); if (k === 4) { g.shell('b', 0.05, 0.075, 0.03, 0, 0.075, -0.034, 0x4fa860); } }));
  tilted(f, -0.98, 0.1, 1.33, 0, -1.15, (g) => folk(S, g, 0, 0, PI / 2, 0xf05a7a, { skirt: 0xf05a7a, long: true, hair: 0xd8b060, L: [-0.02, 0.21, 0.02], R: [0.02, 0.21, 0.02] })); late(S, f, 0.12, 0, 1.36, PI - 0.05);
  // le piano de la gare : lui ne part pas, il joue
  { const g = f.sub(1.18, 1.31, 0); g.shell('b', 0.24, 0.17, 0.05, 0, 0, -0.01, 0x7a3a2a); g.shell('b', 0.24, 0.014, 0.055, 0, 0.09, 0.03, 0x7a3a2a); g.plate(0.21, 0.007, 0.036, 0, 0.104, 0.034, WHITE); for (let k = 0; k < 6; k++) g.plate(0.008, 0.005, 0.02, -0.08 + k * 0.032, 0.111, 0.026, INK); g.box(0.26, 0.012, 0.065, 0, 0.17, -0.01, 0x8a4632); for (const s of [-1, 1]) g.shell('b', 0.014, 0.09, 0.014, s * 0.1, 0, 0.045, 0x7a3a2a); g.shell('b', 0.06, 0.055, 0.04, 0, 0, 0.11, 0x3a3a44); folk(S, g, 0, 0.11, PI, 0x3a78c8, { y: 0.055, sit: true, hair: 0xd8b060, long: true, L: [-0.035, 0.115, 0.075], R: [0.035, 0.115, 0.075] }); g.ball(0.02, 0.07, 0.2, -0.01, 0x9aa2b0, false, 1.3, 1, 1); g.ball(0.011, 0.093, 0.222, -0.01, 0x5a7a8a); }
}
function far4(p: Parts, v: number) {
  const q = new Lean(p), o: Look = { brick: [0xc46a4a, 0xb45850, 0xcc8c5c][v], trim: 0xf6eedc, roof: [0x5c6f88, 0x5a7878, 0x706a88][v], co: 0x2c5a9a, glass: 0xa8d4e6, v };
  farStation(q, o, { bed: 0x9a968e, top: 0xd8d6d0, rib: 0xf0f4f6, cover: 0x94c0d8, glass: 0xb4dcec });
  q.shell('b', 1.2, 0.52, 0.06, 0, 0.4, HF + 0.11, 0x1c2230); q.add(new THREE.PlaneGeometry(0.34, 0.42), 0.385, 0.66, HF + 0.145, 0xffd23a, true); for (let k = 0; k < 4; k++) q.add(new THREE.PlaneGeometry(0.6 - (k % 2) * 0.14, 0.044), -0.22, 0.52 + k * 0.1, HF + 0.145, 0xffb84a, true); q.shell('b', 1.3, 0.02, 0.24, 0, 0.345, HF + 0.16, 0xf0f4f6);
  q.shell('b', 2.86, 0.006, 0.36, 0, -0.004, 1.3, 0xd0cbc0); [-1.3, -1.0, -0.7, -0.4, 0.4, 0.72, 1.1].forEach((x, k) => blob(q, x, 1.33 + (k % 2) * 0.06, 0.04, [0x3a78c8, 0xf2b83a, 0x4fa860, 0x8a5ac0, 0xf08a4a, 0xe87ab0, 0x2f8a8a][k])); blob(q, 0.12, 1.43, 0.04, 0xe8c890); q.box(0.09, 0.07, 0.04, 0.06, 0.02, 1.47, RED);
}

// ---------- Âge futuriste : le train des étoiles ----------

/** L'anneau de lumière où tourne le train : son milieu, son rayon, sa pente (son axe penche vers l'avant et la gauche) */
const ORBIT = { c: [-0.02, 1.86, -0.16] as V3, r: 1.24, up: new THREE.Vector3(-0.17, 1, 0.24).normalize() };
/** Dessine à plat (l'avant vers +x), puis pose sur l'anneau à l'angle `a`, l'avant dans le sens de la marche, le dessus vers le ciel */
function orbit(q: Parts, base: V3, a: number, draw: (g: Lean) => void) {
  const n = ORBIT.up, e1 = new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize(), e2 = new THREE.Vector3().crossVectors(n, e1), out = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)), t = new THREE.Vector3().crossVectors(n, out), s = new Parts(); draw(new Lean(s, 0, 0, 0, 1, 0));
  const side = new THREE.Vector3().crossVectors(t, n), m = new THREE.Matrix4().makeBasis(t, n, side).setPosition(base[0] + out.x * ORBIT.r, base[1] + out.y * ORBIT.r, base[2] + out.z * ORBIT.r);
  for (const g of s.body) q.body.push(g.applyMatrix4(m)); for (const g of s.glow) q.glow.push(g.applyMatrix4(m));
}
/** La vieille locomotive, tournée vers +x : chaudière, dômes de laiton, cheminée évasée, cabine, chasse-pierres, son fanal et sa fumée d'étoiles */
function engine(g: Lean, c: number) {
  const X = (r: number, l: number, x: number, y: number, col: number, seg = 8) => g.add(new THREE.CylinderGeometry(r, r, l, seg).rotateZ(PI / 2), x, y, 0, col);
  g.shell('', 0.36, 0.03, 0.1, 0, 0.035, 0, 0x26262e); X(0.055, 0.24, 0.05, 0.125, c); X(0.06, 0.05, 0.17, 0.125, 0x26262e); for (const x of [-0.03, 0.11]) X(0.0585, 0.014, x, 0.125, BRASS);
  g.wall(0.034, 0.018, 0.075, 8, 0.165, 0.18, 0, 0x26262e); g.wall(0.037, 0.037, 0.012, 8, 0.165, 0.25, 0, RED); g.ball(0.028, 0.08, 0.185, 0, BRASS); g.ball(0.022, 0.0, 0.182, 0, BRASS);
  g.box(0.11, 0.13, 0.12, -0.12, 0.065, 0, c); g.box(0.15, 0.014, 0.15, -0.125, 0.2, 0, 0x26262e); for (const s of [-1, 1]) g.add(new THREE.PlaneGeometry(0.06, 0.05), -0.12, 0.155, s * 0.0615, 0xffe2a0, true, 0, 0, s < 0 ? PI : 0);
  for (const s of [-1, 1]) { for (const [x, r] of [[-0.09, 0.046], [0.01, 0.046], [0.1, 0.028], [0.17, 0.028]]) { g.add(new THREE.CylinderGeometry(r, r, 0.014, 8, 1, true).rotateX(PI / 2), x, r, s * 0.056, RED); g.add(new THREE.CircleGeometry(r, 8).rotateY(s < 0 ? PI : 0), x, r, s * 0.063, RED); g.add(new THREE.CircleGeometry(r * 0.4, 5).rotateY(s < 0 ? PI : 0), x, r, s * 0.066, BRASS); } g.box(0.2, 0.01, 0.008, 0.0, 0.05, s * 0.068, WHITE); }
  g.add(new THREE.ConeGeometry(0.075, 0.08, 4, 1, true).rotateZ(-PI / 2).scale(1, 0.6, 1), 0.235, 0.035, 0, RED); g.add(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 8).rotateZ(PI / 2), 0.2, 0.14, 0, BRASS); g.add(new THREE.CircleGeometry(0.021, 8).rotateY(PI / 2), 0.212, 0.14, 0, 0xfff0a0, true);
}
/** Voiture du train des étoiles : la caisse, ses fenêtres allumées, son toit bombé */
function coach(g: Lean, c: number, last: boolean) {
  g.shell('', 0.3, 0.02, 0.1, 0, 0.035, 0, 0x26262e); g.shell('bt', 0.3, 0.1, 0.105, 0, 0.055, 0, c); g.shell('tb', 0.302, 0.016, 0.107, 0, 0.075, 0, BRASS); g.add(new THREE.CylinderGeometry(0.058, 0.058, 0.31, 8, 1, false, 0, PI).rotateZ(PI / 2).scale(1, 0.7, 1), 0, 0.15, 0, 0x3a4458);
  for (const s of [-1, 1]) for (const x of [-0.1, 0, 0.1]) g.add(new THREE.PlaneGeometry(0.062, 0.042), x, 0.125, s * 0.054, 0xffe2a0, true, 0, 0, s < 0 ? PI : 0); for (const x of [-0.09, 0.09]) for (const s of [-1, 1]) g.add(new THREE.CircleGeometry(0.026, 7).rotateY(s < 0 ? PI : 0), x, 0.026, s * 0.055, 0xd8dce4);
  if (last) { g.box(0.05, 0.012, 0.1, -0.175, 0.04, 0, 0x26262e); for (const s of [-1, 1]) g.box(0.006, 0.05, 0.006, -0.196, 0.05, s * 0.045, BRASS); g.box(0.006, 0.008, 0.1, -0.196, 0.098, 0, BRASS); g.add(new THREE.CircleGeometry(0.014, 6).rotateY(-PI / 2), -0.152, 0.14, 0, 0xff4a3a, true); }
}
/** Étoile à cinq branches, à plat dans le plan x-y */
function star(r: number) { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k * PI) / 5 + PI / 2, q = k % 2 ? r * 0.45 : r; if (k) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ShapeGeometry(s); }
/** Le tour de la piste : deux rails de lumière et leurs traverses ; `n` pans */
function starRails(p: Parts, n: number, c: number, tie: number) {
  for (let k = 0; k < n; k++) orbit(p, [ORBIT.c[0], ORBIT.c[1], ORBIT.c[2]], (k * 2 * PI) / n, (g) => { const l = (2 * PI * ORBIT.r) / n; for (const s of [-1, 1]) g.shell('rl', l * 1.06, 0.013, 0.013, 0, -0.013, s * 0.05, c, 'neon'); g.shell('rlfd', 0.026, 0.006, 0.14, 0, -0.018, 0, tie); });
}
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), hue = [NEON, 0xf07ac0, 0x7af0b0][v], o: Look = { brick: [0xa85644, 0x9a4a54, 0xb07850][v], trim: WHITE, roof: [0x3c4a72, 0x5a4274, 0x33605e][v], co: hue, glass: hue, v }, S = still(K), white = 0xf6f8fa;
  lanes(f, { bed: 0x9aa2ac, sleeper: 0xd4dae0, top: 0xe4e8ec, side: 0xb0b8c2, edge: hue, buffer: RED }); for (const [x, w] of QUAIS) for (const s of [-1, 1]) if (Math.abs(x + (s * w) / 2) < 1.2) mark(f, x + s * (w / 2 - 0.022), (ZB + ZF) / 2 + 0.03, 0.02, ZF - ZB - 0.07, hue, QY + 0.004, 0, 'neon');
  flanks(f, o.brick, o.trim, o.trim);
  // la halle : de grands arcs blancs, des tuiles solaires en bas, un jardin suspendu sur chaque épaule, le milieu ouvert au ciel
  const L = ZH - ZB; for (let k = 0; k < 6; k++) rib(f, ZB + 0.035 + (k * (L - 0.07)) / 5, 0.055, 0.055, white);
  for (let k = 0; k < 5; k++) { const z0 = ZB + (k * L) / 5 + 0.03, z1 = z0 + L / 5 - 0.03; for (const i of [0, 1, N - 2, N - 1]) pane(f, i, z0, z1, 0.02, [0x2c3e78, 0x34488a, 0x263668][(k + i) % 3]); for (const i of [2, N - 3]) { pane(f, i, z0, z1, 0.024, k % 2 ? 0x6aa052 : 0x7ab05c); for (let j = 0; j < 3; j++) { const a = vault(i), b = vault(i + 1), t = 0.25 + H(k * 3 + j, i) * 0.5; f.ball(0.045 + H(j, k) * 0.03, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.02, z0 + ((j + 0.5) * (z1 - z0)) / 3, [0x5c9a4a, 0x86bc5e, 0xf08ab0][j], false, 1, 0.75, 1, 0); } } }
  for (const i of [1, 2, 3, N - 3, N - 2, N - 1]) { const [x, y] = vault(i); f.tube([x * 1.015, y + 0.026, ZB], [x * 1.015, y + 0.026, ZH], i === 1 || i === N - 1 ? 0.006 : 0.009, i === 3 || i === N - 3 ? hue : white, i === 3 || i === N - 3 ? 'neon' : false, 4); }
  gableEnd(f, -1, ZB + 0.03, 0.63, 0x3c5a8a, white, false); gableEnd(f, 1, ZH, 0.6, 0x4a6a9a, white, false); [1, 2, 3].forEach((n, k) => { const g = f.sub(TRACKS[2 - k], ZB, PI); g.shell('d', 0.16, 0.14, 0.014, 0, 0.6, 0.008, 0x26304a); neonWord(g, `${n}`, 0, 0.63, 0.018, 1, hue, hue); });
  wing(f, o, -1.2, -0.7, [-1.08, -0.94, -0.8], [-0.95]); wing(f, o, 0.7, 0.92, [0.8], []); pavilion(f, o); porch(f, o, false);
  // le porche : un vitrail de ciel étoilé, la lune, la piste du train
  { const z = HF + 0.045, y = 0.44; f.add(new THREE.RingGeometry(0, 0.55, 14, 1, 0, PI), 0, y, z, 0x24305e); f.add(new THREE.TorusGeometry(0.55, 0.012, 4, 14, PI), 0, y, z + 0.004, hue, 'neon'); f.add(new THREE.CircleGeometry(0.1, 12), 0.24, y + 0.3, z + 0.004, 0xffe8a0, true); f.add(new THREE.CircleGeometry(0.085, 10), 0.275, y + 0.325, z + 0.006, 0x24305e); for (const [x, h, r] of [[-0.36, 0.26, 0.05], [-0.14, 0.42, 0.04], [0.06, 0.2, 0.035], [0.4, 0.14, 0.035], [-0.24, 0.12, 0.03]]) f.add(star(r), x, y + h, z + 0.005, 0xffe8a0, true); f.add(new THREE.RingGeometry(0.27, 0.285, 12, 1, 0.35, 2.2), -0.02, y - 0.05, z + 0.006, hue, 'neon'); }
  { const z = HF + 0.05; f.add(new THREE.CylinderGeometry(0.62, 0.62, 0.022, 16, 1, false, -PI / 2, PI).scale(1, 1, 0.36), 0, 0.35, z, white); f.add(new THREE.TorusGeometry(0.62, 0.008, 3, 14, PI).rotateX(PI / 2).scale(1, 1, 0.36), 0, 0.35, z, hue, 'neon'); }
  tower(f, o, (g) => dial(g, DY, TW / 2 + 0.035, 0.215, FACE)); for (const a of [0, PI / 2, PI, -PI / 2]) f.sub(TX, TZ, a).add(new THREE.TorusGeometry(0.25, 0.009, 3, 16), 0, DY, TW / 2 + 0.05, hue, 'neon');
  // l'anneau et le train qui y tourne sans fin ; il a raté le départ, il court derrière
  starRails(p, 40, hue, 0xdfe6f2);
  { const c = [0x2f5a48, 0x3a4a7a, 0x7a3040][v], q = K.turn(ORBIT.c, [ORBIT.up.x, ORBIT.up.y, ORBIT.up.z], 0.022), d = 1 / ORBIT.r, a = 0.9;
    orbit(q, [0, 0, 0], a, (g) => { engine(g, c); [[0.1, 0.3, 0.034], [0.02, 0.35, 0.045], [-0.09, 0.39, 0.056], [-0.23, 0.41, 0.066], [-0.4, 0.42, 0.05]].forEach(([x, y, r]) => g.ball(r, x, y, 0, 0xf4f6fa, false, 1, 0.9, 1, 0)); });
    orbit(q, [0, 0, 0], a - 0.27 * d, (g) => { g.box(0.12, 0.09, 0.1, 0, 0.035, 0, c); g.box(0.1, 0.03, 0.08, 0, 0.115, 0, 0x26262e); }); for (let k = 0; k < 3; k++) orbit(q, [0, 0, 0], a - (0.51 + k * 0.335) * d, (g) => coach(g, [0xb8443a, 0xe0a83c, 0x3a78a8][k], k === 2)); orbit(q, [0, 0, 0], a - 1.62 * d, (g) => late(S, g, 0, 0, 0, 0, 1.35)); }
  // les étoiles du ciel, posées sur la piste comme des signaux
  for (const [k, a] of [0.4, 1.9, 3.3, 4.9].entries()) orbit(p, ORBIT.c, a, (g) => { g.wall(0.006, 0.006, 0.12, 4, 0, -0.01, 0.1, white); g.add(star(0.06), 0, 0.16, 0.1, 0xffe27a, 'neon', 0, 0, k); g.add(star(0.06), 0, 0.16, 0.1, 0xffe27a, 'neon', 0, 0, k + PI); });
  // les quais : ceux qui partent, le nez en l'air ; sur le parvis, une grand-mère et ses valises qui la suivent toutes seules
  const q = up(f, QY); for (const x of [-0.45, 0.45]) for (const z of [-1.1, -0.35, 0.35]) { q.wall(0.009, 0.014, 0.24, 5, x, 0, z, white); q.ball(0.034, x, 0.27, z, hue, 'neon', 1, 1, 1, 0); } folk(S, q, -0.5, -0.7, 1.4, 0x4a6ac0, { R: [0.06, 0.24, 0.03] }); folk(S, q, 0.5, 0.0, -1.2, 0xf08a4a, { long: true }); folk(S, q, 0.4, -0.75, 0.6, 0x5ab08a, { L: [-0.06, 0.24, 0.03] }); bag(q, -0.4, 0, -0.62, 0.4, 0xf2c84b);
  ground(f, 0, 1.3, 1.46, 0.2, 0xdfe4ea, 7, -0.004, 22, 6); for (let k = 0; k < 9; k++) mark(f, -1.2 + k * 0.3, 1.46, 0.16, 0.014, hue, 0.002, 0, 'neon');
  folk(S, f, -0.02, 1.36, PI / 2, 0xb07ad8, { skirt: 0x8a5ab0, hair: 0xe8e8ec, hat: 'brim', hatColor: 0xf08ab0, R: [0.05, 0.13, 0.05] }); f.tube([-0.02 + 0.05, 0, 1.31], [-0.02 + 0.05, 0.14, 1.31], 0.004, C.wood, false, 3); [0xd8584e, 0xf2b83a, 0x4fa860, 0x3a78c8, 0xe87ab0].forEach((c, k) => { const g = f.sub(-0.18 - k * 0.15, 1.36 + Math.sin(k * 1.9) * 0.03, -0.1 + Math.sin(k * 2.3) * 0.25), s = 1.25 - k * 0.15; for (const d of [-0.02, 0.02]) for (const e of [-0.008, 0.008]) g.shell('tb', 0.008, 0.03, 0.008, d * s, 0, e * s, INK); bag(g, 0, 0.028, 0, 0, c, s); for (const e of [-0.007, 0.007]) g.box(0.004, 0.008, 0.008, 0.039 * s, 0.028 + 0.036 * s, e, WHITE, 'neon'); });
  { const g = f.sub(0.62, 1.36, 2.6); g.ball(0.055, 0, 0.13, 0, white, false, 1, 1.15, 1); g.wall(0.03, 0.05, 0.06, 7, 0, 0.01, 0, 0xb8c0ca); g.ball(0.04, 0, 0.215, 0, white); g.box(0.05, 0.018, 0.012, 0, 0.21, 0.034, hue, 'neon'); g.box(0.05, 0.016, 0.05, 0, 0.246, 0, RED); g.tube([0.05, 0.15, 0], [0.09, 0.24, 0.02], 0.009, white, false, 4); g.tube([-0.05, 0.15, 0], [-0.075, 0.08, 0.02], 0.009, white, false, 4); }
}
function far5(p: Parts, v: number) {
  const q = new Lean(p), hue = [NEON, 0xf07ac0, 0x7af0b0][v], o: Look = { brick: [0xa85644, 0x9a4a54, 0xb07850][v], trim: WHITE, roof: [0x3c4a72, 0x5a4274, 0x33605e][v], co: hue, glass: 0x4a6a9a, v };
  farStation(q, o, { bed: 0x9aa2ac, top: 0xe4e8ec, rib: 0xf6f8fa, cover: 0x2f4282, glass: 0x74a856, dim: true }); q.add(new THREE.CircleGeometry(0.1, 8), 0.24, 0.74, HF + 0.05, 0xffe8a0, true); q.add(new THREE.TorusGeometry(0.55, 0.014, 3, 9, PI), 0, 0.44, HF + 0.05, hue, 'neon'); q.shell('b', 2.86, 0.006, 0.36, 0, -0.004, 1.3, 0xdfe4ea); q.add(new THREE.CylinderGeometry(0.62, 0.62, 0.03, 8, 1, false, -PI / 2, PI).scale(1, 1, 0.36), 0, 0.35, HF + 0.05, 0xf6f8fa);
  for (let k = 0; k < 20; k++) orbit(p, ORBIT.c, (k * PI) / 10, (g) => { g.shell('rl', 0.41, 0.014, 0.1, 0, -0.012, 0, hue, 'neon'); }); [0x2f5a48, 0xb8443a, 0xe0a83c, 0x3a78a8].forEach((c, k) => orbit(p, ORBIT.c, 0.9 - (k ? 0.18 + k * 0.335 : 0) / ORBIT.r, (g) => { g.shell('b', 0.3, 0.15, 0.11, 0, 0.02, 0, c); if (!k) { g.wall(0.035, 0.02, 0.09, 6, 0.12, 0.17, 0, INK); g.ball(0.08, -0.08, 0.38, 0, 0xf4f6fa); } else for (const s of [-1, 1]) g.add(new THREE.PlaneGeometry(0.26, 0.04), 0, 0.12, s * 0.057, 0xffe2a0, true, 0, 0, s < 0 ? PI : 0); }));
}

export function terminalModel(p: Parts, age: number, K: ModelKit, v: number) {
  const w = v % 3, q = K.far?.();
  if (age >= 5) { age5(p, K, w); if (q) far5(q, w); } else if (age === 4) { age4(p, K, w); if (q) far4(q, w); } else { age3(p, K, w); if (q) far3(q, w); }
}
