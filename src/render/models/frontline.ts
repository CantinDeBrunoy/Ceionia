import * as THREE from 'three';
import { Parts, type Glow } from '../parts';
import { TEAM_A, TEAM_EMBLEM, TEAM_FLAG, team } from '../teamPaint';
import { hash2 } from '../../core/rng';

/**
 * La tête de pont sur l'île rivale (campagne de guerre du nouveau monde) : nos bâtiments, à nos couleurs, au style de notre
 * village à l'âge donné. Il ne reste ici que les maisons des sous-officiers de la ville de garnison. Le reste est façon maquette,
 * dans `src/render/` : le fort (`fort.ts`), la batterie côtière (`battery.ts`), la tour du camp (`watchtower.ts`), l'infirmerie de
 * campagne (`infirmary.ts`), la forge du front (`frontforge.ts`) et la ville de garnison (`garrison.ts`, `milhospital.ts`,
 * `soldierclub.ts`, `milheliport.ts`, `radarstation.ts`).
 * Même plan partout : origine au centre de l'emprise, 1 = une case, porte vers +z, sol à y = 0,012 (le moteur descend le
 * modèle d'autant, `sink(0.012)`) ; pas de dalle pleine, le vrai sol se voit entre les détails. Drapeaux, écus, brassards et
 * liserés au blason du joueur (sentinelles de `teamPaint.ts`). Les aides du moteur (pièces qui se balancent ou tournent, fumée,
 * personnages animés) arrivent par `FrontKit` pour ne pas importer models.ts
 */
type V3 = [number, number, number];
export type FrontPose = 'idle' | 'cheer' | 'run';
export interface FrontKit {
  /** Pièce qui se balance au vent autour de `pivot` (dessinée autour du pivot) : drapeaux, manche à air, linge */
  sway: (pivot: V3, axis: V3, amp: number, freq: number) => Parts;
  /** Pièce qui tourne sans fin autour de `axis` passant par `pivot`, à `speed` tours par seconde : radar, rotors, drones */
  turn: (pivot: V3, axis: V3, speed: number) => Parts;
  /** Fumée qui monte de (x, y, z) ; sorte : 0 foyer, 1 feu de bois, 2 forge ou moteur */
  smoke: (x: number, y: number, z: number, kind: number) => void;
  /** Personnage animé du village (`figure` de models.ts) en (x, z), tourné de `ry` ; `hair` sert de calot ou de coiffe */
  figure: (p: Parts, x: number, z: number, body: number, ry?: number, sit?: boolean, hair?: number, pose?: FrontPose, up?: number) => void;
}

const PI = Math.PI, G = 0.012;
const H = (i: number, k: number) => hash2(i, k, 151);
const dk = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
const lt = (c: number, k: number) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), k).getHex();

const STEEL = 0x474d55, OLIVE = 0x5a6444, OLIVE_D = 0x3c4630, KHAKI = 0xb8a878;
const WHITE = 0xf2f0ea, GLASS = 0xa8d4ec, WARM = 0xffe2a0, GOLD = 0xe8c66a;
const DWOOD = 0x7a6355, LEAF = 0x6fa85a, LEAF_D = 0x4f8a4e;
const FWALL = 0xe4ebf1, FDARK = 0x4a5664, NEON = 0x5ae0ff, NEON_G = 0x5aff9a, FGLASS = 0x8fd4f4;

/** Tube de rayon r entre deux points du monde */
function tubeW(p: Parts, a: V3, b: V3, r: number, color: number, glow: Glow = false, seg = 4) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
  if (L < 1e-4) return;
  const g = new THREE.CylinderGeometry(r, r, L, seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  p.add(g, A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2, color, 0, glow);
}

/** Repère local posé sur la parcelle : origine (x0, z0), tourné de `ry` (+z local vers (sin ry, cos ry)), au ras du sol */
class Fr {
  readonly c: number; readonly s: number;
  constructor(readonly p: Parts, readonly x0: number, readonly z0: number, readonly ry = 0, readonly y0 = G) { this.c = Math.cos(ry); this.s = Math.sin(ry); }
  X(u: number, v: number) { return this.x0 + u * this.c + v * this.s; }
  Z(u: number, v: number) { return this.z0 - u * this.s + v * this.c; }
  w(u: number, y: number, v: number): V3 { return [this.X(u, v), this.y0 + y, this.Z(u, v)]; }
  sub(u: number, v: number, ry = 0, y = 0) { return new Fr(this.p, this.X(u, v), this.Z(u, v), this.ry + ry, this.y0 + y); }
  box(w: number, h: number, d: number, u: number, y: number, v: number, color: number, glow: Glow = false, rz = 0) {
    this.p.box(w, h, d, this.X(u, v), this.y0 + y, this.Z(u, v), color, this.ry, glow, rz);
  }
  cyl(rt: number, rb: number, h: number, seg: number, u: number, y: number, v: number, color: number, glow: Glow = false) {
    this.p.cyl(rt, rb, h, seg, this.X(u, v), this.y0 + y, this.Z(u, v), color, glow, this.ry);
  }
  cone(r: number, h: number, seg: number, u: number, y: number, v: number, color: number, glow: Glow = false) { this.cyl(0, r, h, seg, u, y, v, color, glow); }
  sphere(r: number, u: number, y: number, v: number, color: number, detail = 0, sy = 1) { this.p.sphere(r, this.X(u, v), this.y0 + y, this.Z(u, v), color, detail, sy); }
  /** Boule qui peut luire (feu, voyant, néon) */
  ball(r: number, u: number, y: number, v: number, color: number, glow: Glow = false, detail = 0) { this.add(new THREE.IcosahedronGeometry(r, detail), u, y, v, color, glow); }
  add(g: THREE.BufferGeometry, u: number, y: number, v: number, color: number, glow: Glow = false) { this.p.add(g, this.X(u, v), this.y0 + y, this.Z(u, v), color, this.ry, glow); }
  /** Boîte penchée autour de l'axe x local (positif : le haut part vers +z) */
  tilt(w: number, h: number, d: number, u: number, y: number, v: number, color: number, rx: number, glow: Glow = false) {
    this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0).rotateX(rx), u, y, v, color, glow);
  }
  /** Boîte penchée autour de l'axe z local (positif : le haut part vers -x) */
  roll(w: number, h: number, d: number, u: number, y: number, v: number, color: number, rz: number, glow: Glow = false) {
    this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0).rotateZ(rz), u, y, v, color, glow);
  }
  /** Cylindre couché le long de l'axe local x ou z, centré en (u, y, v) */
  lying(r: number, len: number, seg: number, u: number, y: number, v: number, color: number, ax: 'x' | 'z' = 'z', glow: Glow = false, r2 = r) {
    const g = new THREE.CylinderGeometry(r2, r, len, seg);
    if (ax === 'x') g.rotateZ(-PI / 2); else g.rotateX(PI / 2);
    this.add(g, u, y, v, color, glow);
  }
  tube(a: V3, b: V3, r: number, color: number, glow: Glow = false, seg = 4) { tubeW(this.p, this.w(...a), this.w(...b), r, color, glow, seg); }
  gable(w: number, h: number, d: number, u: number, y: number, v: number, color: number, rot = 0) { this.p.gable(w, h, d, this.X(u, v), this.y0 + y, this.Z(u, v), color, this.ry + rot); }
  pyramid(w: number, h: number, d: number, u: number, y: number, v: number, color: number) { this.p.pyramid(w, h, d, this.X(u, v), this.y0 + y, this.Z(u, v), color, this.ry); }
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* PIÈCES COMMUNES                                                                                                     */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Notre drapeau sur son mât : socle, hampe, pommeau, drisse, toile au blason qui flotte au vent */
function mast(f: Fr, kit: FrontKit, u: number, v: number, h: number, w = 0.2, ht = 0.11, pole = 0xdcdcd4, ball = GOLD) {
  f.cyl(0.026, 0.032, 0.03, 6, u, 0, v, dk(pole, 0.7));
  f.cyl(0.007, 0.011, h, 6, u, 0.03, v, pole);
  f.sphere(0.015, u, h + 0.04, v, ball);
  f.tube([u + 0.012, 0.06, v], [u + 0.012, h + 0.02, v], 0.0015, 0xe8e4dc, false, 3);
  const [x, y, z] = f.w(u, 0.03, v), s = kit.sway([x, 0, z], [0, 1, 0], 0.35, 0.9);
  s.box(w, ht, 0.006, w / 2 + 0.01, y + h - 0.012 - ht, 0, TEAM_FLAG);
}

/** Fenêtre face à +z : vitre (qui luit la nuit si `lit`), linteau, appui */
function win(f: Fr, u: number, y: number, v: number, w: number, h: number, lit: boolean, frame: number, glass = GLASS, sill = true) {
  f.box(w, h, 0.01, u, y, v, glass, lit);
  f.box(w + 0.02, 0.012, 0.022, u, y + h, v + 0.004, frame);
  if (sill) f.box(w + 0.024, 0.01, 0.028, u, y - 0.01, v + 0.006, frame);
}
/** Rangée de fenêtres le long de u, une sur trois éteinte (au hasard de `seed`) */
function winRow(f: Fr, us: number[], y: number, v: number, w: number, h: number, frame: number, glass: number, seed: number, sill = true) {
  us.forEach((u, i) => win(f, u, y, v, w, h, H(i, seed) > 0.3, frame, glass, sill));
}

/** Porte face à +z : vantail, encadrement, marche */
function door(f: Fr, u: number, v: number, w: number, h: number, leaf: number, frame: number, y = 0, step = true) {
  f.box(w, h, 0.012, u, y, v, leaf);
  f.box(w + 0.03, 0.016, 0.024, u, y + h, v + 0.004, frame);
  for (const s of [-1, 1]) f.box(0.012, h, 0.02, u + s * (w / 2 + 0.006), y, v + 0.004, frame);
  if (step) f.box(w + 0.06, 0.02, 0.05, u, 0, v + 0.03, dk(frame, 0.9));
}


/** Personnage animé du village posé en (u, v) du repère ; `cap` : sa coiffe (cheveux, calot, voile) */
function folk(f: Fr, kit: FrontKit, u: number, v: number, ry: number, body: number, cap: number, sit = false, pose: FrontPose = 'idle', up = 0) {
  kit.figure(f.p, f.X(u, v), f.Z(u, v), body, f.ry + ry, sit, cap, pose, up + f.y0 - G);
}


/** Buisson rond */
function bush(f: Fr, u: number, v: number, r: number, c = LEAF) { f.sphere(r, u, r * 0.55, v, c, 0, 0.75); }
/** Arbre feuillu : tronc, deux masses de feuillage */
function tree(f: Fr, u: number, v: number, s = 1, leaf = LEAF) {
  f.cyl(0.013 * s, 0.02 * s, 0.17 * s, 5, u, 0, v, 0x7a5a3c);
  f.sphere(0.1 * s, u, 0.23 * s, v, leaf, 0, 0.9);
  f.sphere(0.07 * s, u + 0.045 * s, 0.31 * s, v - 0.02 * s, lt(leaf, 0.12), 0, 0.9);
}
/** Herbes folles et quelques fleurs, hors des zones occupées `busy` ([u0, v0, u1, v1]) */
function tufts(f: Fr, n: number, seed: number, half: number, busy: number[][], flowers = true) {
  const free = (u: number, v: number) => !busy.some(([a, b, c, d]) => u > a && u < c && v > b && v < d);
  for (let i = 0, k = 0; i < n * 5 && k < n; i++) {
    const u = (H(i, seed) * 2 - 1) * half, v = (H(i, seed + 1) * 2 - 1) * half;
    if (!free(u, v)) continue;
    k++;
    f.cone(0.016, 0.035 + 0.025 * H(i, seed + 2), 3, u, 0, v, dk(0x6f9e4e, 0.8 + 0.35 * H(i, seed + 3)));
    if (flowers && k % 3 === 0) f.box(0.014, 0.012, 0.014, u + 0.012, 0.03, v + 0.006, [0xf2d25a, 0xece6f4, 0xd84a5a, 0x9a7ae0][k % 4]);
  }
}
/** Dalles (ou gravier) d'une allée, de (u0, v0) à (u1, v1) : petites pièces, jamais un aplat */
function path(f: Fr, u0: number, v0: number, u1: number, v1: number, w: number, color: number, seed: number, step = 0.09) {
  const L = Math.hypot(u1 - u0, v1 - v0), a = Math.atan2(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / step));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, g = f.sub(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, a);
    for (const s of w > 0.14 ? [-1, 1] : [0]) g.box(w > 0.14 ? w / 2 - 0.01 : w, 0.005, L / n - 0.012, s * w / 4 + 0.01 * (H(i, seed) - 0.5), 0, 0, dk(color, 0.88 + 0.2 * H(i * 2 + s, seed)));
  }
}



/** Jeep : caisse, capot, pare-brise, sièges, bâche, roue de secours, phares, notre écu sur les portières */
function jeep(f: Fr, u: number, v: number, ry: number, col = OLIVE, roof = true) {
  const g = f.sub(u, v, ry);
  g.box(0.11, 0.04, 0.22, 0, 0.028, 0, col);
  g.box(0.1, 0.014, 0.08, 0, 0.068, 0.068, dk(col, 0.92));
  g.box(0.104, 0.04, 0.006, 0, 0.068, 0.026, 0x9fc4dc);
  g.box(0.11, 0.006, 0.01, 0, 0.108, 0.026, dk(col, 0.7));
  g.box(0.09, 0.024, 0.04, 0, 0.068, -0.01, 0x3a3028); g.box(0.09, 0.03, 0.012, 0, 0.068, -0.03, 0x3a3028);
  if (roof) { g.box(0.108, 0.006, 0.12, 0, 0.13, -0.035, KHAKI); for (const s of [-1, 1]) g.box(0.006, 0.062, 0.006, s * 0.05, 0.068, -0.09, dk(col, 0.7)); }
  g.lying(0.026, 0.016, 8, 0, 0.06, -0.12, 0x1e1e22);
  for (const [a, b] of [[-0.058, 0.07], [0.058, 0.07], [-0.058, -0.07], [0.058, -0.07]]) g.lying(0.027, 0.02, 8, a, 0.027, b, 0x1e1e22, 'x');
  for (const s of [-1, 1]) { g.box(0.018, 0.014, 0.004, s * 0.035, 0.05, 0.112, 0xfff1c9, true); g.box(0.003, 0.03, 0.04, s * 0.056, 0.035, -0.02, TEAM_EMBLEM); }
}




/** Toit à deux pans, faîtage le long de u : pignons de la couleur du mur, deux pans qui débordent, nervures, faîtière */
function roof2(f: Fr, u: number, y: number, v: number, W: number, D: number, h: number, color: number, wall: number, ov = 0.04, ribs = 0) {
  f.gable(W, h, D, u, y, v, wall);
  const run = D / 2 + ov, a = Math.atan2(h, D / 2), L = run / Math.cos(a);
  for (const s of [-1, 1]) {
    const cv = v + s * (run / 2), cy = y + h - (run / 2) * Math.tan(a) + 0.008;
    f.add(new THREE.BoxGeometry(W + 2 * ov, 0.014, L).rotateX(s * a), u, cy, cv, color);
    for (let i = 0; i < ribs; i++) f.add(new THREE.BoxGeometry(0.008, 0.008, L).rotateX(s * a), u - W / 2 + (W * (i + 0.5)) / ribs, cy + 0.009, cv, dk(color, 0.8));
  }
  f.box(W + 2 * ov, 0.016, 0.022, u, y + h, v, dk(color, 0.7));
}

/** Robot infirmier ou de service (futuriste) : socle flottant, buste en gélule, tête, œil de néon */
function robot(f: Fr, u: number, v: number, ry: number, body = FWALL, eye = NEON) {
  const g = f.sub(u, v, ry);
  g.cyl(0.022, 0.016, 0.02, 7, 0, 0.012, 0, FDARK);
  g.add(new THREE.TorusGeometry(0.02, 0.004, 3, 8).rotateX(PI / 2), 0, 0.008, 0, eye, 'neon');
  g.cyl(0.024, 0.02, 0.07, 8, 0, 0.034, 0, body);
  g.sphere(0.02, 0, 0.12, 0, body, 1);
  g.box(0.028, 0.008, 0.006, 0, 0.12, 0.018, eye, 'neon');
  for (const s of [-1, 1]) g.roll(0.008, 0.05, 0.01, s * 0.03, 0.06, 0.01, FDARK, s * 0.4);
}

/** Corde à linge (bandages, draps) entre deux poteaux, les pièces flottent au vent */
function line(f: Fr, kit: FrontKit, u0: number, v0: number, u1: number, v1: number, h: number, cloth: number[], post = DWOOD) {
  for (const [u, v] of [[u0, v0], [u1, v1]]) f.cyl(0.006, 0.008, h + 0.02, 4, u, 0, v, post);
  f.tube([u0, h, v0], [u1, h, v1], 0.002, 0xe8e4dc, false, 3);
  const n = cloth.length, a = Math.atan2(v1 - v0, u1 - u0);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.7) / (n + 0.4), [x, y, z] = f.w(u0 + (u1 - u0) * t, h, v0 + (v1 - v0) * t);
    const s = kit.sway([x, y, z], [Math.cos(f.ry - a), 0, -Math.sin(f.ry - a)], 0.25, 1.1 + 0.2 * i);
    s.box(0.05, 0.06 + 0.02 * (i % 2), 0.004, 0, -0.065 - 0.02 * (i % 2), 0, cloth[i], f.ry - a);
  }
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* MAISON DE LA GARNISON (1 × 1)                                                                                       */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Moderne : le pavillon du sous-officier, crépi de couleur, toit à deux pans ou terrasse, jardinet, et ce qui le distingue */
function houseModernG(f: Fr, kit: FrontKit, v: number) {
  const wall = [0xe8dcc0, 0xcfd8c0, 0xe0c8a8, 0xd0dce4][v % 4], roofC = [0x9a4a3a, 0x5a6270, 0x7a5a44][v % 3], frame = 0xf4f0e8, W = 0.5, D = 0.34, h = 0.24, flat = v % 2 === 1;
  const b = f.sub(0.02, -0.16);
  b.box(W + 0.02, 0.035, D + 0.02, 0, 0, 0, 0x9a968e); b.box(W, h, D, 0, 0.035, 0, wall);
  for (const s of [-1, 1]) b.box(0.016, h, 0.016, s * (W / 2 - 0.004), 0.035, D / 2 - 0.004, dk(wall, 0.88));
  winRow(b, [-0.15, 0.15], 0.1, D / 2 + 0.002, 0.09, 0.09, frame, WARM, 120 + v);
  for (const u of [-0.15, 0.15]) for (const s of [-1, 1]) b.box(0.03, 0.09, 0.006, u + s * 0.062, 0.1, D / 2 + 0.004, [0x4a6a4a, 0x3a5a8a, 0x8a4a3a][v % 3]);
  win(b.sub(W / 2 + 0.002, 0, PI / 2), 0, 0.1, 0, 0.08, 0.08, v % 3 !== 0, frame, WARM); win(b.sub(0, -D / 2 - 0.002, PI), 0.1, 0.1, 0, 0.1, 0.08, false, frame, WARM);
  door(b, 0.0, D / 2 + 0.004, 0.08, 0.16, [0x5a4434, 0x3a5a7a, 0x6a2a2a][v % 3], frame, 0.035, false);
  b.box(0.16, 0.012, 0.09, 0, 0.21, D / 2 + 0.045, roofC); for (const s of [-1, 1]) b.box(0.008, 0.18, 0.008, s * 0.07, 0.035, D / 2 + 0.085, frame);
  for (let k = 0; k < 2; k++) b.box(0.14 - k * 0.03, 0.017, 0.05, 0, k * 0.017, D / 2 + 0.03 + k * 0.02, 0x9a968e);
  b.box(0.05, 0.035, 0.004, 0.08, 0.17, D / 2 + 0.004, TEAM_EMBLEM);
  if (flat) {
    b.box(W + 0.03, 0.03, D + 0.03, 0, h + 0.035, 0, dk(wall, 0.85)); b.box(W - 0.02, 0.006, D - 0.02, 0, h + 0.065, 0, 0x6a6e72);
    b.box(0.1, 0.06, 0.08, -0.12, h + 0.065, -0.04, 0xd8d8d0); b.cyl(0.024, 0.024, 0.008, 8, -0.12, h + 0.125, -0.04, 0x3c4048);
    b.cyl(0.004, 0.006, 0.2, 4, 0.18, h + 0.065, -0.1, STEEL); for (let i = 0; i < 3; i++) b.box(0.06 - i * 0.015, 0.004, 0.004, 0.18, h + 0.2 + i * 0.025, -0.1, STEEL);
  } else {
    roof2(b, 0, h + 0.035, 0, W, D, 0.16, roofC, wall, 0.035, 0);
    b.box(0.05, 0.12, 0.05, -0.14, h + 0.1, -0.06, 0xb86a4a); b.box(0.06, 0.01, 0.06, -0.14, h + 0.22, -0.06, 0x5a3a2a); kit.smoke(...b.w(-0.14, h + 0.24, -0.06), 0);
  }
  b.box(0.008, h + 0.03, 0.008, W / 2 + 0.006, 0, D / 2 - 0.02, 0x6a6e72);
  // le jardinet : clôture basse et portillon, allée, massif, boîte aux lettres, petit drapeau à notre blason au mur
  for (let i = 0; i < 9; i++) { const x = -0.44 + i * 0.11; if (Math.abs(x) < 0.08) continue; f.box(0.014, 0.08, 0.014, x, 0, 0.44, WHITE); }
  for (const s of [-1, 1]) f.box(0.36, 0.012, 0.008, s * 0.26, 0.05, 0.44, WHITE);
  path(f, 0.02, 0.46, 0.02, 0.08, 0.08, 0x9a968e, 121 + v, 0.07);
  for (const [u, vv, c] of [[-0.3, 0.32, LEAF], [-0.18, 0.36, 0x7fb06a], [0.32, 0.3, LEAF_D]] as V3[]) bush(f, u, vv, 0.045, c);
  for (let i = 0; i < 4; i++) f.box(0.014, 0.012, 0.014, -0.36 + i * 0.05, 0.03, 0.4, [0xe84a6a, 0xf2d25a, 0xece6f4, 0x9a7ae0][(i + v) % 4]);
  f.cyl(0.006, 0.006, 0.08, 4, 0.14, 0, 0.42, STEEL); f.box(0.04, 0.03, 0.05, 0.14, 0.08, 0.42, [0x3a5a8a, 0xc83a2a, 0x4a6a4a][v % 3]);
  const [fx, fy, fz] = b.w(-W / 2 + 0.05, 0.22, D / 2 + 0.02);
  b.tube([-W / 2 + 0.05, 0.2, D / 2], [-W / 2 + 0.05, 0.24, D / 2 + 0.03], 0.003, STEEL, false, 3);
  kit.sway([fx, 0, fz], [0, 1, 0], 0.4, 1.0).box(0.08, 0.05, 0.004, 0.044, fy - 0.03, 0, TEAM_FLAG);
  // ce qui distingue la maison : le linge à l'uniforme, la jeep de service, ou le vélo et le salon de jardin
  const k = v % 3;
  if (k === 0) line(f, kit, -0.42, 0.12, -0.2, 0.2, 0.2, [OLIVE, WHITE, OLIVE_D]);
  else if (k === 1) jeep(f, 0.34, 0.16, 0.1, OLIVE, v % 2 === 0);
  else {
    const g = f.sub(-0.3, 0.16);
    for (const d of [-0.04, 0.04]) g.lying(0.026, 0.006, 8, d + 0.2, 0.026, 0.04, 0x2a2a2e, 'x');
    g.box(0.008, 0.006, 0.08, 0.2, 0.038, 0.04, 0xc83a2a);
    g.cyl(0.04, 0.04, 0.008, 8, 0, 0.06, 0, WHITE); g.cyl(0.005, 0.005, 0.06, 4, 0, 0, 0, WHITE);
    for (const s of [-1, 1]) { g.box(0.03, 0.006, 0.03, s * 0.06, 0.035, 0, WHITE); g.box(0.03, 0.035, 0.004, s * 0.076, 0.035, 0, WHITE); }
    folk(g, kit, 0.06, 0, -PI / 2, OLIVE, OLIVE_D, true);
  }
  // seconde passe : jardinières aux fenêtres, applique allumée, haies des côtés, cabane du fond, potager, antenne de télévision
  for (const u of [-0.15, 0.15]) { b.box(0.1, 0.02, 0.025, u, 0.082, D / 2 + 0.014, 0x8a6a48); for (let i = 0; i < 3; i++) b.box(0.016, 0.014, 0.016, u - 0.03 + i * 0.03, 0.1, D / 2 + 0.014, [0xe84a6a, 0xf2d25a, 0xd84a3a][(i + v) % 3]); }
  b.box(0.02, 0.026, 0.02, -0.07, 0.17, D / 2 + 0.012, 0xffe8b0, true);
  for (const s of [-1, 1]) f.box(0.05, 0.07, 0.4, s * 0.45, 0, 0.2, dk(LEAF_D, 0.9 + 0.1 * s));
  const sh = f.sub(-0.34, -0.42); sh.box(0.14, 0.12, 0.1, 0, 0, 0, 0x8a6a48); sh.add(new THREE.BoxGeometry(0.17, 0.012, 0.13).rotateZ(0.15), 0, 0.13, 0, 0x5a5e62); sh.box(0.05, 0.09, 0.004, 0.02, 0, 0.052, 0x5a4434);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) f.sphere(0.018, 0.12 + j * 0.05, 0.015, -0.42 + i * 0.06, dk(0x7aa860, 0.85 + 0.25 * H(i * 4 + j, 140 + v)), 0, 0.7);
  b.sub(-W / 2 - 0.002, 0, -PI / 2).add(new THREE.SphereGeometry(0.035, 8, 3, 0, PI * 2, 0, PI / 2.6).rotateX(PI / 2), -0.08, 0.2, 0.01, 0xe8e8e0);
  for (const d of [0, 0.06]) { f.cyl(0.022, 0.02, 0.06, 6, 0.4 - d, 0, -0.02, 0x3a5a3a); f.cyl(0.024, 0.024, 0.008, 6, 0.4 - d, 0.06, -0.02, 0x2a4a2a); }
  if (!flat) { b.cyl(0.003, 0.003, 0.12, 3, 0.12, h + 0.17, 0.0, STEEL); for (let i = 0; i < 3; i++) b.box(0.08 - i * 0.02, 0.004, 0.004, 0.12, h + 0.24 + i * 0.02, 0.0, STEEL); }
  tree(f, 0.38, -0.4, 0.8, v % 2 ? 0x5f9a50 : LEAF);
  tufts(f, 8, 491 + v, 0.46, [[-0.3, -0.36, 0.32, 0.06], [-0.06, 0.06, 0.1, 0.46]]);
}

/** Futuriste : le module d'habitation blanc aux bouts arrondis, liserés, panneaux solaires, hublot lumineux, drone domestique */
function houseFutureG(f: Fr, kit: FrontKit, v: number) {
  const trim = [NEON, NEON_G, 0xff4aa8, 0xffe24a][v % 4], W = 0.46, D = 0.32, h = 0.24;
  const b = f.sub(0.0, -0.16);
  b.box(W + 0.04, 0.03, D + 0.04, 0, 0, 0, FDARK); b.box(W, h, D, 0, 0.03, 0, FWALL);
  for (const s of [-1, 1]) b.cyl(D / 2, D / 2, h, 10, s * W / 2, 0.03, 0, FWALL);
  b.box(W, 0.01, 0.006, 0, h - 0.02, D / 2 + 0.002, trim, 'neon'); b.box(W, 0.008, 0.006, 0, 0.05, D / 2 + 0.002, trim, 'neon');
  b.box(0.22, 0.1, 0.008, -0.1, 0.09, D / 2 + 0.002, FGLASS, H(v, 7) > 0.3 ? 'neon' : false); b.box(0.006, 0.1, 0.012, -0.1, 0.09, D / 2 + 0.004, FDARK);
  b.box(0.09, 0.17, 0.008, 0.14, 0.03, D / 2 + 0.003, 0x1a2a3a); b.box(0.004, 0.17, 0.012, 0.14, 0.03, D / 2 + 0.005, trim, 'neon');
  b.lying(0.05, 0.01, 10, -W / 2 - D / 2 + 0.004, 0.14, 0, FGLASS, 'x', 'neon');
  b.box(0.04, 0.03, 0.004, 0.22, 0.16, D / 2 + 0.004, TEAM_EMBLEM);
  b.box(W, 0.02, D, 0, h + 0.03, 0, 0xd8e2ea);
  for (const u of [-0.12, 0.08]) { b.add(new THREE.BoxGeometry(0.16, 0.008, 0.14).rotateX(-0.3), u, h + 0.07, -0.02, 0x2a4a8a); b.add(new THREE.BoxGeometry(0.16, 0.004, 0.008).rotateX(-0.3), u, h + 0.076, -0.02, trim, 'neon'); }
  b.cyl(0.004, 0.006, 0.18, 4, 0.2, h + 0.05, -0.1, FDARK); b.ball(0.012, 0.2, h + 0.24, -0.1, trim, 'neon');
  // le jardinet : bornes lumineuses, dalles, jardinières, drone qui tourne, petit drapeau, l'habitant
  for (let i = 0; i < 4; i++) { const x = -0.4 + i * 0.27; if (Math.abs(x) < 0.08) continue; f.cyl(0.012, 0.014, 0.06, 6, x, 0, 0.44, FDARK); f.box(0.016, 0.01, 0.016, x, 0.06, 0.44, trim, 'neon'); }
  path(f, 0.14, 0.46, 0.14, 0.04, 0.08, 0xc8d4dc, 131 + v, 0.07);
  for (const [u, vv] of [[-0.32, 0.3], [0.36, 0.28]]) { f.box(0.12, 0.04, 0.08, u, 0, vv, FDARK); f.box(0.122, 0.005, 0.082, u, 0.04, vv, trim, 'neon'); for (const d of [-0.03, 0.03]) f.sphere(0.028, u + d, 0.065, vv, 0x5ac88a, 0, 0.9); }
  const dr = new Fr(kit.turn(f.w(0, 0.4, 0.0), [0, 1, 0], 0.2), 0, 0, 0, 0);
  dr.cyl(0.024, 0.02, 0.014, 8, 0.25, 0, 0, FWALL); dr.add(new THREE.TorusGeometry(0.03, 0.003, 3, 8).rotateX(PI / 2), 0.25, 0.007, 0, trim, 'neon');
  mast(f, kit, -0.42, 0.42, 0.4, 0.12, 0.07, FWALL, trim);
  if (v % 2) folk(f, kit, -0.12, 0.24, 0.4, FWALL, team(TEAM_A, 0.9)); else robot(f, -0.12, 0.24, 0.6, FWALL, trim);
  // seconde passe : le potager hydroponique, la capsule de rangement, le banc, l'applique, le scooter flottant
  const hy = f.sub(0.16, -0.44); hy.box(0.24, 0.05, 0.08, 0, 0, 0, FDARK); hy.box(0.242, 0.005, 0.082, 0, 0.05, 0, trim, 'neon'); for (let i = 0; i < 4; i++) hy.sphere(0.02, -0.09 + i * 0.06, 0.07, 0, 0x6ad89a, 0, 0.8);
  const pd = f.sub(-0.36, -0.42); pd.cyl(0.06, 0.07, 0.12, 8, 0, 0, 0, FWALL); pd.cyl(0.062, 0.062, 0.008, 8, 0, 0.08, 0, trim, 'neon'); pd.sphere(0.06, 0, 0.12, 0, FWALL, 0, 0.5);
  f.box(0.14, 0.012, 0.045, 0.32, 0.04, 0.12, FWALL); f.box(0.1, 0.04, 0.035, 0.32, 0, 0.12, FDARK);
  b.box(0.02, 0.03, 0.02, 0.2, 0.16, D / 2 + 0.012, trim, 'neon');
  b.cyl(0.004, 0.004, 0.08, 4, -0.16, h + 0.05, 0.08, FDARK);
  const wt = new Fr(kit.turn(b.w(-0.16, h + 0.17, 0.08), [0, 1, 0], 0.5), 0, 0, 0, 0);
  for (let k = 0; k < 3; k++) { const q = (k * 2 * PI) / 3; wt.box(0.012, 0.08, 0.004, Math.sin(q) * 0.03, -0.04, Math.cos(q) * 0.03, FWALL); } wt.box(0.07, 0.004, 0.004, 0, 0.0, 0, trim, 'neon');
  const sc = kit.sway(f.w(-0.32, 0.06, 0.12), [1, 0, 0], 0.03, 0.5), q = new Fr(sc, 0, 0, 0.3, 0); q.box(0.05, 0.03, 0.16, 0, -0.015, 0, FWALL); q.box(0.052, 0.006, 0.12, 0, -0.02, 0, trim, 'neon'); q.box(0.04, 0.012, 0.05, 0, 0.015, -0.03, FDARK); q.box(0.06, 0.006, 0.006, 0, 0.05, 0.06, FDARK); q.box(0.006, 0.04, 0.006, 0, 0.015, 0.06, FDARK);
  tree(f, 0.38, -0.4, 0.8, 0x5ab87a);
  tufts(f, 6, 501 + v, 0.46, [[-0.34, -0.34, 0.36, 0.04], [0.06, 0.04, 0.22, 0.46]], false);
}

/** La maison d'un sous-officier de la garnison (1 × 1), moderne (4) ou futuriste (5) ; quelques variantes selon `v` */
export function garrisonHouse(p: Parts, age: number, v: number, kit: FrontKit) {
  const f = new Fr(p, 0, 0), k = Math.abs(Math.round(v)) % 12;
  if (age <= 4) houseModernG(f, kit, k);
  else houseFutureG(f, kit, k);
}
