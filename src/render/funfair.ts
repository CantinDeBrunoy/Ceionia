import * as THREE from 'three';
import { Parts } from './parts';
import { type ModelKit, type V3, PI, SKIN } from './frame';
import { Lean, C, IRON, H, dk, neonWord } from './maquette';
import { folk } from './barber';
import { flames } from './fire';
import { ground, tufts, wheel } from './stable';
import { TEAM_FLAG } from './teamPaint';
import { BULBS, NEONS, balloons, canvas, flag, round, star, strand, valance } from './circus';

/**
 * La fête foraine (3 × 3) façon maquette (chantier des bâtiments détaillés, lot 14h, 25 déc. 2026), âges 3 à 5, de -1,5 à
 * 1,5, l'entrée vers +z.
 * - Âge industriel, la fête à vapeur : une seule machine entraîne tout par ses courroies, la grande roue, le carrousel et la
 *   broche à saucisses. Son chauffeur pellette tant qu'il peut. Au mât de force, la petite a envoyé la cloche au ciel.
 * - Époque moderne, le parc des gourmandises : la grande roue est une sucette, le carrousel un gâteau, la tour de chute un
 *   sucre d'orge, le grand huit boucle autour d'un beignet. À la sortie, le dentiste se frotte les mains.
 * - Âge futuriste, la borne d'arcade géante : le dragon en pixels est sorti de l'écran, le train de lumière y entre et
 *   ressort par la fente à pièces, la pince attrape les visiteurs. La championne est une grand-mère. Derrière, la femme de
 *   ménage va débrancher la borne pour son aspirateur.
 * Ce qui file (le train, la nacelle, les cabines de la grande roue) est animé par `fairground.ts`, sur `coasterPath`, `DROP` et
 * `WHEEL` d'ici : la voie est dessinée sur les mêmes points. Le feu d'artifice (`shows/fireworks.ts`) part du milieu, de
 * (±0,2, ±0,06) : ce rond reste libre.
 */
const WHITE = 0xf4f2ee, LIT = 0xffe2a0, GOLD = 0xe8b83a, STEEL = 0xc4ccd6;

/* ------------------------------------------- Ce que partage fairground.ts ------------------------------------------- */
/** Un point de la voie, et le haut du wagon à cet endroit (il penche dans les virages, il a la tête en bas dans la boucle) */
export interface Rail { p: THREE.Vector3; up: THREE.Vector3 }
type Ctl = [number, number, number, number?, number?, number?];
/** Boucle dans un plan vertical : elle avance vers -x, de `z0` à `z1`, centre (cx, cy), rayon r */
const loop = (cx: number, cy: number, r: number, z0: number, z1: number): Ctl[] => Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * PI * 2; return [cx - Math.sin(a) * r, cy - Math.cos(a) * r, z0 + (z1 - z0) * (k / 8), Math.sin(a), Math.cos(a), 0] as Ctl; });
const CTL: Record<number, Ctl[]> = {
  3: [[0.75, 0.085, 0.42], [1.1, 0.09, 0.42], [1.36, 0.26, 0.2], [1.38, 0.62, -0.3], [1.34, 0.95, -0.82], [1.12, 0.86, -1.26], [0.72, 0.4, -1.38], [0.32, 0.17, -1.3], [0.13, 0.42, -1.0], [0.34, 0.52, -0.72], [0.72, 0.28, -0.76], [1.02, 0.42, -0.58], [0.98, 0.4, -0.22], [0.66, 0.2, -0.1], [0.42, 0.1, 0.1], [0.5, 0.088, 0.36]],
  4: [[0.42, 0.09, -0.35], [0.4, 0.16, -0.68], [0.46, 0.58, -1.06], [0.78, 0.98, -1.34], [1.14, 0.9, -1.28], [1.37, 0.42, -0.86], [1.36, 0.13, -0.35], [1.32, 0.095, 0.1], [1.14, 0.09, 0.29], ...loop(0.84, 0.39, 0.3, 0.3, 0.13), [0.56, 0.092, 0.08], [0.43, 0.09, -0.1]],
  5: [[0.72, 0.09, 0.42], [0.86, 0.09, 0.7], [1.18, 0.1, 0.7], [1.38, 0.24, 0.36], [1.38, 0.62, -0.2], [1.26, 1.06, -0.84], [0.96, 1.22, -1.24], [0.6, 1.0, -1.3], [0.4, 0.52, -0.95], [0.42, 0.34, -0.5], [0.36, 0.52, 0.16], [0.1, 0.86, 0.5], [-0.34, 1.02, 0.42], [-0.56, 0.98, 0.0], [-0.6, 0.94, -0.5], [-0.6, 0.8, -0.86], [-0.42, 0.24, -0.92], [-0.08, 0.1, -0.76], [0.26, 0.09, -0.62], [0.58, 0.09, -0.3], [0.7, 0.088, 0.08]],
};
const STEPS: Record<number, number> = { 3: 69, 4: 74, 5: 92 }, BANK: Record<number, number> = { 3: 0.05, 4: 0.12, 5: 0.16 };
const paths = new Map<number, Rail[]>();
/** La voie des montagnes russes, fermée, dans le repère du modèle ; elle part de la gare, son point le plus bas */
export function coasterPath(age: number): Rail[] {
  const a = Math.max(3, Math.min(5, age)), old = paths.get(a); if (old) return old;
  const c = CTL[a], n = STEPS[a], pos = new THREE.CatmullRomCurve3(c.map((q) => new THREE.Vector3(q[0], q[1], q[2])), true, 'centripetal'), up = new THREE.CatmullRomCurve3(c.map((q) => (q[3] === undefined ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(q[3], q[4], q[5]))), true);
  const out = Array.from({ length: n }, (_, k): Rail => {
    const p = pos.getPoint(k / n), t = pos.getTangent(k / n), u = up.getPoint(k / n), A = pos.getPoint((k + n - 1) / n % 1), B = pos.getPoint((k + 1) / n % 1), d = p.distanceTo(B) * p.distanceTo(A) || 1;
    // le virage penche la voie vers le dedans
    const w = BANK[a] * Math.max(0, u.y); u.x += ((A.x + B.x - 2 * p.x) / d) * w; u.z += ((A.z + B.z - 2 * p.z) / d) * w;
    return { p, up: u.addScaledVector(t, -u.dot(t)).normalize() };
  });
  paths.set(a, out); return out;
}
/** La tour de chute (4) et la pince (5) : l'axe, la hauteur basse et haute de ce qui tombe ; pas de tour à l'âge industriel */
export const DROP: Record<number, { x: number; z: number; lo: number; hi: number }> = { 4: { x: 0.1, z: -1.24, lo: 0.12, hi: 1.36 }, 5: { x: 0.92, z: -0.36, lo: 0.3, hi: 0.72 } };
/** La grande roue : son moyeu, son rayon, ses cabines, sa vitesse (tours par seconde) ; pas de roue à l'âge futuriste */
export const WHEEL: Record<number, { x: number; y: number; z: number; r: number; n: number; speed: number }> = { 3: { x: -0.7, y: 0.86, z: -0.96, r: 0.64, n: 10, speed: 0.03 }, 4: { x: -0.8, y: 0.92, z: -0.98, r: 0.62, n: 10, speed: 0.03 } };

/** Une cabine de la grande roue, pendue en (0, 0, 0), et ses passagers */
export function cabin(p: Parts, age: number, k: number) {
  const f = new Lean(p, 0, 0, 0, 1, 0), wear = [0xd84a3e, 0x3c6ab8, 0x4fa860, 0xf2c23a, 0xb45ad8][k % 5];
  if (age === 3) {
    // une nacelle de bois sous son petit dais rayé
    const c = [0xc8402e, 0x2f5f9a, 0xe0a63a, 0x3f7f56, 0x8a4a8a][k % 5];
    f.wall(0.012, 0.075, 0.03, 8, 0, -0.03, 0, c); f.wall(0.075, 0.07, 0.012, 8, 0, -0.042, 0, 0xf4e8c8); for (const s of [-1, 1]) f.box(0.005, 0.1, 0.005, s * 0.055, -0.135, 0, GOLD);
    f.cup(0.066, 0.05, 0.045, 8, 0, -0.172, 0, c); f.wall(0.068, 0.068, 0.01, 8, 0, -0.13, 0, GOLD);
  } else {
    // un petit gâteau : la caissette plissée ; le glaçage sert de toit
    const c = [0xf7a8c8, 0x9adcf0, 0xfff0a8, 0xb8f0b0, 0xd8b0f0][k % 5];
    f.ball(0.07, 0, -0.012, 0, c, 'neon', 1, 0.62, 1); f.ball(0.02, 0, 0.036, 0, 0xe0283a, 'neon'); for (const s of [-1, 1]) f.box(0.006, 0.09, 0.006, s * 0.05, -0.12, 0, WHITE);
    f.cup(0.07, 0.05, 0.055, 9, 0, -0.17, 0, [0x8a5a3a, 0xd84a8a, 0x3a8ab8][k % 3]);
  }
  for (const s of [-1, 1]) { if (k % 3 === 2 && s > 0) continue; f.box(0.032, 0.04, 0.026, s * 0.024, -0.135, 0, s > 0 ? wear : dk(wear, 0.7)); f.box(0.024, 0.026, 0.024, s * 0.024, -0.095, 0, SKIN[(k + (s > 0 ? 1 : 0)) % 4]); f.box(0.026, 0.01, 0.026, s * 0.024, -0.07, 0, [0x3a2a20, 0x8a5a30, 0xd8b060][(k + s + 1) % 3]); }
}

/** Un wagon, avant vers +z, posé sur la voie */
export function wagon(p: Parts, age: number, i: number) {
  const f = new Lean(p, 0, 0, 0, 1, 0);
  const seat = (z: number, y: number, k: number) => { for (const x of [-0.017, 0.017]) { const c = [0x3a5a8a, 0x8a3a3a, 0xf4f2ee, 0x4a6a3a, 0xe0a63a][(k + (x > 0 ? 2 : 0)) % 5]; f.box(0.024, 0.032, 0.02, x, y, z, c); f.box(0.02, 0.02, 0.02, x, y + 0.034, z, SKIN[(k + (x > 0 ? 1 : 0)) % 4]); f.box(0.022, 0.008, 0.022, x, y + 0.052, z, [0x3a2a20, 0x8a5a30, 0xd8b060][(k + (x > 0 ? 1 : 0)) % 3]); for (const s of [-1, 1]) f.box(0.006, 0.04, 0.006, x + s * 0.012, y + 0.026, z + 0.004, c, false, -s * 0.25); } };
  if (age === 3) {
    // le train est un serpent de mer : la tête devant, la queue derrière
    const c = 0x3f7f56, d = 0xe8c66a; f.box(0.076, 0.036, 0.084, 0, 0.01, 0, c); f.box(0.08, 0.01, 0.088, 0, 0.044, 0, d); f.box(0.08, 0.008, 0.088, 0, 0.012, 0, d); seat(-0.012, 0.046, i);
    if (!i) { f.tube([0, 0.03, 0.04], [0, 0.085, 0.075], 0.02, c, false, 6); f.box(0.042, 0.032, 0.06, 0, 0.075, 0.092, c); f.box(0.034, 0.006, 0.05, 0, 0.082, 0.1, 0xd84a3e); for (const s of [-1, 1]) { f.ball(0.011, s * 0.015, 0.112, 0.082, WHITE); f.box(0.007, 0.007, 0.005, s * 0.015, 0.108, 0.092, 0x1c1c22); } f.cone(0.012, 0.03, 4, 0, 0.105, 0.062, d); }
    if (i === 3) f.tube([0, 0.03, -0.04], [0, 0.09, -0.085], 0.012, c, false, 5);
  } else if (age === 4) {
    // des bonbons dans leur papier : un tonneau rose, bleu, jaune ou vert, noué devant et derrière
    const c = [0xff6aa8, 0x4ab8f0, 0xffd23a, 0x7ad87a][i % 4]; f.box(0.076, 0.034, 0.08, 0, 0.01, 0, c); f.box(0.08, 0.01, 0.084, 0, 0.042, 0, WHITE); for (const u of [-0.026, 0.026]) f.box(0.0775, 0.03, 0.01, 0, 0.012, u, WHITE); seat(-0.01, 0.046, i);
    if (!i) { f.ball(0.036, 0, 0.03, 0.045, c, false, 1, 0.8, 0.8); f.add(new THREE.ConeGeometry(0.035, 0.03, 6, 1, true).rotateX(-PI / 2), 0, 0.03, 0.08, WHITE); }
  } else {
    // un train de lumière : la coque sombre, le nez et les bandes au néon
    f.box(0.076, 0.03, 0.082, 0, 0.01, 0, 0x2a2c48); for (const s of [-1, 1]) f.box(0.006, 0.01, 0.084, s * 0.04, 0.026, 0, 0x4ae8ff, 'neon'); seat(-0.01, 0.04, i + 1); f.box(0.07, 0.006, 0.006, 0, 0.036, 0.042, 0xff4aa8, 'neon');
    if (!i) { f.add(new THREE.ConeGeometry(0.05, 0.07, 4, 1).rotateY(PI / 4).rotateX(PI / 2).scale(1, 0.5, 1), 0, 0.026, 0.075, 0x4ae8ff, 'neon'); }
    if (i === 3) f.box(0.05, 0.012, 0.006, 0, 0.02, -0.044, 0xff4a4a, 'neon');
  }
}

/** Ce qui monte et tombe : le beignet et ses sièges autour du sucre d'orge (4), la pince et le visiteur qu'elle tient (5) */
export function dropper(p: Parts, age: number) {
  const f = new Lean(p, 0, 0, 0, 1, 0);
  if (age === 4) {
    f.add(new THREE.TorusGeometry(0.115, 0.045, 7, 16).rotateX(PI / 2).scale(1, 0.8, 1), 0, 0.03, 0, 0xc98a4a); f.add(new THREE.TorusGeometry(0.115, 0.044, 6, 16, PI * 2).rotateX(PI / 2).scale(1.02, 0.6, 1.02), 0, 0.044, 0, 0xff8ac0, 'neon');
    for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2, g = f.sub(Math.sin(a) * 0.17, Math.cos(a) * 0.17, a); g.box(0.034, 0.05, 0.012, 0, -0.01, -0.012, WHITE); g.box(0.03, 0.038, 0.024, 0, -0.005, 0.006, [0xd84a3e, 0x3a6ab8, 0x4fa860, 0xf2c23a][k % 4]); g.box(0.022, 0.022, 0.022, 0, 0.035, 0.006, SKIN[k % 4]); for (const s of [-1, 1]) { g.box(0.006, 0.04, 0.006, s * 0.016, 0.03, 0.006, SKIN[k % 4], false, -s * 0.3); g.box(0.01, 0.036, 0.012, s * 0.008, -0.042, 0.014, 0x3c3c48); } }
  } else {
    // trois griffes chromées ; dedans, un monsieur très étonné
    f.cyl(0.006, 0.006, 0.5, 4, 0, 0.12, 0, STEEL); f.cup(0.03, 0.05, 0.05, 8, 0, 0.08, 0, STEEL); f.wall(0.052, 0.052, 0.012, 8, 0, 0.078, 0, 0xff4aa8, 'neon');
    for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2 + 0.4, q = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]; f.tube(q(0.035, 0.085), q(0.085, 0.03), 0.009, STEEL, false, 5); f.tube(q(0.085, 0.03), q(0.075, -0.05), 0.009, STEEL, false, 5); f.tube(q(0.075, -0.05), q(0.04, -0.085), 0.008, STEEL, false, 5); }
    f.box(0.05, 0.062, 0.034, 0, -0.04, 0, 0xf2c23a); f.box(0.03, 0.032, 0.03, 0, 0.024, 0, SKIN[1]); f.box(0.032, 0.012, 0.032, 0, 0.052, 0, 0x3a2a20); for (const s of [-1, 1]) { f.box(0.012, 0.055, 0.014, s * 0.034, 0.012, 0, 0xf2c23a, false, -s * 0.7); f.tube([s * 0.012, -0.035, 0], [s * 0.026, -0.09, s * 0.016], 0.01, 0x3a4a6a, false, 4); }
  }
}

/* ------------------------------------------- La voie, le carrousel ------------------------------------------- */
/** La voie sur les points mêmes du train : deux rails, les traverses, la poutre d'acier (`spine`) */
function track(f: Lean, path: Rail[], rail: number, tie: number, spine: number | null, glow: false | 'neon' = false, every = 1, skip: (r: Rail) => boolean = () => false) {
  const n = path.length, T = path.map((r, k) => { const d = path[(k + 1) % n].p.clone().sub(path[(k + n - 1) % n].p).normalize(), s = new THREE.Vector3().crossVectors(r.up, d).normalize(); return (x: number, y: number): V3 => [r.p.x + s.x * x + r.up.x * y, r.p.y + s.y * x + r.up.y * y, r.p.z + s.z * x + r.up.z * y]; });
  for (let k = 0; k < n; k++) {
    if (skip(path[k])) continue; const a = T[k], b = T[(k + 1) % n];
    for (const s of [-1, 1]) f.tube(a(s * 0.028, 0.008), b(s * 0.028, 0.008), 0.0072, rail, glow, 3);
    if (spine !== null) f.tube(a(0, -0.024), b(0, -0.024), 0.0135, spine, false, 3);
    if (k % every === 0) f.tube(a(-0.042, spine === null ? 0 : -0.006), a(0.042, spine === null ? 0 : -0.006), 0.007, tie, false, 3);
  }
}

/** Cheval de bois sur sa barre torsadée, au bord du plateau, tourné dans le sens de la marche */
function mount(T: Lean, a: number, r: number, y: number, coat: number, trim: number, top: number, rider: number | null, neon = false) {
  const g = T.sub(Math.sin(a) * r, Math.cos(a) * r, a), G = neon ? 'neon' as const : false; g.cyl(0.005, 0.005, top - 0.03, 4, 0, 0.03, 0, GOLD);
  g.ball(1, 0, y, 0, coat, G, 0.058, 0.03, 0.026); g.tube([0.04, y + 0.008, 0], [0.066, y + 0.06, 0], 0.018, coat, G, 5); g.box(0.045, 0.024, 0.024, 0.082, y + 0.052, 0, coat, G, -0.45); g.box(0.012, 0.05, 0.01, 0.046, y + 0.024, 0, trim, false, -0.42); g.box(0.045, 0.012, 0.056, -0.004, y + 0.022, 0, trim);
  for (const [u, w] of [[0.036, 0.6], [-0.036, -0.6]]) for (const s of [-1, 1]) g.tube([u, y - 0.014, s * 0.014], [u + w * 0.05 * (s > 0 ? 1 : 0.55), y - 0.066, s * 0.014], 0.0065, coat, G, 3); g.tube([-0.052, y + 0.008, 0], [-0.082, y - 0.03, 0], 0.009, trim, false, 4);
  if (rider !== null) { g.box(0.03, 0.042, 0.032, -0.008, y + 0.032, 0, rider); g.box(0.024, 0.026, 0.024, -0.008, y + 0.075, 0, SKIN[Math.round(a * 7) % 4]); g.box(0.026, 0.01, 0.026, -0.01, y + 0.1, 0, [0x3a2a20, 0x8a5a30, 0xd8b060][Math.round(a * 5) % 3]); }
}

export function funfairModel(p: Parts, age: number, K: ModelKit, v: number) { [age3, age4, age5][Math.max(3, Math.min(5, age)) - 3](p, K, ((v % 3) + 3) % 3); }

/* ------------------------------------------- Âge industriel : la fête à vapeur ------------------------------------------- */
const FAIR3 = [[0xc8402e, 0xf4e0b4, 0x2f5f9a], [0x2f7a5a, 0xf4e0b4, 0xc8402e], [0x2f5f9a, 0xf4e0b4, 0xe0a63a]];

function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), [A, B, D] = FAIR3[v], SAND = 0xd6bd88, WOOD = 0xb08a5c, DARK = 0x6a4e38;
  ground(f, 0, 0.1, 0.98, 1.24, SAND, 71, -0.004, 30, 3); ground(f, 0.86, 0.5, 0.56, 0.3, dk(SAND, 0.96), 73, -0.002, 20, 3);
  bigWheel3(f, K, A, B, D); engine(f, K, A, D); carousel3(f, K, A, B, D); coaster3(f, K, A, B, WOOD, DARK); striker(f, K, A, D, WOOD); gate3(f, A, B, D);
  // le rond du milieu : les mortiers de l'artificier, qui dort contre sa caisse
  for (let k = 0; k < 6; k++) f.cup(0.022, 0.022, 0.07 + (k % 3) * 0.012, 6, -0.075 + (k % 3) * 0.075, 0, k > 2 ? 0.045 : -0.045, IRON); f.shell('b', 0.24, 0.03, 0.15, 0, 0, 0, DARK);
  // l'étal de confiserie : le dais rayé, les pommes d'amour, le marchand
  { const g = f.sub(0.52, 1.14, 0.72); g.box(0.36, 0.13, 0.15, 0, 0, 0, A); g.box(0.4, 0.014, 0.19, 0, 0.13, 0, WOOD); for (let k = 0; k < 5; k++) { g.plate(0.036, 0.13, 0.004, -0.144 + k * 0.072, 0, 0.076, B); } for (const s of [-1, 1]) g.cyl(0.007, 0.007, 0.36, 4, s * 0.17, 0, 0.09, GOLD); for (const s of [-1, 1]) g.cyl(0.007, 0.007, 0.42, 4, s * 0.17, 0, -0.09, GOLD);
    for (let k = 0; k < 8; k++) { const x = -0.175 + k * 0.05; g.add(new THREE.PlaneGeometry(0.05, 0.25).rotateX(-1.27), x, 0.395, 0.0, k % 2 ? B : A, 'neon'); g.add(new THREE.CircleGeometry(0.025, 6, PI, PI), x, 0.36, 0.12, k % 2 ? B : A, 'neon'); }
    for (let k = 0; k < 6; k++) { g.cyl(0.0025, 0.0025, 0.04, 3, -0.14 + k * 0.03, 0.144, 0.05, WOOD); g.ball(0.014, -0.14 + k * 0.03, 0.194, 0.05, 0xd8202a); } g.cup(0.04, 0.03, 0.05, 8, 0.1, 0.144, 0.04, C.metal); g.ball(0.05, 0.1, 0.215, 0.04, 0xffc0dc, 'neon', 1, 0.85, 1);
    folk(K, g, 0, -0.14, 0, WHITE, { hat: 'top', hatColor: WHITE, apron: B, L: [-0.05, 0.16, 0.05], R: [0.06, 0.17, 0.07] });
    folk(K, g, -0.1, 0.24, PI, D, { hair: 0x8a5a30, R: [0.03, 0.17, 0.07] }); folk(K, g.sub(0.06, 0.25, PI, 0.75), 0, 0, 0, 0xe0a63a, { hair: 0xd8b060, long: true, skirt: 0xe0a63a, L: [-0.04, 0.2, 0.03], R: [0.04, 0.2, 0.03] }); }
  // le marchand de ballons, les amoureux, le chien qui a volé les saucisses
  { const c = folk(K, f, -0.28, 0.92, 0.5, 0x5a5a68, { hat: 'top', beard: [0x4a3a2a, 0.02], R: [0.06, 0.19, 0.03] }); balloons(c, 0.06, 0.19, 0.03, [0xe84a3a, 0xf2c23a, 0x3c7fd8, 0x4fa860, 0xf07ab8, 0xf2efe8, 0xf28a3c], 0.24); }
  folk(K, f, 0.14, 0.62, PI + 0.3, 0x3a3a4a, { hat: 'top' }); folk(K, f, 0.2, 0.66, PI + 0.1, 0xb05a78, { skirt: 0xb05a78, hat: 'brim', hatColor: 0xf0dca0 });
  for (const [x, z] of [[-0.46, 1.38], [0.36, 1.4], [0.3, -0.34], [-0.34, 0.36]]) { f.cyl(0.009, 0.014, 0.46, 5, x, 0, z, IRON); f.box(0.036, 0.045, 0.036, x, 0.46, z, 0xfff0c0, true); f.cone(0.034, 0.03, 4, x, 0.505, z, IRON); }
  strand(f, [-0.46, 0.5, 1.38], [-0.34, 0.5, 0.36], 11, 0.07, BULBS); strand(f, [-0.34, 0.5, 0.36], [0.3, 0.5, -0.34], 10, 0.07, BULBS, true, 0.012, 0x5a5048, 2); strand(f, [0.36, 0.5, 1.4], [0.3, 0.5, -0.34], 17, 0.1, BULBS, true, 0.012, 0x5a5048, 1);
  tufts(f, [[-1.42, 1.4], [1.4, 1.42], [-1.42, 0.42], [1.44, 0.56], [-1.4, -1.42], [0.0, -1.4]]);
  if (K.far) far3(K.far(), v);
}

/** La grande roue de fonte : deux jantes, les rayons, les ampoules ; ses cabines sont animées par fairground.ts */
function bigWheel3(f: Lean, K: ModelKit, A: number, B: number, D: number) {
  const { x, y, z, r, n, speed } = WHEEL[3], FR = 0xf0e2c0;
  for (const d of [-1, 1]) { for (const s of [-1, 1]) f.tube([x + s * 0.4, 0, z + d * 0.17], [x, y, z + d * 0.11], 0.017, A, false, 5); f.tube([x - 0.24, y * 0.4, z + d * 0.15], [x + 0.24, y * 0.4, z + d * 0.15], 0.009, A, false, 4); }
  f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 8).rotateX(PI / 2), x, y, z, GOLD);
  const w = f.w(x, y, z), W = f.on(K.turn(w, [0, 0, 1], speed), w), at = (a: number, q: number, u: number): V3 => [x - Math.sin(a) * q, y + Math.cos(a) * q, z + u];
  for (const d of [-1, 1]) {
    for (const [q, t, m, c] of [[r, 0.014, 24, A], [r * 0.62, 0.009, 14, D]] as const) for (let k = 0; k < m; k++) W.tube(at((k / m) * PI * 2, q, d * 0.075), at(((k + 1) / m) * PI * 2, q, d * 0.075), t, c, q === r ? 'neon' : false, 3);
    for (let k = 0; k < n; k++) W.tube(at((k / n) * PI * 2, 0.05, d * 0.075), at((k / n) * PI * 2, r, d * 0.075), 0.006, FR, false, 3);
  }
  for (let k = 0; k < n; k++) W.tube(at((k / n) * PI * 2, r, -0.075), at((k / n) * PI * 2, r, 0.075), 0.006, GOLD, false, 4);
  // le soleil du moyeu, les ampoules de la jante et des rayons
  W.add(star(0.16, 0.12), x, y, z + 0.135, GOLD); W.add(new THREE.CircleGeometry(0.1, 12), x, y, z + 0.139, B); W.add(star(0.07), x, y, z + 0.143, A); W.add(star(0.16, 0.12).rotateY(PI), x, y, z - 0.135, GOLD);
  for (let k = 0; k < 20; k++) { const q = at(((k + 0.5) / 20) * PI * 2, r + 0.012, 0.09); W.add(new THREE.OctahedronGeometry(0.014, 0), q[0], q[1], q[2], BULBS[k % 5], true); }
  for (let k = 0; k < n; k++) { const q = at((k / n) * PI * 2, r * 0.8, 0.084); if (k % 2) W.add(new THREE.OctahedronGeometry(0.013, 0), q[0], q[1], q[2], BULBS[k % 5], true); }
  // la poulie du moyeu, le quai d'embarquement
  f.add(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 14).rotateX(PI / 2), x, y, z - 0.2, C.darkwood); f.box(0.5, 0.05, 0.26, x, 0, z + 0.02, C.wood); f.box(0.3, 0.025, 0.12, x, 0, z + 0.2, C.wood);
  folk(K, f, x + 0.32, z + 0.26, 0.4, D, { hat: 'cap', hatColor: IRON, R: [0.05, 0.13, 0.05] });
}

/** La machine à vapeur qui entraîne tout : la chaudière, la cheminée, le grand volant, les courroies, le chauffeur épuisé */
function engine(f: Lean, K: ModelKit, A: number, D: number) {
  const x = -0.98, z = -0.24, GREEN = [0x2f6a4a, 0x8a2f2a, 0x2a4a7a][D % 3], y = 0.2;
  // la chaudière couchée, cerclée d'or, sur ses quatre roues ; le foyer rouge à droite
  f.add(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 12, 1, true).rotateZ(PI / 2), x, y, z, GREEN); for (const u of [-0.18, -0.05, 0.08]) f.add(new THREE.CylinderGeometry(0.104, 0.104, 0.018, 12, 1, true).rotateZ(PI / 2), x + u, y, z, GOLD); f.add(new THREE.CircleGeometry(0.1, 12).rotateY(-PI / 2), x - 0.21, y, z, IRON); f.add(star(0.06).rotateY(-PI / 2), x - 0.215, y, z, GOLD);
  f.box(0.15, 0.24, 0.22, x + 0.25, 0.07, z, IRON); f.box(0.17, 0.016, 0.24, x + 0.25, 0.31, z, GOLD); f.box(0.01, 0.1, 0.12, x + 0.328, 0.09, z, 0xff8a3a, true); flames(f, x + 0.35, 0.1, z, 0.5, 3, 5);
  for (const s of [-1, 1]) { wheel(f, x - 0.13, 0.075, z + s * 0.12, 0.075, A, 4); wheel(f, x + 0.26, 0.09, z + s * 0.14, 0.09, A, 4); }
  f.cyl(0.032, 0.04, 0.34, 8, x - 0.15, y + 0.09, z, IRON); f.wall(0.058, 0.034, 0.05, 8, x - 0.15, y + 0.42, z, GOLD); K.smoke(...f.w(x - 0.15, y + 0.54, z), 0); f.cyl(0.02, 0.026, 0.05, 6, x + 0.02, y + 0.09, z, GOLD);
  // le dais rayé et ses ampoules, comme une locomobile de foire
  for (const u of [-0.06, 0.32]) for (const s of [-1, 1]) f.cyl(0.006, 0.006, 0.24, 4, x + u, 0.32, z + s * 0.11, GOLD); for (let k = 0; k < 7; k++) f.box(0.062, 0.014, 0.28, x - 0.056 + k * 0.062, 0.56, z, k % 2 ? 0xf4e0b4 : A, 'neon'); for (let k = 0; k < 8; k++) f.add(new THREE.OctahedronGeometry(0.012, 0), x - 0.08 + k * 0.061, 0.55, z + 0.145, BULBS[k % 5], true);
  // le grand volant (une pièce qui tourne), devant, bien en vue
  const V: V3 = [x + 0.1, 0.39, z + 0.175], w = f.w(...V), S = f.on(K.turn(w, [0, 0, 1], 0.6), w); for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2, b = ((k + 1) / 14) * PI * 2; S.tube([V[0] + Math.sin(a) * 0.17, V[1] + Math.cos(a) * 0.17, V[2]], [V[0] + Math.sin(b) * 0.17, V[1] + Math.cos(b) * 0.17, V[2]], 0.018, A, false, 4); } for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; S.tube([V[0], V[1], V[2]], [V[0] + Math.sin(a) * 0.17, V[1] + Math.cos(a) * 0.17, V[2]], 0.01, GOLD, false, 3); }
  f.add(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 6).rotateX(PI / 2), V[0], V[1], z - 0.05, C.metal);
  // les courroies : à la roue par-dessus, au carrousel et à la broche par-devant
  const belt = (a: V3, ra: number, b: V3, rb: number, c = 0x4a3428) => { const d = Math.atan2(b[1] - a[1], b[0] - a[0]); for (const s of [-1, 1]) f.tube([a[0] - Math.sin(d) * ra * s, a[1] + Math.cos(d) * ra * s, a[2]], [b[0] - Math.sin(d) * rb * s, b[1] + Math.cos(d) * rb * s, b[2]], 0.009, c, false, 4); };
  const W = WHEEL[3]; belt([V[0], V[1], z - 0.25], 0.06, [W.x, W.y, W.z + 0.19], 0.12);
  belt([V[0], V[1], z + 0.215], 0.055, [x + 0.52, 0.2, z + 0.215], 0.05); f.add(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 10).rotateX(PI / 2), V[0], V[1], z + 0.215, C.darkwood);
  // la broche à saucisses, tournée par la vapeur ; le chien qui attend
  { const u = x + 0.52, q = z + 0.28; f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10).rotateX(PI / 2), u, 0.2, z + 0.215, C.darkwood); for (const d of [0, 0.22]) f.tube([u, 0, q + d], [u, 0.21, q + d], 0.008, IRON, false, 4); f.tube([u, 0.2, q - 0.06], [u, 0.2, q + 0.24], 0.005, C.metal, false, 4); for (let k = 0; k < 4; k++) f.add(new THREE.CapsuleGeometry(0.017, 0.03, 2, 6).rotateX(PI / 2), u, 0.2, q + 0.035 + k * 0.05, 0xb0543a); f.box(0.08, 0.02, 0.2, u, 0, q + 0.11, 0x4a3428); flames(f, u, 0.03, q + 0.11, 0.6, 4, 9); }
  // le chauffeur, sa pelle, son tas de charbon ; il sue
  f.ball(0.1, x + 0.36, 0.0, z - 0.2, 0x2a2a2e, false, 1.2, 0.6, 1); f.ball(0.06, x + 0.46, 0.0, z - 0.16, 0x34343a, false, 1, 0.7, 1);
  folk(K, f, x + 0.44, z + 0.02, -PI / 2, 0xd8c8a8, { hat: 'cap', hatColor: 0x2a2a30, legs: 0x3a4a6a, step: 0.03, L: [-0.02, 0.11, 0.07], R: [0.04, 0.14, 0.05], work: { s: 1, amp: 0.6, freq: 1.7, tool: (h, m) => { h.tube([m[0], m[1] + 0.03, m[2] - 0.03], [m[0] - 0.02, m[1] - 0.06, m[2] + 0.09], 0.005, C.wood, false, 4); h.box(0.045, 0.012, 0.05, m[0] - 0.02, m[1] - 0.075, m[2] + 0.11, 0x3a3a40); } } });
}

/** Le carrousel : le socle, les chevaux de bois, la colonne à miroirs, le dais rayé ; sa courroie file au ras du sol */
function carousel3(f: Lean, K: ModelKit, A: number, B: number, D: number) {
  const x = -0.92, z = 0.84, R = 0.42;
  f.cup(R + 0.05, R + 0.07, 0.025, 20, x, 0, z, 0xb8a888);
  const w = f.w(x, 0, z), T = f.on(K.turn(w, [0, 1, 0], 0.09), w).sub(x, z);
  const S = f.sub(x, z); S.cup(R, R, 0.024, 20, 0, 0.025, 0, 0xe8c66a); S.wall(0.075, 0.09, 0.4, 8, 0, 0.045, 0, A); for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * PI * 2; S.add(new THREE.PlaneGeometry(0.042, 0.13).rotateY(a), Math.sin(a) * 0.08, 0.26, Math.cos(a) * 0.08, 0xffe8c0, true); S.add(new THREE.PlaneGeometry(0.056, 0.15).rotateY(a), Math.sin(a) * 0.078, 0.26, Math.cos(a) * 0.078, GOLD); }
  const coats = [WHITE, 0x8a5a3a, 0xe8d8b8, 0x3a3a42]; for (let k = 0; k < 7; k++) mount(T, (k / 7) * PI * 2, 0.315, 0.145 + (k % 3) * 0.028, coats[k % 4], [A, D, GOLD][k % 3], 0.43, k % 3 === 1 ? null : [D, 0xe0a63a, 0x7f9f5a, 0xb05a78][k % 4]);
  const M = round([[R + 0.05, 0.44], [R * 0.6, 0.56], [0.05, 0.7]], 16); canvas(T, M, (i) => (i % 2 ? B : A), 'neon'); valance(T, M, 0.06, (i) => (i % 2 ? A : GOLD), false, 0, 0, 0.002); S.add(new THREE.CircleGeometry(R + 0.04, 16).rotateX(PI / 2), 0, 0.437, 0, 0xc8a878);
  for (let k = 0; k < 16; k++) { const a = -PI / 16 + (k / 16) * PI * 2; S.add(new THREE.OctahedronGeometry(0.015, 0), Math.sin(a) * (R + 0.056), 0.445, Math.cos(a) * (R + 0.056), BULBS[k % 5], true); } S.ball(0.035, 0, 0.72, 0, GOLD);
  flag(f, x, 0.73, z, 0.16, 0.14, TEAM_FLAG, GOLD);
  // la courroie : du cabestan de la machine au tour du socle
  for (const s of [-1, 1]) f.tube([x + s * 0.03 + 0.04, 0.04, z - 0.98], [x + s * 0.4, 0.03, z - 0.27], 0.008, 0x4a3428, false, 4); f.cup(0.05, 0.05, 0.07, 10, x + 0.04, 0, z - 0.98, C.darkwood);
  // deux qui regardent, et le monsieur qui a le tournis
  folk(K, f, -0.38, 1.04, -PI / 2 - 0.2, 0x7f9f5a, { skirt: 0x7f9f5a, long: true, hat: 'brim', hatColor: 0xf0dca0, R: [0.06, 0.2, 0.03], work: { s: 1, amp: 0.5, freq: 1.3 } });
  { const g = folk(K, f, -0.42, 0.42, 0.9, 0x6a5a8a, { step: 0.02, L: [-0.05, 0.17, 0.04], R: [0.04, 0.2, 0.0], look: { amp: 0.7, freq: 1.4 } }); for (let k = 0; k < 3; k++) { const a = k * 2.1; g.add(star(0.014), Math.sin(a) * 0.045, 0.25, Math.cos(a) * 0.045, GOLD, true); } }
}

/** Les montagnes russes de bois : les tréteaux croisés, la voie, la gare sous son auvent */
function coaster3(f: Lean, K: ModelKit, A: number, B: number, WOOD: number, DARK: number) {
  const P = coasterPath(3); track(f, P, 0x7a3a2a, DARK, null, false, 2);
  for (let k = 0; k < P.length; k += 3) {
    const q = P[k].p, t = P[(k + 1) % P.length].p, L = Math.hypot(t.x - q.x, t.z - q.z) || 1, nx = -(t.z - q.z) / L, nz = (t.x - q.x) / L, h = q.y - 0.01, e = 0.034 + h * 0.07; if (h < 0.1) continue;
    for (const s of [-1, 1]) f.tube([q.x + nx * s * e, 0, q.z + nz * s * e], [q.x + nx * s * 0.032, h, q.z + nz * s * 0.032], 0.009, WOOD, false, 3);
    for (let y = 0.2; y < h; y += 0.24) { const u = 0.034 + (h - y) * 0.07; f.tube([q.x - nx * u, y, q.z - nz * u], [q.x + nx * u, y, q.z + nz * u], 0.006, WOOD, false, 3); }
    // la lisse qui relie les tréteaux, et la croix une fois sur deux
    const r = P[(k + 3) % P.length].p, hr = r.y - 0.01; if (hr >= 0.1) { const m = Math.min(h, hr) * 0.55; f.tube([q.x, m, q.z], [r.x, m, r.z], 0.006, WOOD, false, 3); if (h > 0.4 && hr > 0.4) f.tube([q.x, 0.05, q.z], [r.x, m, r.z], 0.005, dk(WOOD, 0.85), false, 3); }
  }
  for (let k = 0; k < P.length; k += 3) { const q = P[k].p; if (q.y > 0.25) f.add(new THREE.OctahedronGeometry(0.013, 0), q.x, q.y + 0.045, q.z, BULBS[k % 5], true); }
  // la gare : le quai, l'auvent rayé, ceux qui attendent, le chef et sa cloche
  f.box(0.62, 0.075, 0.13, 0.8, 0, 0.535, WOOD); f.box(0.16, 0.036, 0.07, 0.62, 0, 0.635, WOOD); for (const u of [-0.27, 0.27]) f.cyl(0.008, 0.008, 0.32, 4, 0.8 + u, 0.075, 0.585, GOLD);
  for (let k = 0; k < 9; k++) f.add(new THREE.PlaneGeometry(0.07, 0.24).rotateX(-PI / 2 + 0.22), 0.52 + k * 0.07, 0.4, 0.5, k % 2 ? B : A, 'neon'); for (let k = 0; k < 10; k++) f.add(new THREE.OctahedronGeometry(0.012, 0), 0.49 + k * 0.069, 0.37, 0.62, BULBS[k % 5], true);
  for (const [k, u] of [-0.18, -0.02, 0.15].entries()) folk(K, f, 0.8 + u, 0.55, PI + (k % 2) * 0.4, [0x3a4a6a, 0xb05a78, 0xe0a63a, 0x5a8a5a][k], { y: 0.075, skirt: k === 1 ? 0xb05a78 : undefined, hat: (['top', 'brim', 'cap', undefined] as const)[k], R: k === 2 ? [0.05, 0.26, 0.03] : undefined });
}

/** Le mât de force : la petite au maillet, la cloche partie au ciel, l'hercule bouche bée */
function striker(f: Lean, K: ModelKit, A: number, D: number, WOOD: number) {
  const x = 1.14, z = 1.06, h = 0.92; f.box(0.17, 0.03, 0.15, x, 0, z, WOOD); f.box(0.075, h, 0.03, x, 0.03, z - 0.05, D); f.plate(0.03, h - 0.06, 0.004, x, 0.06, z - 0.034, WHITE);
  for (let k = 0; k < 9; k++) f.plate(0.05, 0.02, 0.006, x, 0.12 + k * 0.09, z - 0.034, [0x4fa860, 0xf2c23a, 0xd84a3e][Math.floor(k / 3)]);
  // le haut du mât éclaté, la cloche plus haut, ses traits de vitesse, les étoiles
  f.add(star(0.09, 0.045), x, h + 0.03, z - 0.03, GOLD, true); f.add(star(0.09, 0.045).rotateY(PI), x, h + 0.03, z - 0.066, GOLD, true);
  const by = 1.3; f.wall(0.02, 0.062, 0.075, 9, x + 0.03, by, z - 0.05, GOLD); f.ball(0.022, x + 0.03, by + 0.078, z - 0.05, GOLD); f.ball(0.016, x + 0.034, by - 0.008, z - 0.05, 0xb8862a); for (const [u, y0, l] of [[-0.03, 1.08, 0.14], [0.03, 1.04, 0.2], [0.09, 1.1, 0.12]]) f.box(0.005, l, 0.005, x + u, y0, z - 0.05, WHITE);
  // la petite, son maillet plus grand qu'elle, le palet encore vibrant
  f.cup(0.035, 0.04, 0.02, 8, x, 0.03, z + 0.03, 0xd84a3e);
  { const g = folk(K, f.sub(x - 0.14, z + 0.13, PI - 0.7, 0.8), 0, 0, 0, 0xf0a0c0, { skirt: 0xf0a0c0, hair: 0xd8b060, long: true, L: [-0.01, 0.12, 0.07], R: [0.03, 0.13, 0.07] }); g.tube([0.02, 0.13, 0.05], [-0.02, 0.05, 0.2], 0.008, C.wood, false, 5); g.add(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 9).rotateZ(PI / 2), -0.02, 0.05, 0.22, 0x8a5e3c); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.047, 0.047, 0.014, 9, 1, true).rotateZ(PI / 2), -0.02 + s * 0.045, 0.05, 0.22, IRON); }
  const m = folk(K, f, x + 0.22, z + 0.12, -1.9, SKIN[0], { legs: A, bald: true, beard: [0x2a2018, 0.014, 0.05], L: [-0.05, 0.2, 0.03], R: [0.05, 0.2, 0.03] }); m.box(0.014, 0.014, 0.004, 0, 0.152, 0.022, 0x4a1a1a);
  folk(K, f, x - 0.02, z + 0.3, PI + 0.2, 0x7a9ac0, { hat: 'cap', hatColor: 0x3a3a44, L: [-0.05, 0.25, 0.0], R: [0.05, 0.25, 0.0] });
  // le gros lot : l'ours en peluche, plus grand que tout le monde
  { const g = f.sub(x + 0.2, z - 0.16, -0.5); g.ball(0.07, 0, 0.075, 0, 0xc8925a, false, 1, 1.05, 0.9, 1); g.ball(0.05, 0, 0.18, 0.01, 0xc8925a, false, 1, 0.95, 0.95, 1); for (const s of [-1, 1]) { g.ball(0.02, s * 0.037, 0.225, 0.005, 0xb07c46); g.ball(0.026, s * 0.06, 0.1, 0.035, 0xb07c46); g.ball(0.028, s * 0.045, 0.02, 0.06, 0xb07c46); g.box(0.008, 0.01, 0.006, s * 0.018, 0.19, 0.056, 0x1c1c22); } g.ball(0.02, 0, 0.168, 0.052, 0xe8c090); g.add(new THREE.ConeGeometry(0.02, 0.045, 4).rotateZ(PI / 2), -0.022, 0.135, 0.05, A); g.add(new THREE.ConeGeometry(0.02, 0.045, 4).rotateZ(-PI / 2), 0.022, 0.135, 0.05, A); }
}

/** La porte : deux mâts rayés, l'arche peinte, le soleil et ses ampoules */
function gate3(f: Lean, A: number, B: number, D: number) {
  const z = 1.34; for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) f.wall(0.028, 0.028, 0.08, 8, -0.05 + s * 0.27, k * 0.08, z, k % 2 ? B : A); f.ball(0.04, -0.05 + s * 0.27, 0.51, z, GOLD); }
  const a = new THREE.Shape(); a.absarc(0, 0, 0.32, 0.12, PI - 0.12, false); a.absarc(0, 0, 0.21, PI - 0.2, 0.2, true); f.add(new THREE.ExtrudeGeometry(a, { depth: 0.024, bevelEnabled: false, curveSegments: 8 }), -0.05, 0.4, z - 0.012, D, 'neon');
  for (let k = 0; k < 9; k++) { const t = 0.25 + (k / 8) * (PI - 0.5); f.add(new THREE.OctahedronGeometry(0.014, 0), -0.05 + Math.cos(t) * 0.29, 0.4 + Math.sin(t) * 0.29, z + 0.018, BULBS[k % 5], true); if (k % 2) f.add(star(0.026), -0.05 + Math.cos(t) * 0.25, 0.4 + Math.sin(t) * 0.25, z + 0.015, GOLD); }
  f.add(star(0.09, 0.065), -0.05, 0.72, z + 0.014, GOLD); f.add(new THREE.CircleGeometry(0.056, 10), -0.05, 0.72, z + 0.018, 0xf6d468); for (const s of [-1, 1]) f.plate(0.008, 0.012, 0.003, -0.05 + s * 0.018, 0.725, z + 0.02, 0x7a4a20); f.add(new THREE.CircleGeometry(0.02, 6, PI, PI), -0.05, 0.715, z + 0.021, A);
}

function far3(q: Parts, v: number) {
  const f = new Lean(q), [A, B, D] = FAIR3[v], P = coasterPath(3), WOOD = 0xb08a5c;
  ground(f, 0, 0.1, 0.98, 1.24, 0xd6bd88, 71, -0.004, 12, 3);
  const W = WHEEL[3]; for (const d of [-1, 1]) for (const s of [-1, 1]) f.tube([W.x + s * 0.4, 0, W.z + d * 0.17], [W.x, W.y, W.z + d * 0.11], 0.017, A, false, 3);
  farTrack(f, P, 0x7a3a2a, WOOD, 4); f.cup(0.45, 0.48, 0.045, 10, -0.92, 0, 0.84, 0xe8c66a); f.box(0.13, 0.4, 0.13, -0.92, 0.045, 0.84, A);
  { const x = -0.98, z = -0.24; f.box(0.42, 0.2, 0.2, x, 0.08, z, 0x2f6a4a); f.box(0.15, 0.26, 0.22, x + 0.25, 0.05, z, IRON); f.box(0.07, 0.4, 0.07, x - 0.15, 0.28, z, IRON); f.box(0.44, 0.02, 0.28, x + 0.13, 0.56, z, A, 'neon'); f.box(0.02, 0.1, 0.12, x + 0.33, 0.08, z, 0xff8a3a, true); }
  f.box(0.62, 0.075, 0.13, 0.8, 0, 0.535, WOOD); f.box(0.64, 0.02, 0.22, 0.8, 0.38, 0.5, A, 'neon'); f.box(0.075, 0.95, 0.04, 1.14, 0, 1.01, D); f.box(0.1, 0.1, 0.1, 1.17, 1.3, 1.01, GOLD); f.box(0.11, 0.24, 0.1, 1.34, 0, 0.9, 0xc8925a);
  { const g = f.sub(0.52, 1.14, 0.72); g.box(0.38, 0.14, 0.17, 0, 0, 0, A); g.box(0.4, 0.02, 0.26, 0, 0.38, 0, B, 'neon'); } for (const s of [-1, 1]) f.box(0.05, 0.5, 0.05, -0.05 + s * 0.27, 0, 1.34, A); f.box(0.5, 0.12, 0.03, -0.05, 0.58, 1.34, D);
  for (const [x, z, c] of [[-0.28, 0.92, 0x5a5a68], [0.17, 0.64, 0x3a3a4a], [-0.38, 1.04, 0x7f9f5a], [1.0, 1.2, 0xf0a0c0], [-0.54, -0.22, 0xd8c8a8]]) f.box(0.06, 0.19, 0.05, x, 0, z, c); f.ball(0.09, -0.26, 0.48, 0.95, 0xe84a3a);
}
/** La voie vue de loin : un ruban, et un poteau de temps en temps */
function farTrack(f: Lean, P: Rail[], c: number, prop: number | null, every: number, glow: false | 'neon' = false, skip: (r: Rail) => boolean = () => false) {
  const n = P.length; for (let k = 0; k < n; k += 3) { const a = P[k], b = P[(k + 3) % n]; if (skip(a)) continue; f.tube([a.p.x, a.p.y, a.p.z], [b.p.x, b.p.y, b.p.z], 0.024, c, glow, 3); if (prop !== null && k % (every * 3) === 0 && a.p.y > 0.15 && a.up.y > 0.4) f.tube([a.p.x, 0, a.p.z], [a.p.x, a.p.y, a.p.z], 0.016, prop, false, 3); }
}

/* ------------------------------------------- Époque moderne : le parc des gourmandises ------------------------------------------- */
const SWEET4 = [[0xff5a96, 0xfff0e0, 0x4ac8e8], [0x8a6ae8, 0xfff0e0, 0xffc83a], [0x3ac89a, 0xfff0e0, 0xff6a8a]], PINK = 0xff9ac8, CHOCO = 0x7a4a32, WAFER = 0xe0b070;
/** Sucre d'orge : un bâton blanc à rayure rouge en vrille, de (x, y0, z) à y1, et sa crosse */
function cane(f: Lean, x: number, z: number, y1: number, r: number, c: number, hook = 0, ry = 0, turns = 3, n = 6) {
  const g = f.sub(x, z, ry), m = Math.max(3, Math.round(turns * 3)), at = (i: number, j: number): V3 => { const a = (i / n) * PI * 2; return [Math.sin(a) * r, (j / m) * y1, Math.cos(a) * r]; };
  const M = Array.from({ length: n }, (_, i) => Array.from({ length: m + 1 }, (_, j) => at(i, j))); canvas(g, M, (i, j) => ((i + j * 2) % n < n / 2 ? c : 0xfff6ec), 'neon');
  if (hook) for (let k = 0; k < 7; k++) { const a = (k / 7) * PI, b = ((k + 1) / 7) * PI; g.tube([hook - Math.cos(a) * hook, y1 + Math.sin(a) * hook, 0], [hook - Math.cos(b) * hook, y1 + Math.sin(b) * hook, 0], r, k % 2 ? c : 0xfff6ec, 'neon', 6); }
}
/** Arbre en barbe à papa sur son bâton */
function fluff(f: Lean, x: number, z: number, h: number, c: number) { f.cyl(0.008, 0.012, h, 5, x, 0, z, WHITE); for (const [a, b, d, r] of [[0, 0.03, 0, 0.085], [0.05, -0.01, 0.02, 0.06], [-0.05, 0, 0.01, 0.062], [0.01, 0.1, -0.01, 0.055]]) f.ball(r, x + a, h + b, z + d, c, 'neon'); }

function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), [A, B, D] = SWEET4[v];
  ground(f, 0, 0.1, 1.08, 1.28, 0xf0d8c4, 81, -0.004, 32, 3); ground(f, 0.86, -0.4, 0.6, 0.94, 0xe8c8b4, 83, -0.002, 26, 3.4);
  lolly(f, K, A, B, D); cake(f, K, A, B, D); coaster4(f, K, A, D); cups(f, K, A, B, D); dentist(f, K, D);
  // la tour de chute : un sucre d'orge géant, sa crosse, son quai (le beignet qui tombe est animé par fairground.ts)
  { const q = DROP[4]; cane(f, q.x, q.z, 1.56, 0.052, 0xe0303a, 0.12, 0.6, 5, 8); f.cup(0.2, 0.22, 0.03, 14, q.x, 0, q.z, CHOCO); f.add(new THREE.TorusGeometry(0.2, 0.012, 4, 16).rotateX(PI / 2), q.x, 0.03, q.z, PINK, 'neon'); }
  // l'entrée : deux sucres d'orge qui se font face en cœur, la rangée de dragées
  for (const s of [-1, 1]) { cane(f, -0.05 + s * 0.3, 1.36, 0.42, 0.024, A, 0.075, s > 0 ? PI : 0, 2); f.ball(0.05, -0.05 + s * 0.3, 0.02, 1.36, D, false, 1.2, 0.6, 1.2); } f.add(star(0.06), -0.05, 0.5, 1.37, 0xffe24a, 'neon'); strand(f, [-0.27, 0.5, 1.36], [0.17, 0.5, 1.36], 7, 0.05, NEONS, 'neon', 0.014);
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) f.add(new THREE.OctahedronGeometry(0.026, 0).scale(1, 0.6, 1), -0.05 + s * 0.2, 0.01, 1.2 - k * 0.1, [A, D, 0xffe24a][k % 3], 'neon');
  fluff(f, 0.3, 0.52, 0.34, PINK); fluff(f, -0.36, -0.34, 0.36, 0xa8e0ff); fluff(f, 1.4, 0.62, 0.32, 0xfff0a0); fluff(f, -1.4, -0.36, 0.3, PINK);
  // les gourmands : une glace plus haute que son dos, un ventre rond, un petit qui lèche un lampadaire
  { const g = folk(K, f, -0.12, 0.66, 0.5, D, { hair: 0x8a5a30, L: [-0.01, 0.14, 0.05], R: [0.02, 0.14, 0.05] }); g.add(new THREE.ConeGeometry(0.02, 0.06, 6).rotateX(PI), 0, 0.16, 0.06, WAFER); for (let k = 0; k < 6; k++) g.ball(0.026, Math.sin(k) * 0.006, 0.205 + k * 0.036, 0.06, [PINK, 0xfff0d8, CHOCO, 0xb8f0b0, 0xffe08a, 0xa8d8ff][k]); g.ball(0.01, 0, 0.42, 0.06, 0xe0283a); }
  { const g = folk(K, f, 0.12, 0.84, 0.2, 0xf2f0ea, { legs: 0x3a5a8a, L: [-0.055, 0.1, 0.05], R: [0.055, 0.1, 0.05] }); g.ball(0.042, 0, 0.105, 0.016, 0xf2f0ea); }
  folk(K, f, 0.3, 0.6, PI, 0x4fa860, { hair: 0xd8b060, L: [-0.03, 0.17, 0.05], R: [0.03, 0.17, 0.05] });
  tufts(f, [[1.42, 1.42], [-1.42, 0.66], [0.62, 1.42], [1.44, -1.42], [-1.42, -1.42]]);
  if (K.far) far4(K.far(), v);
}

/** La grande roue-sucette : le disque en spirale, son bâton et son nœud ; les cabines en petits gâteaux sont animées à part */
function lolly(f: Lean, K: ModelKit, A: number, B: number, D: number) {
  const { x, y, z, r, n, speed } = WHEEL[4], R = 0.45;
  for (const d of [-1, 1]) { f.tube([x, 0, z + d * 0.13], [x, y, z + d * 0.13], 0.026, 0xfff6ec, 'neon', 7); f.box(0.24, 0.03, 0.09, x, 0, z + d * 0.13, CHOCO); }
  { const g = f.sub(x, z + 0.165); for (const s of [-1, 1]) { g.add(new THREE.ConeGeometry(0.07, 0.17, 4).scale(1, 1, 0.45).rotateZ((s * PI) / 2), s * 0.08, 0.36, 0, D); g.tube([0, 0.35, 0], [s * 0.07, 0.2, 0.01], 0.014, D, false, 4); } g.ball(0.034, 0, 0.36, 0.01, dk(D, 0.85)); }
  const w = f.w(x, y, z), W = f.on(K.turn(w, [0, 0, 1], speed), w), at = (a: number, q: number, u: number): V3 => [x - Math.sin(a) * q, y + Math.cos(a) * q, z + u], S = 18, J = 6;
  // la spirale : des quartiers qui se tordent vers le milieu, bombés comme un bonbon
  for (const d of [1, -1]) { const M = Array.from({ length: S }, (_, i) => Array.from({ length: J + 1 }, (_, j) => { const u = j / J; return at(-d * ((i / S) * PI * 2 + u * 2.1), R * (1 - u), d * (0.035 + 0.05 * Math.sin((u * PI) / 2))); })); canvas(W, M, (i) => [A, B, D][i % 3], 'neon'); }
  for (let k = 0; k < 20; k++) W.tube(at((k / 20) * PI * 2, R, 0), at(((k + 1) / 20) * PI * 2, R, 0), 0.036, B, 'neon', 5);
  for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; for (const d of [-1, 1]) W.tube(at(a, R, d * 0.03), at(a, r, d * 0.07), 0.01, WHITE, false, 3); W.tube(at(a, r, -0.08), at(a, r, 0.08), 0.008, GOLD, false, 3); }
  for (let k = 0; k < n * 2; k++) W.tube(at((k / n / 2) * PI * 2, r, 0), at(((k + 1) / n / 2) * PI * 2, r, 0), 0.006, WHITE, 'neon', 3);
  f.box(0.42, 0.04, 0.2, x, 0, z + 0.3, WAFER); folk(K, f, x + 0.3, z + 0.36, 0.5, A, { hat: 'cap', hatColor: B, R: [0.05, 0.13, 0.05] });
}

/** Le carrousel-gâteau : la génoise, les chevaux en sucre, le glaçage qui coule, la crème, les bougies et la cerise */
function cake(f: Lean, K: ModelKit, A: number, B: number, D: number) {
  const x = -0.94, z = 0.1, R = 0.41; f.cup(R + 0.08, R + 0.06, 0.018, 22, x, 0, z, 0xf4f2ee);
  const w = f.w(x, 0, z), T = f.on(K.turn(w, [0, 1, 0], 0.09), w).sub(x, z);
  const S = f.sub(x, z); S.cup(R, R, 0.03, 20, 0, 0.018, 0, CHOCO); S.wall(R + 0.004, R + 0.004, 0.012, 20, 0, 0.03, 0, PINK); S.wall(0.09, 0.09, 0.4, 10, 0, 0.045, 0, 0xffe8c0, true); for (let k = 0; k < 5; k++) S.wall(0.094, 0.094, 0.03, 10, 0, 0.075 + k * 0.08, 0, k % 2 ? A : D);
  for (let k = 0; k < 6; k++) mount(T, (k / 6) * PI * 2, 0.3, 0.145 + (k % 3) * 0.028, [0xffd0e4, 0xc8f0ff, 0xfff4c0, 0xd8ffd0][k % 4], [A, D, 0xffe24a][k % 3], 0.42, k % 3 === 1 ? null : [D, 0xf28a3c, 0x7a5ac8, 0x4fa860][k % 4], true);
  // le dessus : la génoise, le glaçage et ses coulures, la cerise ; les choux de crème et les bougies tournent avec les chevaux
  const M = round([[R + 0.05, 0.42], [R + 0.05, 0.5], [R * 0.95, 0.545], [0, 0.56]], 20); canvas(T, M, (_, j) => (j ? PINK : WAFER), 'neon'); S.add(new THREE.CircleGeometry(R + 0.05, 20).rotateX(PI / 2), 0, 0.42, 0, 0xc8925a);
  for (let k = 0; k < 20; k++) { const a = (k / 20) * PI * 2, h = 0.03 + H(k, 85) * 0.055; S.add(new THREE.CylinderGeometry(0.036, 0.018, h + 0.03, 5, 1).scale(1, 1, 0.5), Math.sin(a) * (R + 0.046), 0.505 - h / 2, Math.cos(a) * (R + 0.046), PINK, 'neon', 0, 0, a); }
  for (let k = 0; k < 10; k++) { const a = ((k + 0.5) / 10) * PI * 2, X = Math.sin(a) * 0.36, Z = Math.cos(a) * 0.36; T.cone(0.05, 0.045, 6, X, 0.545, Z, 0xfff8f0, 'neon'); T.cone(0.03, 0.055, 5, X, 0.575, Z, 0xfff8f0, 'neon'); if (k % 2) continue; T.cyl(0.0085, 0.0085, 0.1, 5, X * 0.68, 0.55, Z * 0.68, [A, D][(k / 2) % 2]); T.add(new THREE.OctahedronGeometry(0.014, 0).scale(1, 1.7, 1), X * 0.68, 0.675, Z * 0.68, 0xffb040, true); }
  const C2 = round([[0.2, 0.555], [0.19, 0.65], [0, 0.67]], 14); canvas(T, C2, (_, j) => (j ? 0xfff8f0 : A), 'neon'); S.ball(0.085, 0, 0.74, 0, 0xe0202e, 'neon', 1, 0.95, 1, 1); S.tube([0, 0.81, 0], [0.05, 0.93, 0.02], 0.007, 0x4a7a3a, false, 4);
  folk(K, f, -0.42, 0.42, -2.0, D, { skirt: D, hair: 0x3a2a20, long: true, R: [0.06, 0.2, 0.03], work: { s: 1, amp: 0.5, freq: 1.3 } });
}

/** Le grand huit : la voie de réglisse sur ses bâtons, la boucle autour du beignet géant, la gare en gaufrette */
function coaster4(f: Lean, K: ModelKit, A: number, D: number) {
  const P = coasterPath(4); track(f, P, A, WHITE, 0xfff0e0, 'neon', 3);
  for (let k = 0; k < P.length; k += 5) { const q = P[k]; if (q.p.y < 0.2 || q.up.y < 0.55 || q.p.z > 0.05) continue; const h = q.p.y - 0.03; cane(f, q.p.x, q.p.z, h, 0.017, D, 0, 0, h * 3.4, 4); f.ball(0.034, q.p.x, 0.005, q.p.z, CHOCO, false, 1, 0.6, 1); }
  // le beignet : la pâte, le glaçage de travers, les vermicelles ; un trou dans la voie, on tourne autour
  { const x = 0.84, y = 0.39, z = 0.215; f.add(new THREE.TorusGeometry(0.155, 0.077, 6, 14), x, y, z, 0xd09a58); for (const d of [-1, 1]) f.add(new THREE.TorusGeometry(0.155, 0.075, 6, 14).scale(1, 1, 0.72), x, y, z + d * 0.03, PINK, 'neon');
    for (let k = 0; k < 18; k++) { const a = k * 2.4, r = 0.115 + H(k, 87) * 0.085, d = Math.sqrt(Math.max(0, 1 - ((r - 0.155) / 0.074) ** 2)) * 0.053 + 0.034; f.box(0.026, 0.009, 0.009, x + Math.cos(a) * r, y + Math.sin(a) * r, z + d, [0xffffff, 0x4ac8ff, 0xffe24a, 0x6ae08a][k % 4], 'neon', H(k, 88) * 3); }
    f.tube([x, 0, z - 0.02], [x, 0.2, z - 0.01], 0.022, WHITE, false, 6); }
  // la gare : le quai de gaufrette, l'auvent en tablette de chocolat, la file
  f.box(0.12, 0.07, 0.44, 0.31, 0, -0.42, WAFER); for (let k = 0; k < 5; k++) f.plate(0.12, 0.004, 0.01, 0.31, 0.07, -0.6 + k * 0.09, dk(WAFER, 0.8)); for (const u of [-0.2, 0.2]) cane(f, 0.28, -0.42 + u, 0.42, 0.012, A, 0, 0, 2);
  f.box(0.26, 0.022, 0.5, 0.35, 0.42, -0.42, CHOCO); for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) f.shell('blt', 0.064, 0.012, 0.078, 0.27 + i * 0.08, 0.442, -0.61 + j * 0.095, dk(CHOCO, 1.18)); for (let k = 0; k < 6; k++) f.add(new THREE.OctahedronGeometry(0.013, 0), 0.215, 0.425, -0.64 + k * 0.088, NEONS[k % 5], 'neon');
  for (const [k, u] of [-0.13, 0.0, 0.13].entries()) folk(K, f, 0.3, -0.42 + u, PI / 2, [0x3a8ab8, 0xf2c23a, 0xd84a8a][k], { y: 0.07, hair: [0x3a2a20, 0xd8b060, 0x8a5a30][k], R: k === 1 ? [0.05, 0.26, 0.02] : undefined });
}

/** Les tasses qui tournent sur leur soucoupe géante, la théière au milieu */
function cups(f: Lean, K: ModelKit, A: number, B: number, D: number) {
  const x = 0.92, z = 0.98; f.cup(0.42, 0.37, 0.03, 22, x, 0, z, 0xf8f4ee); f.add(new THREE.TorusGeometry(0.4, 0.012, 4, 22).rotateX(PI / 2), x, 0.03, z, D, 'neon');
  const w = f.w(x, 0, z), T = f.on(K.turn(w, [0, 1, 0], -0.12), w).sub(x, z);
  const S = f.sub(x, z); S.cup(0.34, 0.34, 0.016, 20, 0, 0.03, 0, PINK); for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; T.add(new THREE.CircleGeometry(0.022, 6).rotateX(-PI / 2), Math.sin(a) * 0.31, 0.0475, Math.cos(a) * 0.31, B, 'neon'); }
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * PI * 2, g = T.sub(Math.sin(a) * 0.225, Math.cos(a) * 0.225, a + k), c = [A, 0xffe08a, D, 0xb8f0b0, 0xd8b8ff][k];
    g.cup(0.1, 0.085, 0.01, 9, 0, 0.046, 0, WHITE); g.wall(0.088, 0.05, 0.075, 9, 0, 0.055, 0, c); g.add(new THREE.CylinderGeometry(0.084, 0.05, 0.07, 9, 1, true).scale(-1, 1, 1), 0, 0.092, 0, dk(c, 0.85)); g.add(new THREE.TorusGeometry(0.027, 0.009, 3, 5), 0.093, 0.092, 0, c);
    for (const s of [-1, 1]) { if (k === 3 && s > 0) continue; const t = [0x3a6ab8, 0xd84a3e, 0xf2f0ea, 0x4fa860, 0xf28a3c][(k + (s > 0 ? 2 : 0)) % 5]; g.box(0.036, 0.06, 0.03, s * 0.03, 0.08, s * 0.01, t); g.box(0.028, 0.03, 0.028, s * 0.03, 0.14, s * 0.01, SKIN[(k + (s > 0 ? 1 : 0)) % 4]); g.box(0.03, 0.011, 0.03, s * 0.03, 0.169, s * 0.01, [0x3a2a20, 0xd8b060, 0x8a5a30][(k + (s > 0 ? 1 : 0)) % 3]); }
  }
  // la théière
  S.ball(0.105, 0, 0.13, 0, WHITE, 'neon', 1, 0.9, 1, 1); S.wall(0.107, 0.107, 0.02, 12, 0, 0.12, 0, A, 'neon'); S.cyl(0.045, 0.05, 0.016, 10, 0, 0.222, 0, A); S.ball(0.018, 0, 0.252, 0, 0xffe24a); S.tube([0.08, 0.11, 0], [0.155, 0.19, 0], 0.017, WHITE, 'neon', 6); S.add(new THREE.TorusGeometry(0.05, 0.012, 4, 9), -0.11, 0.135, 0, D);
}

/** À la sortie, le dentiste : la grosse dent, la brosse, la file des joues enflées */
function dentist(f: Lean, K: ModelKit, D: number) {
  const g = f.sub(-1.06, 1.04, 0.62), T = 0xfffaf0;
  for (const [x, z] of [[-0.09, 0.05], [0.09, 0.05], [-0.09, -0.06], [0.09, -0.06]]) g.wall(0.07, 0.03, 0.15, 7, x, 0, z, T, 'neon');
  g.ball(1, 0, 0.27, 0, T, 'neon', 0.19, 0.15, 0.15, 1); for (const [x, z] of [[-0.09, 0.05], [0.09, 0.05], [-0.09, -0.06], [0.09, -0.06]]) g.ball(0.075, x, 0.385, z, T, 'neon', 1, 0.8, 1);
  // le guichet, le dentiste radieux, sa brosse géante ; la croix lumineuse
  g.box(0.17, 0.11, 0.02, 0, 0.19, 0.135, D); g.plate(0.145, 0.088, 0.008, 0, 0.2, 0.146, LIT, true); g.box(0.2, 0.014, 0.05, 0, 0.18, 0.155, WHITE); g.box(0.042, 0.04, 0.018, 0, 0.194, 0.156, 0x9adce8); g.box(0.034, 0.036, 0.02, 0, 0.234, 0.156, SKIN[0]); g.box(0.036, 0.012, 0.022, 0, 0.27, 0.156, 0x3a2a20); g.box(0.02, 0.006, 0.004, 0, 0.243, 0.168, WHITE);
  g.tube([0.2, 0.02, 0.12], [0.3, 0.46, 0.05], 0.013, D, false, 6); { const a = -0.22; g.box(0.034, 0.12, 0.022, 0.3, 0.42, 0.05, D, false, a); for (let k = 0; k < 4; k++) g.box(0.03, 0.02, 0.04, 0.306 + k * 0.006, 0.432 + k * 0.027, 0.078, k % 2 ? 0x9adcf0 : WHITE, false, a); }
  g.box(0.03, 0.1, 0.012, 0, 0.47, 0, 0x3ae08a, 'neon'); g.box(0.1, 0.03, 0.012, 0, 0.505, 0, 0x3ae08a, 'neon'); g.cyl(0.006, 0.006, 0.06, 4, 0, 0.42, 0, WHITE);
  // la file : chacun sa joue gonflée et son mouchoir noué ; le dernier repart en douce
  for (let k = 0; k < 4; k++) { const q = folk(K, g.sub(0.02 + k * 0.105, 0.3 + (k % 2) * 0.03, k === 3 ? 1.5 : PI + k * 0.25, 0.86), 0, 0, 0, [0xf2c23a, 0xd84a3e, 0x4fa860, 0x7a5ac8][k], { hair: [0x8a5a30, 0xd8b060, 0x3a2a20, 0x8a3a20][k], step: k === 3 ? 0.04 : 0, L: k === 3 ? undefined : [-0.034, 0.168, 0.02], look: { amp: 0.3, freq: 0.5 + k * 0.1 } }); if (k < 3) { q.ball(0.015, -0.02, 0.156, 0.012, 0xf09a8a); q.box(0.038, 0.008, 0.038, 0, 0.142, 0, WHITE); for (const s of [-1, 1]) q.add(new THREE.ConeGeometry(0.009, 0.024, 4).rotateZ(-s * 0.7), s * 0.012, 0.203, 0, WHITE); } }
}

function far4(q: Parts, v: number) {
  const f = new Lean(q), [A, B, D] = SWEET4[v], P = coasterPath(4);
  ground(f, 0, 0.1, 1.08, 1.28, 0xf0d8c4, 81, -0.004, 12, 3); ground(f, 0.86, -0.4, 0.6, 0.94, 0xe8c8b4, 83, -0.002, 10, 3.4); farTrack(f, P, A, D, 3);
  { const W = WHEEL[4]; for (const d of [-1, 1]) f.box(0.05, W.y, 0.05, W.x, 0, W.z + d * 0.13, 0xfff6ec, 'neon'); f.box(0.26, 0.09, 0.04, W.x, 0.31, W.z + 0.17, D); }
  { const t = DROP[4]; for (let k = 0; k < 8; k++) f.wall(0.05, 0.05, 0.195, 5, t.x, k * 0.195, t.z, k % 2 ? 0xfff6ec : 0xe0303a, 'neon'); f.box(0.24, 0.05, 0.05, t.x + 0.1, 1.6, t.z - 0.06, 0xe0303a, 'neon', 0, 0.6); }
  f.add(new THREE.TorusGeometry(0.155, 0.08, 4, 10), 0.84, 0.39, 0.215, PINK, 'neon'); f.box(0.26, 0.03, 0.5, 0.35, 0.42, -0.42, CHOCO); f.box(0.12, 0.07, 0.44, 0.31, 0, -0.42, WAFER); f.cup(0.42, 0.37, 0.03, 10, 0.92, 0, 0.98, 0xf8f4ee);
  { const g = f.sub(-0.94, 0.1); g.cup(0.43, 0.46, 0.045, 10, 0, 0, 0, CHOCO); g.box(0.16, 0.38, 0.16, 0, 0.045, 0, 0xffe8c0, true); g.wall(0.46, 0.46, 0.08, 12, 0, 0.42, 0, WAFER, 'neon'); g.cup(0.44, 0.47, 0.06, 12, 0, 0.5, 0, PINK, 'neon'); g.cup(0.19, 0.2, 0.1, 8, 0, 0.56, 0, 0xfff8f0, 'neon'); g.ball(0.085, 0, 0.74, 0, 0xe0202e, 'neon'); g.add(new THREE.CircleGeometry(0.46, 10).rotateX(PI / 2), 0, 0.42, 0, 0xc8925a); f.cup(0.34, 0.34, 0.016, 10, 0.92, 0.03, 0.98, PINK); f.ball(0.11, 0.92, 0.13, 0.98, WHITE, 'neon'); }
  { const g = f.sub(-1.06, 1.04, 0.62); g.box(0.32, 0.26, 0.24, 0, 0.14, 0, 0xfffaf0, 'neon'); for (const s of [-1, 1]) g.box(0.1, 0.15, 0.2, s * 0.09, 0, 0, 0xf0e8dc); g.plate(0.15, 0.09, 0.02, 0, 0.2, 0.125, LIT, true); for (let k = 0; k < 4; k++) g.box(0.05, 0.16, 0.04, 0.02 + k * 0.105, 0, 0.31, [0xf2c23a, 0xd84a3e, 0x4fa860, 0x7a5ac8][k]); }
  for (const s of [-1, 1]) f.box(0.045, 0.48, 0.045, -0.05 + s * 0.3, 0, 1.36, A, 'neon'); for (const [x, z, c] of [[0.3, 0.52, PINK], [-0.36, -0.34, 0xa8e0ff], [1.4, 0.62, 0xfff0a0], [-1.4, -0.36, PINK]]) { f.box(0.02, 0.33, 0.02, x, 0, z, WHITE); f.ball(0.1, x, 0.38, z, c, 'neon'); }
  for (const [x, z, c] of [[-0.12, 0.66, D], [0.12, 0.84, 0xf2f0ea], [-0.42, 0.42, D]]) f.box(0.06, 0.19, 0.05, x, 0, z, c); void B;
}

/* ------------------------------------------- Âge futuriste : la borne d'arcade géante ------------------------------------------- */
const ARC5 = [[0xff3a9a, 0x3ae0ff, 0x4aff8a], [0x3aa0ff, 0xffd23a, 0xff5a7a], [0xa05aff, 0x4affc8, 0xffa03a]], NIGHT = 0x262846, SHELL = 0xe8ecf6;
/** La borne : son axe, sa façade, sa largeur ; le train entre par l'écran à la hauteur 0,94 */
const CAB = { x: -0.6, z: -0.58, w: 0.96 };

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Lean(p), [A, B, D] = ARC5[v];
  ground(f, 0, 0.08, 1.24, 1.3, 0x7a7fa6, 91, -0.004, 32, 4);
  cabinet(f, K, A, B, D); dragon(f, K, D, A); coaster5(f, K, A, B); claw(f, K, A, B); players(f, K, A, B); moles(f, K, A, B, D); plug(f, K, A, B);
  // la quadrille de lumière du parvis, les flèches de l'entrée, les cœurs qui restent
  for (let k = 0; k < 4; k++) { const z = 1.36 - k * 0.12; for (const s of [-1, 1]) f.add(new THREE.PlaneGeometry(0.12, 0.028).rotateX(-PI / 2).rotateY(-s * 0.6), 0.5 + s * 0.045, 0.003 + k * 0.0002, z, k % 2 ? A : B, 'neon'); }
  for (const [k, x] of [0.34, 0.66].entries()) { f.box(0.05, 0.4, 0.05, x, 0, 1.38, NIGHT); f.box(0.054, 0.02, 0.054, x, 0.12, 1.38, A, 'neon'); f.box(0.054, 0.02, 0.054, x, 0.24, 1.38, B, 'neon'); heart(f, x, 0.43, 1.38, 0.017, k ? 0x8a90b8 : 0xff3a5a); }
  for (const [x, z] of [[-1.42, 0.3], [1.42, 1.0], [-0.1, -1.42], [0.05, 1.42]]) { f.box(0.03, 0.22, 0.03, x, 0, z, NIGHT); f.box(0.036, 0.05, 0.036, x, 0.22, z, B, 'neon'); }
  if (K.far) far5(K.far(), v);
}
/** Dessin en gros pixels : les lignes de haut en bas, une lettre par couleur, un point pour rien ; `s` le côté d'un pixel */
function pixels(f: Lean, rows: string[], pal: Record<string, number>, x: number, y: number, z: number, s: number, d: number, both = false) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = r[i]; if (c === '.' || r[i - 1] === c) continue; let n = 1; while (r[i + n] === c) n++; const X = x + (i + n / 2 - r.length / 2) * s, Y = y + (rows.length - 1 - j) * s; f.shell(both ? '' : 'b', n * s, s, d, X, Y, z, pal[c], 'neon'); } });
}
const heart = (f: Lean, x: number, y: number, z: number, s: number, c: number) => pixels(f, ['.a.a.', 'aaaaa', 'aaaaa', '.aaa.', '..a..'], { a: c }, x, y, z, s, s * 1.4, true);

/** La borne d'arcade, haute comme une maison : les flancs, l'écran et son paysage, le bandeau, le pupitre où l'on joue à plusieurs */
function cabinet(f: Lean, K: ModelKit, A: number, B: number, D: number) {
  const { x, z, w } = CAB, g = f.sub(x, z), prof: [number, number][] = [[0, 0], [-0.58, 0], [-0.58, 1.42], [-0.5, 1.56], [0.03, 1.56], [0.05, 1.36], [-0.05, 1.28], [0, 0.62], [0.2, 0.52], [0.19, 0.42], [0, 0.36]];
  // les flancs découpés et leur filet de néon ; le dos, le toit
  for (const s of [-1, 1]) { const q = new THREE.Shape(prof.map(([a, b]) => new THREE.Vector2(-a, b))); g.add(new THREE.ExtrudeGeometry(q, { depth: 0.04, bevelEnabled: false }).rotateY(PI / 2), s * (w / 2) - 0.02, 0, 0, s > 0 ? A : A); for (let k = 2; k < prof.length; k++) { const a = prof[k], b = prof[(k + 1) % prof.length]; g.tube([s * (w / 2 + 0.018), a[1], a[0]], [s * (w / 2 + 0.018), b[1], b[0]], 0.009, B, 'neon', 4); } }
  g.box(w - 0.04, 1.42, 0.02, 0, 0, -0.56, NIGHT); g.box(w - 0.04, 0.02, 0.5, 0, 1.54, -0.24, NIGHT); g.box(w - 0.04, 0.36, 0.02, 0, 0, -0.012, NIGHT);
  g.add(new THREE.BoxGeometry(w - 0.04, 0.17, 0.02).rotateX(0.52), 0, 1.485, -0.53, NIGHT); for (let k = 0; k < 5; k++) g.box(w * 0.7, 0.014, 0.012, 0, 0.5 + k * 0.06, -0.575, 0x5a6088); heart(g, 0, 1.05, -0.58, 0.05, A);
  // l'éclair peint sur le flanc droit, et la fente à pièces d'où ressort le train
  { const h = g.sub(w / 2 + 0.024, -0.3, PI / 2); pixels(h, ['..bbb', '.bbb.', 'bbbbb', '..bb.', '.bb..', 'bb...'], { b: B }, 0, 0.72, 0, 0.062, 0.006); h.plate(0.24, 0.2, 0.004, -0.09, 0, 0, 0x10101c); for (const s of [-1, 1]) h.box(0.014, 0.21, 0.014, -0.09 + s * 0.12, 0, 0.002, 0xffd23a, 'neon'); h.box(0.254, 0.014, 0.014, -0.09, 0.2, 0.002, 0xffd23a, 'neon'); }
  // l'écran : le ciel étoilé, le soleil rayé, les collines, le sol en damier, et le passage où s'engouffre la voie
  const S = (u: number): [number, number] => [0.63 + u * 0.64, -0.004 - u * 0.05], tilt = Math.atan2(0.05, 0.64), on = (px: number, u: number, pw: number, ph: number, c: number, l: number) => { const [yy, zz] = S(u); g.add(new THREE.PlaneGeometry(pw, ph).rotateX(-tilt), px, yy, zz + l, c, 'neon'); };
  on(0, 0.5, w - 0.05, 0.64, 0x2a1a6a, 0); on(0, 0.13, w - 0.05, 0.17, 0x2aa86a, 0.003); for (let k = 0; k < 5; k++) on(-0.36 + k * 0.18, 0.06 + (k % 2) * 0.12, 0.09, 0.06, 0x4ad88a, 0.005);
  for (const [a, h] of [[-0.34, 3], [0.34, 4]]) for (let k = 0; k < h; k++) on(a, 0.29 + k * 0.075, 0.22 - k * 0.05, 0.05, k % 2 ? 0x8a4ad8 : 0x6a3ab8, 0.004);
  for (let k = 0; k < 9; k++) on(-0.4 + H(k, 95) * 0.8, 0.62 + H(k, 96) * 0.34, 0.02, 0.02, k % 2 ? 0xffffff : B, 0.004); on(0.3, 0.8, 0.15, 0.15, 0xffc83a, 0.004); on(0.3, 0.76, 0.17, 0.016, 0x2a1a6a, 0.006); on(0.3, 0.84, 0.17, 0.012, 0x2a1a6a, 0.006);
  for (const [q, c] of [[0.3, A], [0.24, B], [0.18, 0xffffff], [0.13, 0x10102a]] as const) on(0, 0.5, q, q, c, 0.008 + (0.3 - q) * 0.03);
  // le bandeau : le record et les vies
  g.add(new THREE.PlaneGeometry(w - 0.05, 0.2).rotateX(0.1), 0, 1.46, 0.046, D, 'neon'); neonWord(g, '99999', 0.1, 1.41, 0.054, 1.15, NIGHT, NIGHT, false); heart(g, -0.33, 1.41, 0.054, 0.02, 0xff2a4a);
  // le pupitre : la grand-mère au manche à balai, les gamins qui sautent sur les gros boutons
  g.add(new THREE.BoxGeometry(w - 0.04, 0.02, 0.23).rotateX(0.46), 0, 0.565, 0.1, NIGHT); g.box(w - 0.04, 0.1, 0.02, 0, 0.42, 0.19, 0x3a3e68);
  const y = 0.565; g.cup(0.06, 0.07, 0.02, 10, -0.24, y, 0.09, 0x3a3e68); g.tube([-0.24, y + 0.01, 0.09], [-0.2, y + 0.17, 0.12], 0.014, STEEL, false, 6); g.ball(0.042, -0.2, y + 0.19, 0.12, 0xff2a4a, 'neon', 1, 1, 1, 1);
  { const q = folk(K, g, -0.32, 0.13, PI / 2 + 0.3, 0xb07ac0, { y: y - 0.02, skirt: 0x8a5a9a, hair: 0xe8e4e0, long: true, L: [-0.02, 0.72, 0.09], R: [0.03, 0.72, 0.09], work: { s: 1, amp: 0.25, freq: 2.2 } }); q.ball(0.018, 0, y + 0.19, -0.012, 0xe8e4e0); pixels(q, ['a.a.a', 'aaaaa'], { a: 0xffd23a }, 0, y + 0.19, 0, 0.011, 0.03, true); }
  for (const [k, u] of [0.02, 0.16, 0.3].entries()) { g.cup(0.046, 0.05, 0.022, 10, u, y - 0.012 + (k % 2) * 0.012, 0.09 + (k % 2) * 0.04, [0xffd23a, D, B][k], 'neon'); if (k !== 1) folk(K, g, u, 0.09 + (k % 2) * 0.04, 0.4 + k, [0xf28a3c, 0, 0x4aa8e8][k], { y: y + 0.03 + k * 0.03, hair: [0x3a2a20, 0, 0xd8b060][k], step: 0.02, L: [-0.06, y + 0.19, 0], R: [0.06, y + 0.2, 0] }); }
  // la pièce géante qui tourne au-dessus, sa fente mate (une pièce animée toute en lumière ne serait pas dessinée)
  { const c = f.w(x, 1.72, z - 0.25), T = f.on(K.turn(c, [0, 1, 0], 0.22), c).sub(x, z - 0.25); pixels(T, ['.ggg.', 'ggwgg', 'ggwgg', 'ggwgg', '.ggg.'], { g: 0xffc83a, w: 0xfff4b0 }, 0, 1.62, 0, 0.042, 0.04, true); T.box(0.03, 0.1, 0.05, 0, 1.675, 0, 0xb8781a); }
}

/** Le dragon sorti de l'écran, en cubes, son souffle de pixels */
function dragon(f: Lean, K: ModelKit, D: number, A: number) {
  const c = new THREE.CatmullRomCurve3(([[-0.86, 1.0, -0.62], [-0.98, 1.2, -0.38], [-1.2, 1.32, -0.02], [-1.3, 1.02, 0.34], [-1.14, 0.62, 0.52], [-1.0, 0.62, 0.78], [-0.9, 0.84, 0.92]] as V3[]).map((q) => new THREE.Vector3(...q))), w = f.w(-0.8, 1.0, -0.6);
  const S = f.on((K.swing ?? K.sway)(w, [0, 1, 0], 0.07, 0.16), w), n = 17, snap = (q: number) => Math.round(q / 0.02) * 0.02;
  for (let k = 0; k < n; k++) { const q = c.getPoint(k / n), s = 0.1 + Math.sin((k / n) * PI) * 0.055; S.box(s, s, s, snap(q.x), snap(q.y) - s / 2, snap(q.z), k % 2 ? D : dk(D, 0.8), 'neon'); if (k % 2 && k < n - 1) S.box(0.036, 0.05, 0.036, snap(q.x), snap(q.y) + s / 2, snap(q.z), A, 'neon'); if (k > 3 && k < n - 3) S.box(s * 0.7, 0.02, s * 1.02, snap(q.x), snap(q.y) - s / 2 - 0.006, snap(q.z), 0xfff0a0, 'neon'); }
  // les ailes en escalier, la tête, les cornes, les yeux carrés, la gueule ouverte
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) S.box(0.075, 0.016, 0.2 - k * 0.045, -1.18 + s * (0.11 + k * 0.07), 1.36 + k * 0.04, -0.04 - k * 0.02, k % 2 ? A : dk(A, 0.82), 'neon');
  const h = S.sub(-0.9, 0.96, 0.72); h.box(0.18, 0.1, 0.16, 0, 0.84, 0, D, 'neon'); h.box(0.14, 0.055, 0.14, 0, 0.84, 0.14, D, 'neon'); h.box(0.12, 0.03, 0.12, 0, 0.775, 0.12, dk(D, 0.8), 'neon'); h.box(0.1, 0.022, 0.1, 0, 0.812, 0.1, 0xff3a4a, 'neon');
  for (const s of [-1, 1]) { h.box(0.036, 0.08, 0.036, s * 0.062, 0.94, -0.05, 0xfff0a0, 'neon'); h.box(0.044, 0.044, 0.012, s * 0.055, 0.88, 0.082, 0xffffff, 'neon'); h.box(0.022, 0.026, 0.008, s * 0.05, 0.884, 0.09, 0x14141c); h.box(0.018, 0.022, 0.012, s * 0.045, 0.815, 0.205, 0xffffff, 'neon'); h.box(0.018, 0.014, 0.01, s * 0.03, 0.876, 0.212, 0x14141c); }
  for (let k = 0; k < 13; k++) { const u = 0.25 + k * 0.022, e = 0.01 + k * 0.009, a = k * 2.4, q = 0.03 + (k % 3) * 0.008; h.box(q, q, q, Math.sin(a) * e, 0.79 - k * 0.026 + Math.cos(a) * e * 0.6, u, [0xffe24a, 0xff9a2a, 0xff4a2a][k % 3], 'neon'); }
}

/** La voie de lumière, qui entre dans l'écran et ressort par la fente à pièces ; la gare flotte */
function coaster5(f: Lean, K: ModelKit, A: number, B: number) {
  const inside = (r: Rail) => Math.abs(r.p.x - CAB.x) < CAB.w / 2 - 0.02 && r.p.z < CAB.z - 0.01, P = coasterPath(5); track(f, P, B, A, NIGHT, 'neon', 3, inside);
  // peu de pieds, fins, avec leur anneau : le reste tient en l'air
  for (const k of [16, 24, 31, 38, 50, 58]) { const q = P[k].p; if (inside(P[k]) || q.y < 0.2) continue; f.cyl(0.012, 0.03, q.y - 0.03, 6, q.x, 0, q.z, SHELL); f.add(new THREE.TorusGeometry(0.045, 0.008, 4, 10).rotateX(PI / 2), q.x, q.y * 0.5, q.z, A, 'neon'); }
  f.box(0.12, 0.06, 0.44, 0.58, 0.01, 0.32, SHELL); f.box(0.124, 0.012, 0.444, 0.58, 0.05, 0.32, B, 'neon'); f.add(new THREE.BoxGeometry(0.24, 0.014, 0.42).rotateZ(0.12), 0.6, 0.42, 0.32, SHELL); for (const u of [-0.16, 0.16]) f.cyl(0.007, 0.007, 0.35, 4, 0.55, 0.06, 0.32 + u, 0x8a90b8); f.box(0.02, 0.02, 0.43, 0.485, 0.395, 0.32, A, 'neon');
  for (const [k, u] of [-0.14, 0.0, 0.13].entries()) folk(K, f, 0.57, 0.32 + u, PI / 2, [0xf07ab8, 0x4aa8e8, 0x6ac86a][k], { y: 0.07, hair: [0x3a2a20, 0xd8b060, 0x8a5a30][k], long: k === 0, L: k === 2 ? [-0.05, 0.26, 0.02] : undefined, R: k === 2 ? [0.05, 0.26, 0.02] : undefined });
}

/** La pince géante : la cage de verre, les peluches, un petit parmi elles ; la pince est animée par fairground.ts */
function claw(f: Lean, K: ModelKit, A: number, B: number) {
  const { x, z } = DROP[5], g = f.sub(x, z), w = 0.46; g.box(w + 0.03, 0.12, w + 0.03, 0, 0, 0, NIGHT); g.box(w + 0.04, 0.014, w + 0.04, 0, 0.115, 0, A, 'neon');
  for (const s of [-1, 1]) for (const t of [-1, 1]) g.box(0.02, 0.86, 0.02, (s * w) / 2, 0.12, (t * w) / 2, B, 'neon'); g.box(w + 0.05, 0.05, w + 0.05, 0, 0.97, 0, SHELL); g.wall(0.05, 0.06, 0.05, 8, 0, 1.02, 0, NIGHT); for (const [ry, q] of [[0, 0], [PI / 2, 1]]) { const h = g.sub(0, 0, ry); for (let k = 0; k < 5; k++) h.box(0.045, 0.03, 0.008, -0.18 + k * 0.09, 0.98, w / 2 + 0.028, NEONS[(k + q) % 5], 'neon'); }
  for (let k = 0; k < 15; k++) { const a = k * 2.4, d = 0.18 * Math.sqrt((k + 0.5) / 15), X = Math.sin(a) * d, Z = Math.cos(a) * d, Y = 0.165 + (1 - k / 15) * 0.07, c = [0xffa0c8, 0x8ad8ff, 0xffe48a, 0xa8f0a0, 0xd0a8ff][k % 5]; g.ball(0.05, X, Y, Z, c, k % 3 ? false : 'neon'); for (const s of [-1, 1]) { g.ball(0.018, X + s * 0.03, Y + 0.045, Z, c); g.box(0.008, 0.01, 0.006, X + s * 0.016 + 0.018, Y + 0.012, Z + 0.043, 0x1c1c22); } }
  folk(K, g.sub(0.11, 0.17, 0.35, 0.8), 0, 0, 0, 0xf2f0ea, { y: 0.16, hair: 0x8a5a30, L: [-0.045, 0.31, 0.035], R: [0.045, 0.31, 0.035] });
  // le pupitre dehors, et celui qui tire la langue en visant
  { const h = f.sub(x + 0.08, z + 0.36, 0); h.box(0.12, 0.12, 0.05, 0, 0, -0.05, NIGHT); h.box(0.13, 0.014, 0.06, 0, 0.12, -0.05, A, 'neon'); h.ball(0.014, 0, 0.155, -0.05, 0xff2a4a, 'neon'); folk(K, h, 0, 0.03, PI, 0xffd23a, { hair: 0x3a2a20, R: [0.01, 0.15, 0.07], work: { s: 1, amp: 0.15, freq: 1.6 } }); }
}

/** Les joueurs casqués sur leur tapis de lumière : ils se battent contre rien, dos au vrai dragon */
function players(f: Lean, K: ModelKit, A: number, B: number) {
  const x = -0.42, z = 1.02; f.add(new THREE.CircleGeometry(0.36, 6).rotateX(-PI / 2), x, 0.003, z, NIGHT); f.add(new THREE.RingGeometry(0.345, 0.37, 6).rotateX(-PI / 2), x, 0.005, z, B, 'neon'); f.add(new THREE.RingGeometry(0.19, 0.2, 6).rotateX(-PI / 2), x, 0.005, z, A, 'neon');
  const go = (dx: number, dz: number, ry: number, c: number, hair: number, k: number) => { const g = folk(K, f, x + dx, z + dz, ry, c, { hair, step: 0.03, L: [-0.05, 0.12 + (k % 2) * 0.05, 0.05], R: [0.05, 0.17, 0.05], work: { s: 1, amp: 0.7, freq: 1.1 + k * 0.23, phase: k, tool: (h, m) => h.tube(m, [m[0] + 0.02, m[1] + 0.12, m[2] + 0.07], 0.007, k % 2 ? A : B, 'neon', 4) } }); g.box(0.04, 0.02, 0.026, 0, 0.162, 0.016, 0x1c1c26); g.box(0.032, 0.006, 0.004, 0, 0.17, 0.03, k % 2 ? B : A, 'neon'); return g; };
  go(-0.13, 0.05, 0.6, 0xf2f0ea, 0x3a2a20, 0); go(0.1, 0.15, 1.1, 0xf28a3c, 0xd8b060, 1); go(0.1, -0.1, 0.9, 0x6ac86a, 0x8a5a30, 2);
  // celui qui a enlevé son casque a tout compris : il court
  { const g = folk(K, f, 0.16, 1.1, PI / 2 + 0.5, 0x4aa8e8, { hair: 0x2a2a2e, step: 0.05, L: [-0.06, 0.21, 0.02], R: [0.06, 0.22, 0.02] }); g.box(0.012, 0.014, 0.004, 0, 0.15, 0.021, 0x4a1a1a); f.box(0.045, 0.024, 0.03, 0.0, 0, 1.06, 0x1c1c26); f.box(0.036, 0.007, 0.032, 0.0, 0.01, 1.062, A, 'neon'); }
}

/** Derrière la borne : la prise géante, et celle qui va la débrancher pour son aspirateur */
function plug(f: Lean, K: ModelKit, A: number, B: number) {
  const g = f.sub(-1.3, -0.98, -0.5); g.box(0.2, 0.24, 0.05, 0, 0, 0, SHELL); for (const s of [-1, 1]) for (const d of [-1, 1]) g.box(0.02, 0.05, 0.006, s * 0.045, 0.1, d * 0.026, 0x14141c); g.box(0.21, 0.014, 0.056, 0, 0.21, 0, B, 'neon');
  // le câble de la borne, sa fiche à moitié sortie ; l'aspirateur attend, son fil à la main
  const c: V3[] = [[-0.72, 0.16, -1.16], [-0.78, 0.02, -1.26], [-0.98, 0.014, -1.4], [-1.24, 0.014, -1.4], [-1.38, 0.03, -1.26], [-1.36, 0.12, -1.13]]; for (let k = 0; k < c.length - 1; k++) f.tube(c[k], c[k + 1], 0.014, A, 'neon', 5); f.box(0.07, 0.06, 0.05, -1.355, 0.095, -1.105, 0xffd23a, false, 0, -0.5);
  folk(K, f, -1.27, -1.19, -0.6, 0x4aa8e8, { skirt: 0x4aa8e8, apron: WHITE, hair: 0x8a5a30, long: true, L: [-0.03, 0.12, 0.085], R: [0.05, 0.13, 0.07], work: { s: -1, amp: 0.18, freq: 1.1 } });
  const v = f.sub(-1.05, -1.24, 0.5); v.ball(0.055, 0, 0.055, 0, 0xe0303a, false, 1.2, 0.85, 1); for (const s of [-1, 1]) v.add(new THREE.CylinderGeometry(0.03, 0.03, 0.014, 8).rotateX(PI / 2), -0.02, 0.03, s * 0.05, 0x2a2a30); v.box(0.012, 0.012, 0.004, 0.05, 0.075, 0.03, WHITE); f.tube([-1.08, 0.08, -1.27], [-1.17, 0.12, -1.24], 0.008, 0x2a2a30, false, 4);
}

/** Le jeu de la taupe : cinq trous, quatre bestioles en pixels, et un monsieur ; la petite au marteau de lumière n'a rien vu */
function moles(f: Lean, K: ModelKit, A: number, B: number, D: number) {
  const g = f.sub(1.1, 1.18, 0.3); g.box(0.42, 0.1, 0.26, 0, 0, 0, NIGHT); g.box(0.44, 0.016, 0.28, 0, 0.096, 0, A, 'neon'); g.box(0.42, 0.16, 0.03, 0, 0.1, -0.13, NIGHT); pixels(g, ['b.b.b', '.bbb.', 'bbbbb'], { b: B }, 0, 0.16, -0.112, 0.024, 0.01);
  for (const [k, q] of ([[-0.14, -0.05], [0, -0.05], [0.14, -0.05], [-0.07, 0.07], [0.08, 0.07]] as const).entries()) {
    g.add(new THREE.CircleGeometry(0.046, 8).rotateX(-PI / 2), q[0], 0.1135, q[1], 0x14141c); if (k === 3) { g.box(0.032, 0.034, 0.032, q[0], 0.116, q[1], SKIN[1]); g.box(0.034, 0.01, 0.034, q[0], 0.15, q[1], 0x5a3a24); g.box(0.022, 0.006, 0.006, q[0], 0.126, q[1] + 0.017, 0x5a3a24); continue; }
    const h = [0.07, 0.03, 0.055, 0, 0.05][k]; g.box(0.056, h, 0.05, q[0], 0.114, q[1], D, 'neon'); for (const s of [-1, 1]) { g.box(0.014, 0.016, 0.014, q[0] + s * 0.02, 0.114 + h, q[1], D, 'neon'); if (h > 0.04) g.box(0.01, 0.014, 0.006, q[0] + s * 0.013, 0.114 + h * 0.45, q[1] + 0.026, 0x14141c); }
  }
  const c = folk(K, g.sub(-0.02, 0.21, PI, 0.85), 0, 0, 0, 0xf0a0c0, { skirt: 0xf0a0c0, hair: 0xd8b060, long: true, L: [-0.03, 0.2, 0.05], R: [0.05, 0.23, 0.04] }); c.tube([0.05, 0.21, 0.03], [0.05, 0.31, 0.07], 0.007, WHITE, false, 4); c.add(new THREE.CylinderGeometry(0.036, 0.036, 0.09, 8).rotateX(PI / 2), 0.05, 0.32, 0.075, 0xffd23a, 'neon');
}

function far5(q: Parts, v: number) {
  const f = new Lean(q), [A, B, D] = ARC5[v], P = coasterPath(5), { x, z, w } = CAB, inside = (r: Rail) => Math.abs(r.p.x - x) < w / 2 - 0.02 && r.p.z < z - 0.01;
  ground(f, 0, 0.08, 1.24, 1.3, 0x7a7fa6, 91, -0.004, 12, 4); farTrack(f, P, B, SHELL, 4, 'neon', inside);
  f.box(w, 0.6, 0.56, x, 0, z - 0.29, A); f.box(w, 0.96, 0.5, x, 0.6, z - 0.33, A); f.box(w, 0.1, 0.22, x, 0.44, z + 0.09, NIGHT); f.plate(w - 0.06, 0.64, 0.01, x, 0.63, z - 0.076, 0x2a1a6a, 'neon'); f.plate(w - 0.06, 0.17, 0.012, x, 0.63, z - 0.072, 0x2aa86a, 'neon'); for (const [k, c] of [[0.28, A], [0.2, B], [0.13, 0x10102a]] as const) f.plate(k, k, 0.016 + (0.3 - k) * 0.05, x, 0.95 - k / 2, z - 0.07, c, 'neon'); f.plate(w - 0.04, 0.2, 0.02, x, 1.35, z - 0.06, D, 'neon');
  { const t = DROP[5]; f.box(0.49, 0.26, 0.49, t.x, 0, t.z, NIGHT); f.box(0.4, 0.05, 0.4, t.x, 0.24, t.z, 0xffa0c8, 'neon'); for (const s of [-1, 1]) for (const u of [-1, 1]) f.box(0.024, 0.86, 0.024, t.x + s * 0.23, 0.12, t.z + u * 0.23, B, 'neon'); f.box(0.51, 0.06, 0.51, t.x, 0.97, t.z, SHELL); }
  f.box(0.13, 0.07, 0.44, 0.58, 0, 0.32, SHELL); f.box(0.24, 0.02, 0.42, 0.6, 0.41, 0.32, SHELL); f.add(new THREE.CircleGeometry(0.36, 6).rotateX(-PI / 2), -0.42, 0.004, 1.02, NIGHT); f.add(new THREE.RingGeometry(0.34, 0.37, 6).rotateX(-PI / 2), -0.42, 0.006, 1.02, B, 'neon');
  for (const [X, Z, k] of [[-0.55, 1.07, 0xf2f0ea], [-0.32, 1.17, 0xf28a3c], [-0.32, 0.92, 0x6ac86a], [0.16, 1.1, 0x4aa8e8]]) f.box(0.06, 0.19, 0.05, X, 0, Z, k); f.box(0.42, 0.11, 0.26, 1.1, 0, 1.18, A, 'neon', 0, 0.3); f.box(0.3, 0.05, 0.16, 1.1, 0.11, 1.18, D, 'neon', 0, 0.3); for (const X of [0.34, 0.66]) { f.box(0.05, 0.4, 0.05, X, 0, 1.38, NIGHT); f.box(0.07, 0.07, 0.03, X, 0.42, 1.38, 0xff3a5a, 'neon'); }
}
