import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { Fr, tubeW, person, type ModelKit, type V3, type PersonO, PI, SKIN, HAIR } from './frame';
import { mahinaLook } from './figCiv';
import { hash2 } from '../core/rng';

/**
 * Les pièces communes des bâtiments façon maquette (chantier du 20 déc. 2026 : carrière, scierie…). Une case : de -0,5 à
 * 0,5, façade vers +z. Les aides du moteur de modèles (pièces qui tournent, personnages animés, fumée, version de loin)
 * arrivent par `ModelKit`, pour ne pas importer models.ts. Les couleurs reprennent celles de la palette `C` de models.ts
 * (même valeur : la recoloration d'un autre peuple les reconnaît)
 */
export const C = {
  wood: 0xb08968, darkwood: 0x7a6355, darkstone: 0x9d9890, metal: 0x9aa3ad, white: 0xf7f3ec, red: 0xd8786c,
  terracotta: 0xe39a86, thatch: 0xdcc080, slate: 0x8e9bb4, gold: 0xe8c66a, green: 0x9ccf92, darkgreen: 0x7fb87f,
  cream: 0xf4e8d0, brick: 0xd98f80, darkbrick: 0xb4685c, door: 0x7a5a48, win: 0x9db4c6, dirt: 0xcdb08a,
};
export const GRASS = 0x8fb06a, GRASSD = 0x739a50;
export const ROPE = 0xcdb98a, IRON = 0x4a4a50, LEAF = 0x6a9a48;
export const H = (i: number, k: number) => hash2(i, k, 523);
export const dk = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();

/** Plaquette w × h × d centrée réduite à ses faces vues (devant, dessus, et les côtés si `sides`) */
export function slab(w: number, h: number, d: number, sides = false): THREE.BufferGeometry {
  const q: number[][][] = [
    [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
    [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]],
  ];
  if (sides) q.push([[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]);
  const pos: number[] = [];
  for (const f of q) for (const k of [0, 1, 2, 0, 2, 3]) pos.push((f[k][0] * w) / 2, (f[k][1] * h) / 2, (f[k][2] * d) / 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
/** Rocher brut anguleux */
export function rock(p: Parts, x: number, y: number, z: number, r: number, color: number, seed: number, sy = 0.85, sz = 0.8) {
  p.add(new THREE.DodecahedronGeometry(r, 0).scale(1, sy, sz), x, y, z, color, H(seed, 1) * 3, false, (H(seed, 2) - 0.5) * 0.6);
}
/** Poutre de section carrée t entre deux points */
export function beam(p: Parts, a: V3, b: V3, t: number, color: number) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
  const g = new THREE.BoxGeometry(t, L, t).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  p.add(g, A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2, color);
}

/** Échelle appuyée de (a) à (b), `n` barreaux */
export function ladder(p: Parts, a: V3, b: V3, n: number, color = C.wood) {
  const dx = 0.02;
  for (const s of [-1, 1]) beam(p, [a[0] + s * dx, a[1], a[2]], [b[0] + s * dx, b[1], b[2]], 0.007, color);
  for (let i = 1; i <= n; i++) { const t = i / (n + 1); p.box(dx * 2, 0.005, 0.005, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, color); }
}
/**
 * Tailleur au travail : corps figé, le bras qui tient le maillet bat la mesure (personnage animé du kit, à défaut figé) ;
 * `ry` : il regarde vers +z local tourné de ry
 */
export function mason(K: ModelKit, f: Fr, x: number, z: number, ry: number, body: number, phase: number, y = 0, hat: 'cap' | 'brim' | 'none' | 'helmet' = 'cap', hatColor = 0x8a6a48) {
  person(f, x, z, ry, body, { y, arms: 'one', hat, hatColor });
  const g = f.sub(x, z, ry), sh = g.w(-0.037, y + 0.13, 0);
  const draw = (q: Parts) => {
    const h = g.on(q, [0, 0, 0]);
    h.box(0.016, 0.016, 0.05, -0.037, y + 0.122, 0.03, body);
    h.box(0.004, 0.004, 0.05, -0.037, y + 0.125, 0.07, C.darkwood);
    h.box(0.02, 0.016, 0.016, -0.037, y + 0.12, 0.094, IRON);
  };
  if (K.fan) K.fan(draw, sh, [Math.cos(f.ry + ry), 0, -Math.sin(f.ry + ry)], 0.55, 1.6, phase);
  else draw(f.p);
}

/**
 * Toit à deux pans (faîtage le long de x local, tourné de `ry`), couvert de rangs de tuiles ou de lauzes un peu décalés :
 * pignons pleins (`wall`), débord `ov` à l'égout et aux rives, faîtage en boudin
 */
export function tiledRoof(p: Parts, x: number, y: number, z: number, w: number, d: number, h: number, color: number, wall: number, ry = 0, rows = 5, ov = 0.025) {
  p.gable(w, h, d, x, y, z, wall, ry);
  const a = Math.atan2(h, d / 2), sl = Math.hypot(d / 2, h) + ov, rl = sl / rows;
  for (const s of [-1, 1]) for (let k = 0; k < rows; k++) {
    // le rang k, compté depuis le faîte, posé sur le pan un peu au-dessus du précédent
    const u = (k + 0.5) * rl, g = new THREE.BoxGeometry(w + ov * 2, 0.01, rl + 0.006)
      .translate(0, 0.006 + (k % 2) * 0.002, s * u).rotateX(s * a).translate(0, h, 0).rotateY(ry);
    p.add(g, x, y, z, dk(color, 0.86 + ((k + (s > 0 ? 0 : 1)) % 2) * 0.1 + hash2(k, s + 2, 9) * 0.05));
  }
  p.add(new THREE.CylinderGeometry(0.011, 0.011, w + ov * 2, 6).rotateZ(PI / 2).translate(0, h + 0.008, 0).rotateY(ry), x, y, z, dk(color, 0.78));
}

/** Bœuf de trait, tourné vers +x local */
export function ox(f: Fr) {
  const hide = 0xc8b8a0;
  f.box(0.14, 0.07, 0.07, -0.02, 0.06, 0, hide); f.box(0.05, 0.05, 0.05, 0.08, 0.09, 0, hide);
  f.box(0.02, 0.02, 0.03, 0.11, 0.09, 0, dk(hide, 0.75));
  for (const s of [-1, 1]) {
    f.box(0.006, 0.03, 0.006, 0.08, 0.14, s * 0.025, 0xe8e0c8, false, -s * 0.4);
    for (const dx of [-0.07, 0.03]) f.box(0.016, 0.05, 0.016, dx, 0.012, s * 0.025, dk(hide, 0.8));
  }
  f.box(0.012, 0.012, 0.012, -0.095, 0.08, 0, dk(hide, 0.7));
  f.box(0.016, 0.016, 0.1, 0.06, 0.13, 0, C.darkwood);
}
/** Lanterne pendue (une flamme qui vacille la nuit) */
export function lantern(p: Parts, x: number, y: number, z: number) {
  p.box(0.004, 0.02, 0.004, x, y, z, IRON);
  p.box(0.024, 0.03, 0.024, x, y - 0.03, z, 0xffc070, 0, true);
  p.box(0.022, 0.005, 0.022, x, y - 0.002, z, IRON);
}
/** Tenue des ouvriers selon l'âge : couleurs du buste et coiffe */
export const CREW: { body: number[]; hat: 'none' | 'cap' | 'brim' | 'helmet'; hatColor: number }[] = [
  { body: [0xb89470], hat: 'none', hatColor: 0 },
  { body: [0xe8dcc0, 0xc8a070, 0xa8624a], hat: 'none', hatColor: 0 },
  { body: [0x6a7a8a, 0x7a5a3a, 0x5a6a48, 0x8a5a44], hat: 'cap', hatColor: 0x8a6a48 },
  { body: [0x3a4a6a, 0x5a5a60, 0x6a4a3a, 0x4a5a48], hat: 'cap', hatColor: 0x2a2a30 },
  { body: [0xf28a3c, 0xf2c84b, 0xf28a3c, 0x3a5a8a], hat: 'helmet', hatColor: 0xf2c84b },
];

/** Brasero de fer sur trépied : braises et flammes qui vacillent la nuit */
export function brazier(p: Parts, x: number, z: number) {
  for (let k = 0; k < 3; k++) { const a = k * 2.1; tubeW(p, [x + Math.cos(a) * 0.03, 0.012, z + Math.sin(a) * 0.03], [x, 0.06, z], 0.004, IRON, false, 4); }
  p.cyl(0.03, 0.018, 0.02, 8, x, 0.06, z, IRON);
  p.cyl(0.026, 0.026, 0.006, 8, x, 0.074, z, 0xd8582e, true);
  for (const [dx, dz, h] of [[0, 0, 0.05], [0.012, 0.008, 0.035], [-0.01, -0.006, 0.03]]) p.cone(0.012, h, 5, x + dx, 0.078, z + dz, 0xffb15c, true);
}

/**
 * Personnage assis sur un siège de hauteur `y`, tourné vers +z local de `ry` : cuisses à l'horizontale, mollets, buste,
 * tête, bras posés devant lui (sur une table, `table`), ou les mains sur les genoux. `toast` : il lève sa chope (ou sa
 * tasse, couleur `mug`) en mesure, bras animé du kit (à défaut figé), `toast` est alors la phase
 */
export function sitter(K: ModelKit | null, f: Fr, x: number, z: number, ry: number, body: number,
  o: { y?: number; legs?: number; hair?: number; hat?: PersonO['hat']; hatColor?: number; table?: boolean; mug?: number; toast?: number } = {}) {
  const m = mahinaLook(f.X(x, z), f.Z(x, z), body, o.hair, o.legs);
  const g = f.sub(x, z, ry), s = o.y ?? 0.05, k = Math.round(x * 50) + Math.round(z * 70) * 3;
  const skin = m?.skin ?? SKIN[Math.floor(H(k, 1) * 4)], hair = m?.hair ?? o.hair ?? HAIR[Math.floor(H(k, 2) * 4)];
  const legs = m?.legs ?? o.legs ?? 0x3c3c48, torso = m?.torso ?? body, arm = m?.arm ?? body;
  for (const d of [-1, 1]) { g.box(0.02, 0.02, 0.055, d * 0.014, s, 0.022, legs); g.box(0.02, s, 0.02, d * 0.014, 0, 0.042, legs); }
  g.box(0.055, 0.07, 0.035, 0, s + 0.012, -0.006, torso);
  g.box(0.032, 0.032, 0.032, 0, s + 0.087, -0.006, skin);
  g.box(0.034, 0.012, 0.034, 0, s + 0.114, -0.008, hair);
  for (const d of [-1, 1]) {
    if (o.toast !== undefined && d > 0) continue;
    g.box(0.016, 0.045, 0.018, d * 0.037, s + 0.04, -0.004, arm);
    if (o.table) { g.box(0.016, 0.016, 0.05, d * 0.034, s + 0.045, 0.026, arm); g.box(0.018, 0.016, 0.018, d * 0.03, s + 0.045, 0.058, skin); }
    else g.box(0.018, 0.018, 0.02, d * 0.03, s + 0.026, 0.03, skin);
  }
  const hc = o.hatColor ?? 0x2a2a30;
  if (o.hat === 'top') { g.cyl(0.02, 0.02, 0.045, 7, 0, s + 0.12, -0.006, hc); g.cyl(0.032, 0.032, 0.006, 8, 0, s + 0.12, -0.006, hc); }
  else if (o.hat === 'cap') { g.box(0.038, 0.018, 0.038, 0, s + 0.12, -0.006, hc); g.box(0.03, 0.006, 0.03, 0, s + 0.126, 0.024, hc); }
  else if (o.hat === 'brim') { g.cyl(0.04, 0.04, 0.006, 9, 0, s + 0.116, -0.006, hc); g.cyl(0.018, 0.021, 0.026, 7, 0, s + 0.12, -0.006, hc); }
  else if (o.hat === 'cone') g.cone(0.022, 0.06, 6, 0, s + 0.12, -0.006, hc);
  else if (o.hat === 'helmet') g.ball(0.024, 0, s + 0.112, -0.006, hc, false, 1, 0.8, 1);
  if (o.toast === undefined) return;
  // le bras qui trinque : levé devant lui, la chope au poing, il bat la mesure autour de l'épaule
  const sh = g.w(0.037, s + 0.075, -0.004), mug = o.mug ?? 0xc8a070;
  const draw = (q: Parts) => {
    const h = g.on(q, [0, 0, 0]);
    h.box(0.016, 0.016, 0.055, 0.037, s + 0.068, 0.022, arm);
    h.box(0.018, 0.018, 0.018, 0.037, s + 0.068, 0.054, skin);
    h.cyl(0.011, 0.011, 0.028, 6, 0.037, s + 0.078, 0.058, mug);
  };
  if (K?.fan) K.fan(draw, sh, [Math.cos(f.ry + ry), 0, -Math.sin(f.ry + ry)], 0.4, 0.7, o.toast);
  else draw(f.p);
}

/** Cheval debout, tourné vers +x local : robe `coat`, crinière et queue `mane`, selle si `saddle` */
export function horse(f: Fr, coat: number, mane = 0x2a2018, saddle?: number) {
  f.box(0.15, 0.065, 0.055, -0.01, 0.07, 0, coat);
  f.add(new THREE.BoxGeometry(0.04, 0.085, 0.035), 0.075, 0.115, 0, coat, false, -0.55);
  f.box(0.07, 0.028, 0.03, 0.115, 0.15, 0, coat, false, -0.35);
  f.box(0.02, 0.022, 0.026, 0.15, 0.135, 0, dk(coat, 0.8), false, -0.35);
  f.add(new THREE.BoxGeometry(0.012, 0.08, 0.012), 0.066, 0.13, 0, mane, false, -0.55);
  for (const s of [-1, 1]) f.box(0.006, 0.016, 0.006, 0.098, 0.176, s * 0.008, coat);
  f.add(new THREE.BoxGeometry(0.014, 0.075, 0.014), -0.09, 0.07, 0, mane, false, -0.35);
  for (const dx of [-0.065, 0.045]) for (const s of [-1, 1]) {
    f.box(0.016, 0.07, 0.016, dx, 0, s * 0.018, coat);
    f.box(0.018, 0.01, 0.018, dx, 0, s * 0.018, 0x2a2420);
  }
  if (saddle !== undefined) { f.box(0.05, 0.012, 0.062, 0.0, 0.135, 0, saddle); f.box(0.004, 0.04, 0.004, 0.0, 0.1, 0.032, IRON); }
}
/** Tonneau debout (cercles de fer), ou couché le long de x local si `lying` */
export function barrel(f: Fr, x: number, y: number, z: number, r: number, h: number, wood = 0x9a6a44, lying = false) {
  if (lying) {
    f.add(new THREE.CylinderGeometry(r, r, h, 8).rotateZ(PI / 2), x, y + r, z, wood);
    for (const u of [-h * 0.32, h * 0.32]) f.add(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.006, 8).rotateZ(PI / 2), x + u, y + r, z, IRON);
    return;
  }
  f.cyl(r, r * 0.92, h, 8, x, y, z, wood);
  for (const t of [0.15, 0.85]) f.cyl(r * 1.03, r * 1.03, 0.006, 8, x, y + h * t, z, IRON);
  f.cyl(r * 0.9, r * 0.9, 0.004, 8, x, y + h, z, dk(wood, 0.8));
}
/** Chien couché (tourné vers +x local) */
export function dog(f: Fr, x: number, z: number, ry: number, coat = 0x8a6a4a) {
  const g = f.sub(x, z, ry);
  g.box(0.06, 0.025, 0.03, 0, 0, 0, coat); g.box(0.026, 0.026, 0.026, 0.035, 0.012, 0, coat);
  g.box(0.014, 0.012, 0.014, 0.054, 0.014, 0, dk(coat, 0.8)); g.box(0.03, 0.008, 0.008, -0.042, 0.006, 0.006, coat);
  for (const s of [-1, 1]) g.box(0.006, 0.014, 0.01, 0.032, 0.034, s * 0.009, dk(coat, 0.75));
}

/** Fleurs en touffe (jardinière, massif) */
export function flowers(f: Fr, x: number, y: number, z: number, n: number, w: number, seed: number) {
  const cols = [0xd84a3e, 0xf2c84b, 0xf2a6c8, 0xb07ad8, 0xffffff];
  for (let k = 0; k < n; k++) f.ball(0.014, x - w / 2 + (k + 0.5) * (w / n), y, z + (H(k, seed) - 0.5) * 0.012, cols[Math.floor(H(k, seed + 1) * 5)]);
}
/** Parasol : mât et toile à huit pans (deux couleurs) */
export function parasol(f: Fr, x: number, z: number, h: number, r: number, a: number, b: number, seg = 8) {
  f.cyl(0.004, 0.004, h, 4, x, 0, z, 0xe8e4dc);
  for (let k = 0; k < 8; k++) {
    const g = new THREE.ConeGeometry(r, r * 0.35, seg, 1, true, (k * PI) / 4, PI / 4);
    f.add(g, x, h + r * 0.17, z, k % 2 ? a : b);
  }
}
/** Guirlande de lampions entre deux points (le fil, puis `n` lampions allumés la nuit) */
export function garland(f: Fr, a: [number, number, number], b: [number, number, number], n: number, seed: number, sag = 0.04) {
  const cols = [0xff6a4a, 0xffd24a, 0x7ae0ff, 0xff8ad8, 0x9aff7a];
  let prev = a;
  for (let k = 1; k <= n + 1; k++) {
    const t = k / (n + 1), y = a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag;
    const pt: [number, number, number] = [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t];
    f.tube(prev, pt, 0.0015, 0x3a3a3a, false, 3);
    if (k <= n) f.ball(0.012, pt[0], pt[1] - 0.014, pt[2], cols[Math.floor(H(k, seed) * 5)], true);
    prev = pt;
  }
}
/** Lucarne : joues, fenêtre, petit toit à deux pans au faîtage perpendiculaire à la façade ; `z` : sa face avant */
export function dormer(f: Fr, x: number, y: number, z: number, L: number, wall: number, roof: number, win: number) {
  f.box(0.09, 0.09, L, x, y, z - L / 2, wall); f.box(0.052, 0.056, 0.004, x, y + 0.02, z + 0.002, win, true);
  f.box(0.004, 0.056, 0.006, x, y + 0.02, z + 0.003, dk(wall, 0.55));
  f.sub(x, z - L / 2 + 0.006, PI / 2).gable(L + 0.03, 0.05, 0.12, 0, y + 0.088, 0, roof);
}
/** Serveur au plateau levé : `load` dessine ce qu'il porte, dans son repère (le plateau est en x = 0,037, y = 0,216) */
export function waiter(f: Fr, x: number, z: number, ry: number, body: number, legs: number, tray: number, load: (g: Fr) => void) {
  const g = f.sub(x, z, ry);
  person(g, 0, 0, 0, body, { arms: 'one', legs, hair: 0x2a2a2e });
  g.box(0.05, 0.085, 0.004, 0, 0.012, 0.02, C.white);
  g.cyl(0.036, 0.036, 0.005, 8, 0.037, 0.212, 0, tray); load(g);
}
/** De loin : un client réduit à deux blocs, le buste et la tête */
export function blob(f: Fr, x: number, z: number, y: number, c: number) { f.box(0.075, 0.09, 0.05, x, y, z, c); f.box(0.034, 0.045, 0.034, x, y + 0.09, z, 0xc89870); }
/**
 * Barres de chaque lettre. Montants : g et d à gauche et à droite, G et D leur moitié haute, L et B leur moitié basse, v au milieu,
 * w sa moitié basse. Traverses : h, m, b. Obliques : / et \\ d'un coin à l'autre, 1 et 2 les branches hautes du M et du Y,
 * 3 et 4 les branches basses du W, r la jambe du R, q la queue du Q
 */
const GLYPH: Record<string, string> = {
  A: 'gdhm', B: 'gDhmbB', C: 'ghb', D: 'gdhb', E: 'ghmb', F: 'ghm', G: 'ghbB-', H: 'gdm', I: 'v', J: 'dbL', K: 'g+r', L: 'gb', M: 'gd12', N: 'gd\\',
  O: 'gdhb', P: 'gDhm', Q: 'gdhbq', R: 'gDhmr', S: 'GBhmb', T: 'hv', U: 'gdb', V: '78', W: 'gd34', X: '/\\', Y: '12w', Z: 'hb/',
  0: 'gdhb/', 1: 'v', 2: 'DLhmb', 3: 'dhmb', 4: 'Gdm', 5: 'GBhmb', 6: 'gBhmb', 7: 'hd', 8: 'gdhmb', 9: 'Gdhmb',
};
/** Oblique d'une lettre : milieu en x et en y, longueur, inclinaison */
const SLANT: Record<string, [number, number, number, number]> = {
  '/': [0, 0.04, 0.085, -0.56], '\\': [0, 0.04, 0.085, 0.56], 1: [-0.0125, 0.06, 0.044, 0.56], 2: [0.0125, 0.06, 0.044, -0.56], 3: [-0.0125, 0.02, 0.044, -0.56],
  4: [0.0125, 0.02, 0.044, 0.56], 7: [-0.0125, 0.04, 0.084, 0.3], 8: [0.0125, 0.04, 0.084, -0.3], r: [0.006, 0.019, 0.052, 0.82], '+': [0.006, 0.058, 0.052, -0.82],
};
/** Mot en lettres de 0,06 × 0,08 à l'échelle `s`, centré en x, posé à la hauteur y ; une couleur sur deux. En tubes de néon, ou peint (`glow` à faux) */
export function neonWord(f: Fr, word: string, x: number, y: number, z: number, s: number, c1: number, c2: number, glow: Glow = 'neon') {
  [...word].forEach((l, i) => {
    const x0 = x + (i - (word.length - 1) / 2) * 0.09 * s, c = i % 2 ? c2 : c1;
    const bar = (dx: number, dy: number, w: number, h: number) => f.box(w * s, h * s, 0.01 * s, x0 + dx * s, y + dy * s, z, c, glow);
    for (const k of GLYPH[l] ?? '') {
      const o = SLANT[k];
      if (o) f.box(0.01 * s, o[2] * s, 0.01 * s, x0 + (o[0] + Math.sin(o[3]) * o[2] / 2) * s, y + (o[1] - Math.cos(o[3]) * o[2] / 2) * s, z, c, glow, o[3]);
      else if (k === 'g' || k === 'd' || k === 'v') bar(k === 'g' ? -0.025 : k === 'd' ? 0.025 : 0, 0, 0.01, 0.08);
      else if (k === 'G' || k === 'D') bar(k === 'G' ? -0.025 : 0.025, 0.036, 0.01, 0.044);
      else if (k === 'L' || k === 'B') bar(k === 'L' ? -0.025 : 0.025, 0, 0.01, 0.044);
      else if (k === 'w') bar(0, 0, 0.01, 0.044);
      else if (k === '-') bar(0.0125, 0.035, 0.025, 0.01);
      else if (k === 'q') f.box(0.03 * s, 0.01 * s, 0.01 * s, x0 + 0.022 * s, y + 0.002 * s, z + 0.002, c, glow, -0.8);
      else bar(0, k === 'h' ? 0.07 : k === 'm' ? 0.035 : 0, 0.05, 0.01);
    }
  });
}
/** Rang des faces d'un `BoxGeometry` : droite, gauche, dessus, dessous, devant, derrière */
const FACES = 'rltbfd';
/**
 * Repère économe : le même que `Fr`, sans les faces que personne ne voit. Le dessous de ce qui est posé au sol (y = 0) et les
 * bouts des tubes et des mâts fins disparaissent d'eux-mêmes ; `shell` et `plate` en retirent d'autres à la demande
 */
export class Lean extends Fr {
  sub(x: number, z: number, ry = 0, k = 1): Lean { return new Lean(this.p, this.X(x, z), this.Z(x, z), this.ry + ry, this.k * k, this.base); }
  on(q: Parts, pivot: V3): Lean { return new Lean(q, this.x0 - pivot[0], this.z0 - pivot[2], this.ry, this.k, this.base - pivot[1]); }
  /** Boîte sans les faces `skip` (lettres de `FACES`) */
  shell(skip: string, w: number, h: number, d: number, x: number, y: number, z: number, color: number, glow: Glow = false, rz = 0, ry = 0) {
    const k = this.k, g = new THREE.BoxGeometry(w * k, h * k, d * k).translate(0, (h * k) / 2, 0), ix = Array.from(g.index!.array);
    g.setIndex(ix.filter((_, i) => !skip.includes(FACES[Math.floor(i / 6)])));
    this.p.add(g, this.X(x, z), this.base + y * k, this.Z(x, z), color, this.ry + ry, glow, rz);
  }
  /** Pièce plaquée sur une façade : le devant et le dessus seulement */
  plate(w: number, h: number, d: number, x: number, y: number, z: number, color: number, glow: Glow = false, rz = 0, ry = 0) {
    this.shell('rlbd', w, h, d, x, y, z, color, glow, rz, ry);
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: number, glow: Glow = false, rz = 0, ry = 0) {
    this.shell(y <= 0.001 && !rz ? 'b' : '', w, h, d, x, y, z, color, glow, rz, ry);
  }
  /** Paroi ronde, sans dessus ni dessous */
  wall(rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number, color: number, glow: Glow = false) {
    const k = this.k;
    this.p.add(new THREE.CylinderGeometry(rt * k, rb * k, h * k, seg, 1, true).translate(0, (h * k) / 2, 0), this.X(x, z), this.base + y * k, this.Z(x, z), color, this.ry, glow);
  }
  cyl(rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number, color: number, glow: Glow = false) {
    if (rt > 0 && Math.max(rt, rb) <= 0.0125) this.wall(rt, rb, h, seg, x, y, z, color, glow);
    else if (y > 0.001) super.cyl(rt, rb, h, seg, x, y, z, color, glow);
    else this.cup(rt, rb, h, seg, x, y, z, color, glow);
  }
  /** Cylindre sans son fond */
  cup(rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number, color: number, glow: Glow = false) {
    const k = this.k, g = new THREE.CylinderGeometry(rt * k, rb * k, h * k, seg).translate(0, (h * k) / 2, 0), ix = Array.from(g.index!.array);
    // le fond est la dernière partie de la géométrie : un triangle par pan
    g.setIndex(ix.slice(0, ix.length - seg * 3));
    this.p.add(g, this.X(x, z), this.base + y * k, this.Z(x, z), color, this.ry, glow);
  }
  tube(a: V3, b: V3, r: number, color: number, glow: Glow = false, seg = 5) {
    const A = new THREE.Vector3(...this.w(...a)), d = new THREE.Vector3(...this.w(...b)).sub(A), L = d.length();
    if (L < 1e-4) return;
    const g = new THREE.CylinderGeometry(r * this.k, r * this.k, L, seg, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    this.p.add(g, A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2, color, 0, glow);
  }
}
