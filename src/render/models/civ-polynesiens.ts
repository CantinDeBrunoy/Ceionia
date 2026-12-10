import * as THREE from 'three';
import type { Glow, Parts } from '../parts';
import type { KindId } from '../../build/catalog';
import type { ModelOpts } from '../models';
import { hash2 } from '../../core/rng';
import { TEAM_B, TEAM_BANNER, TEAM_FLAG } from '../teamPaint';

/**
 * Les modèles des Mahina, le peuple polynésien jouable (la bible : `docs/civ-polynesiens.md`). Palmes, bois de cocotier et
 * basalte aux premiers âges, paepae (plateformes de pierre) et grands toits arrondis aux deux bouts, puis chaux de corail,
 * toits en coque de bois lamellé, et les coques tressées nacrées des cités-récifs. Jamais de turquoise (les Sablais) ni de
 * rouge laqué (les Jadéens). Mêmes conventions que `models.ts` : origine au centre du lot, façade vers +z, 1 = une case,
 * couleurs de sommets.
 * Une sorte qu'ils n'ont pas encore dessinée garde le modèle européen à leur palette (`civTint`, posé par `getModel`)
 */

// ---------- Palettes (une par âge, chacune reprend la précédente) ----------

/** Préhistoire : palmes, bois de cocotier, basalte, tapa naturel */
export const P0 = {
  thatch: 0xbfa26a, thatchD: 0x8f7448, thatchL: 0xd6be86,
  post: 0x8a6e52, postD: 0x5e4a38, bamboo: 0xb9a86a,
  basalt: 0x4a4744, basaltL: 0x6a6660, sand: 0xe6dcc2,
  tapa: 0xe9dcc0, tapaBrown: 0x7a3f22, tapaBlack: 0x2a2624,
  sennit: 0xc8a878, leaf: 0x5e8f3e, fire: 0xffb15c,
};
/** Antiquité : la pierre taillée des paepae, le bois sculpté, la nacre, les nattes de pandanus */
export const P1 = {
  ...P0,
  coral: 0xdcd4c0, coralD: 0xc2b8a2, carved: 0x6b4a32, carvedD: 0x4a3324,
  ochre: 0xb0683a, nacre: 0xece6e2, nightBlue: 0x24466e, mat: 0xcdb27a,
};
/** Médiéval : les chefferies, ligatures noires et rouges, voiles, perle noire */
export const P2 = {
  ...P1,
  lashRed: 0x8e3a24, lashBlack: 0x1f1c1a, palisade: 0x7c6448, earth: 0x8a6a4a,
  sail: 0xd8c49a, pearl: 0x3c3a44,
};
/** Industriel : chaux de corail, bois peint, tôle ondulée peinte, coprah ; fenêtres au bleu-gris du village */
export const P3 = {
  ...P2,
  lime: 0xf1ede4, limeD: 0xd9d3c6, paintGreen: 0x4f7a5a, paintRust: 0x9a4a32, paintBlue: 0x3e5f86,
  iron: 0x8a8f94, ironRust: 0xa65a3a, copra: 0xb89a6a, win: 0x9db4c6,
};
/** Moderne : béton blanc en coque, bois lamellé clair, brise-soleil, verre bleu de nuit, panneaux solaires */
export const P4 = {
  ...P3,
  concrete: 0xece8e0, concreteD: 0xc9c4ba, glulam: 0xc89a6a, glulamD: 0xa07850,
  glass: 0x7fa3bf, steel: 0x9aa3a8, solar: 0x2c3a52,
};
/** Futuriste : coques tressées nacrées, verre perle, néon violet des étoiles (ni cyan, ni turquoise), jardins d'algues */
export const P5 = {
  ...P4,
  shell: 0xf4f0ee, shellD: 0xd8d0d4, weave: 0xe2d6c6, pearlGlass: 0xc8d2e0,
  neon: 0x9a8cff, neon2: 0xfff0d8, algae: 0x6e9a5a,
};

// ---------- Le modèle commun recoloré ----------

/**
 * Les couleurs européennes (`C` de models.ts) et leur remplaçante chez les Mahina, par âge : murs pastel → tapa, corail,
 * nattes, sable, chaux, béton, coque ; toits de tuiles et d'ardoise → palmes, tôle peinte, béton ; le turquoise disparaît.
 * Le verre, l'eau, les flammes, la verdure, le métal et l'or ne changent pas
 */
const EU = {
  cream: 0xf4e8d0, pink: 0xf1c9c4, mint: 0xcde8d6, sky: 0xcfe2f0, butter: 0xf8e5a6, lav: 0xd8cdea, white: 0xf7f3ec,
  terracotta: 0xe39a86, thatch: 0xdcc080, slate: 0x8e9bb4, brown: 0xb48a68, red: 0xd8786c, teal: 0x86c4b8,
  wood: 0xb08968, darkwood: 0x7a6355, stone: 0xcfcac2, darkstone: 0x9d9890, dirt: 0xcdb08a,
  door: 0x7a5a48, brick: 0xd98f80, darkbrick: 0xb4685c, roofdark: 0x6f7c96, hide: 0xd9b99b,
};
function tintFor(age: number): Map<number, number> {
  const t = new Map<number, number>();
  const set = (o: Partial<Record<keyof typeof EU, number>>) => { for (const [k, v] of Object.entries(o)) t.set(EU[k as keyof typeof EU], v as number); };
  // le bois, les portes, le cuir, la terre : partout le même
  set({ wood: P0.post, darkwood: P0.postD, door: P1.carvedD, hide: P0.tapa, dirt: P0.sand, thatch: P0.thatch, teal: P3.paintGreen });
  if (age <= 2) {
    set({
      cream: P0.tapa, pink: P1.coral, mint: P1.mat, sky: P0.sand, butter: P0.thatchL, lav: P1.coralD, white: P0.tapa,
      terracotta: P0.thatch, slate: P0.thatchD, brown: P1.carved, red: age >= 2 ? P2.lashRed : P1.ochre, roofdark: P0.thatchD,
      stone: P1.coral, darkstone: P0.basalt, brick: P1.coralD, darkbrick: P0.basaltL,
    });
  } else if (age === 3) {
    set({
      cream: P3.lime, pink: P1.coral, mint: P3.limeD, sky: P0.tapa, butter: P1.mat, lav: P1.coralD, white: P3.lime,
      terracotta: P3.paintRust, slate: P3.iron, brown: P1.carved, red: P3.paintRust, roofdark: P3.paintBlue,
      stone: P1.coral, darkstone: P0.basalt, brick: P3.lime, darkbrick: P3.limeD,
    });
  } else {
    const f = age >= 5;
    set({
      cream: f ? P5.shell : P4.concrete, pink: f ? P5.weave : P1.coral, mint: f ? P5.shellD : P4.glulam, sky: f ? P5.pearlGlass : P0.tapa,
      butter: P4.glulam, lav: f ? P5.shellD : P1.coralD, white: f ? P5.shell : P4.concrete,
      terracotta: f ? P5.shellD : P3.paintRust, slate: f ? P5.weave : P4.concreteD, brown: P4.glulamD, red: P3.paintRust,
      roofdark: P4.solar, stone: f ? P5.shellD : P4.concreteD, darkstone: P0.basalt, brick: f ? P5.weave : P4.glulam, darkbrick: P4.glulamD,
    });
  }
  return t;
}
const TINTS = [0, 1, 2, 3, 4, 5].map(tintFor);
/** La table de recoloration des Mahina à un âge (0 à 5) */
export const civTint = (age: number): ReadonlyMap<number, number> => TINTS[Math.max(0, Math.min(5, age))];

// ---------- Le kit des Mahina ----------

type Pose = 'idle' | 'cheer' | 'run';
/** Ce que `models.ts` prête aux modèles des Mahina : personnages, fumées, flammes, pièces qui ondulent, sol de chantier */
export interface MahinaKit {
  figure(p: Parts, x: number, z: number, body: number, ry?: number, sit?: boolean, hair?: number, pose?: Pose, up?: number): void;
  smoke(x: number, y: number, z: number, kind: number): void;
  flame(x: number, y: number, z: number, s?: number): void;
  sway(pivot: [number, number, number], axis: [number, number, number], amp: number, freq: number): Parts;
  sink(h: number): void;
  placed(p: Parts, x: number, z: number, ry: number, k: number, draw: () => void): void;
  workGround(p: Parts, seed: number, busy: number[][], o: { half?: number; y?: number; patches?: number; tint?: number; stumps?: number; ferns?: number; chips?: number; chip?: number; flints?: number; pebbles?: number; fagots?: number }): void;
  dryingRack(p: Parts, x: number, z: number, ry: number, fish?: boolean): void;
  wickerBasket(p: Parts, x: number, z: number, fill: number, s?: number): void;
  palmTree(p: Parts, x: number, z: number, h: number, y0?: number): void;
  trampled(p: Parts, x: number, z: number, r: number, seed: number, y?: number): void;
}
let K: MahinaKit;

const dark = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
const HAIR = 0x2a221e;
/** Les étoffes des habitants, par âge : tapa et pareu, puis chemises à motifs, puis tenues tressées (rien du cliché) */
const CLOTHES = [
  [P0.tapa, P1.ochre, P0.tapaBrown, 0xc89a5a, 0x9a6a44],
  [P0.tapa, P1.ochre, P0.tapaBrown, P1.mat, 0x8e5a3a],
  [P0.tapa, P2.lashRed, P0.tapaBrown, P1.mat, P1.nightBlue],
  [P3.lime, P3.paintBlue, 0xd8786c, P3.paintGreen, 0xe0b04a],
  [P3.lime, P3.paintBlue, 0xd8786c, P3.paintGreen, 0xe0a03a, P4.solar],
  [P5.shell, P5.weave, 0x8a7ab8, P1.nacre, P5.algae],
];
const cloth = (age: number, i: number) => CLOTHES[age][Math.abs(Math.round(i)) % CLOTHES[age].length];
const LEAF = 0x5fa84a, TARO = 0x4f8a3e, COCO = 0x6a4a2a, WATER = 0x5f8fa0, LAMP = 0xffd08a;

/** Un repère local (origine, hauteur, cap) : on y dessine comme au centre du lot, il pose les pièces là où il faut */
class Fr {
  constructor(public p: Parts, public x = 0, public y = 0, public z = 0, public ry = 0) {}
  at(u: number, w: number): [number, number] { const c = Math.cos(this.ry), s = Math.sin(this.ry); return [this.x + u * c + w * s, this.z - u * s + w * c]; }
  sub(u: number, v: number, w: number, ry = 0) { const [x, z] = this.at(u, w); return new Fr(this.p, x, this.y + v, z, this.ry + ry); }
  add(g: THREE.BufferGeometry, u: number, v: number, w: number, c: number, ry = 0, glow: Glow = false, rz = 0, rx = 0) { const [x, z] = this.at(u, w); this.p.add(g, x, this.y + v, z, c, this.ry + ry, glow, rz, rx); }
  box(wd: number, h: number, d: number, u: number, v: number, w: number, c: number, ry = 0, glow: Glow = false, rz = 0) { this.add(new THREE.BoxGeometry(wd, h, d).translate(0, h / 2, 0), u, v, w, c, ry, glow, rz); }
  cyl(rt: number, rb: number, h: number, seg: number, u: number, v: number, w: number, c: number, glow: Glow = false) { this.add(new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0), u, v, w, c, 0, glow); }
  sphere(r: number, u: number, v: number, w: number, c: number, sy = 1, glow: Glow = false) { this.add(new THREE.IcosahedronGeometry(r, 0).scale(1, sy, 1), u, v, w, c, 0, glow); }
  /** une perche couchée le long de l'axe local x */
  rod(r: number, len: number, u: number, v: number, w: number, c: number, ry = 0, rz = 0) { this.add(new THREE.CylinderGeometry(r, r, len, 5).rotateZ(Math.PI / 2), u, v, w, c, ry, false, rz); }
  fig(u: number, w: number, body: number, ry = 0, sit = false, pose: Pose = 'idle', up = 0) { const [x, z] = this.at(u, w); K.figure(this.p, x, z, body, this.ry + ry, sit, HAIR, pose, this.y + up); }
  smoke(u: number, v: number, w: number, k = 1) { const [x, z] = this.at(u, w); K.smoke(x, this.y + v, z, k); }
  flame(u: number, v: number, w: number, s = 1) { const [x, z] = this.at(u, w); K.flame(x, this.y + v, z, s); }
  palm(u: number, w: number, h: number) { const [x, z] = this.at(u, w); K.palmTree(this.p, x, z, h, this.y + 0.012); }
}

/** Les points d'un « stade » (deux demi-cercles de rayon r reliés par des côtés droits de longueur m, le long de x) */
function stadium(m: number, r: number, segs: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= segs; i++) { const a = -Math.PI / 2 + (i / segs) * Math.PI; out.push([m / 2 + r * Math.cos(a), r * Math.sin(a)]); }
  for (let i = 0; i <= segs; i++) { const a = Math.PI / 2 + (i / segs) * Math.PI; out.push([-m / 2 + r * Math.cos(a), r * Math.sin(a)]); }
  return out;
}

/**
 * Coque en stade, la forme des Mahina : un profil [rayon, hauteur] du bas vers le haut, tourné autour d'un faîte de
 * longueur m. Un profil droit qui finit à 0 : le toit de palmes arrondi aux deux bouts (fare pote'e) ; bombé : la coque de
 * béton ou de bois du Moderne ; en lentille fermée : les coques nacrées des cités-récifs. `cap` ferme le haut, le bas ou
 * les deux
 */
function shell(F: Fr, u: number, v: number, w: number, m: number, prof: number[][], c: number, o: { segs?: number; ry?: number; glow?: Glow; cap?: 'top' | 'both' } = {}) {
  const segs = o.segs ?? 5, rings = prof.map(([r, h]) => stadium(m, r, segs).map(([a, b]) => [a, h, b]));
  const yc = prof.reduce((s, q) => s + q[1], 0) / prof.length, pos: number[] = [];
  const tri = (a: number[], b: number[], c2: number[]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-12) return;
    const cx = (a[0] + b[0] + c2[0]) / 3, cy = (a[1] + b[1] + c2[1]) / 3, cz = (a[2] + b[2] + c2[2]) / 3;
    const ox = cx - Math.max(-m / 2, Math.min(m / 2, cx)), oy = cy - yc;
    if (nx * ox + ny * oy + nz * cz < 0) pos.push(...a, ...c2, ...b); else pos.push(...a, ...b, ...c2);
  };
  for (let k = 0; k + 1 < rings.length; k++) {
    const A = rings[k], B = rings[k + 1], n = A.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], B[i]); tri(A[j], B[j], B[i]); }
  }
  const fan = (R: number[][], h: number) => { const n = R.length; for (let i = 0; i < n; i++) tri([0, h, 0], R[i], R[(i + 1) % n]); };
  if (o.cap) fan(rings[rings.length - 1], prof[prof.length - 1][1]);
  if (o.cap === 'both') fan(rings[0], prof[0][1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  F.add(g, u, v, w, c, o.ry ?? 0, o.glow ?? false);
}

/**
 * Le grand toit de palmes des Mahina, arrondi aux deux bouts (jamais de coins relevés) : la couverture, son égout épais
 * plus sombre, un rang de palmes plus haut, et le faîtage, une perche liée qui dépasse et se relève aux deux bouts.
 * `lash` : les couleurs des ligatures du faîtage (noires et rouges au Médiéval)
 */
function fareRoof(F: Fr, u: number, v: number, w: number, m: number, R: number, H: number, o: { c?: number; ry?: number; lash?: number[]; ridge?: boolean; segs?: number; fringe?: boolean } = {}) {
  const c = o.c ?? P0.thatch, ry = o.ry ?? 0, segs = o.segs ?? 5;
  shell(F, u, v, w, m, [[R, 0], [0, H]], c, { ry, segs });
  shell(F, u, v, w, m, [[R + 0.02, -0.035], [R * 0.6, H * 0.4 - 0.03]], dark(c, 0.72), { ry, segs });
  const light = new THREE.Color(c).lerp(new THREE.Color(P0.thatchL), 0.35).getHex();
  // les rangs de palmes, chacun posé un peu au-dessus du précédent
  for (const [f, col] of [[0.25, dark(c, 0.94)], [0.5, light], [0.72, c]] as [number, number][]) shell(F, u, v, w, m, [[R * (1 - f) + 0.014, H * f], [0, H + 0.012 + f * 0.006]], col, { ry, segs });
  // la frange : des mèches de palmes qui pendent sous l'égout
  if (o.fringe !== false) {
    const G = F.sub(u, v, w, ry);
    stadium(m, R + 0.012, segs * 2).forEach(([a, b], i) => { if (i % 2 === 0) G.box(0.018, 0.04, 0.006, a, -0.05, b, dark(c, 0.62 + (i % 3) * 0.06), Math.atan2(a - Math.max(-m / 2, Math.min(m / 2, a)), b)); });
  }
  if (o.ridge === false) return;
  const G = F.sub(u, v, w, ry), L = m + 0.1;
  G.rod(0.012, L, 0, H + 0.02, 0, P0.postD);
  for (const s of [-1, 1]) G.add(new THREE.CylinderGeometry(0.009, 0.012, 0.09, 4).translate(0, 0.045, 0), s * L / 2, H + 0.015, 0, P0.postD, 0, false, -s * 0.9);
  const lash = o.lash ?? [P0.sennit];
  const n = Math.max(2, Math.round(L / 0.09));
  for (let i = 0; i <= n; i++) G.add(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 6).rotateZ(Math.PI / 2), -L / 2 + 0.03 + (i * (L - 0.06)) / n, H + 0.02, 0, lash[i % lash.length]);
}

/** Paepae : plateforme de basalte en assises de deux tons, dalle du dessus, marche devant (largeur le long de x) */
function paepae(F: Fr, u: number, w: number, wd: number, d: number, h: number, seed: number, top = P0.basaltL, step = true) {
  F.box(wd, h, d, u, 0, w, P0.basalt);
  F.box(wd - 0.016, 0.01, d - 0.016, u, h, w, top);
  const n = Math.max(3, Math.round(wd / 0.11));
  for (let i = 0; i < n; i++) {
    const hh = hash2(i, 1, seed), hy = hash2(i, 2, seed);
    F.box(wd / n - 0.01, h * (0.35 + hy * 0.3), 0.01, u - wd / 2 + (i + 0.5) * (wd / n), h * (0.1 + hh * 0.2), w + d / 2, hh > 0.5 ? P0.basaltL : dark(P0.basalt, 0.82));
  }
  for (const s of [-1, 1]) F.box(0.01, h * 0.45, d * 0.4, u + s * wd / 2, h * 0.25, w + (hash2(s, 3, seed) - 0.5) * d * 0.4, P0.basaltL);
  if (step) { F.box(0.18, h * 0.5, 0.06, u, 0, w + d / 2 + 0.03, P0.basaltL); }
}

/** Frise de tapa : bande crème et dents brunes et noires, alternées (le long de l'axe local x, tournée de ry) */
function tapa(F: Fr, u: number, v: number, w: number, len: number, h = 0.03, ry = 0, n0 = 0) {
  const G = F.sub(u, 0, w, ry);
  G.box(len, h, 0.006, 0, v, 0, P0.tapa);
  const n = Math.max(3, Math.floor(len / 0.034));
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + ((i + 0.5) * len) / n, up = (i + n0) % 2 === 0;
    G.add(new THREE.CircleGeometry(h * 0.42, 3), x, v + h * 0.5, 0.0036, up ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  }
}

/** Poteau de bois sculpté, sobre : entailles en anneaux, deux tons, et une tête en chevrons au sommet */
function carvedPost(F: Fr, u: number, w: number, h: number, r = 0.016, top = true) {
  F.cyl(r, r * 1.1, h, 6, u, 0, w, P1.carved);
  for (let k = 1; k < 4; k++) F.cyl(r * 1.18, r * 1.18, 0.012, 6, u, h * (k / 4.2), w, P1.carvedD);
  if (top) { F.cyl(r * 1.3, r * 1.05, 0.04, 6, u, h, w, P1.carvedD); F.cyl(r * 0.6, r * 1.3, 0.025, 6, u, h + 0.04, w, P1.carved); }
}

/** Pirogue à balancier (va'a), le long de x, tournée de ry : coque taillée, creux sombre, flotteur et ses deux bras liés, pagaie */
function vaa(F: Fr, u: number, w: number, ry: number, len = 0.36, hull = P0.post) {
  const G = F.sub(u, 0, w, ry);
  G.add(new THREE.CylinderGeometry(0.03, 0.03, len * 0.72, 6).rotateZ(Math.PI / 2).scale(1, 0.75, 1), 0, 0.03, 0, hull);
  for (const s of [-1, 1]) G.add(new THREE.ConeGeometry(0.03, len * 0.16, 6).rotateZ(-s * Math.PI / 2).scale(1, 0.75, 1), s * len * 0.44, 0.03, 0, hull);
  G.box(len * 0.68, 0.004, 0.034, 0, 0.051, 0, dark(hull, 0.55));
  G.rod(0.011, len * 0.5, 0, 0.022, 0.15, P0.bamboo);
  for (const s of [-1, 1]) { G.box(0.012, 0.01, 0.17, s * len * 0.14, 0.055, 0.075, P0.post); G.box(0.008, 0.035, 0.008, s * len * 0.14, 0.022, 0.15, P0.postD); }
  G.box(0.11, 0.004, 0.016, len * 0.08, 0.057, -0.004, P0.postD, 0.3);
}

/** Four de terre (umu) : tas de feuilles de bananier sur les pierres chaudes, qui fume */
function umu(F: Fr, u: number, w: number) {
  F.sphere(0.06, u, 0, w, 0x6f8a3e, 0.45);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; F.sphere(0.017, u + Math.cos(a) * 0.072, 0.006, w + Math.sin(a) * 0.072, i % 2 ? P0.basalt : P0.basaltL, 0.7); }
  F.smoke(u, 0.05, w, 1);
}

/** Tas de noix de coco, et une ouverte */
function cocos(F: Fr, u: number, w: number, n = 6) {
  for (let i = 0; i < n; i++) { const a = i * 2.3, r = i < 4 ? 0.03 : 0.012; F.sphere(0.02, u + Math.cos(a) * r, i < 4 ? 0.016 : 0.045, w + Math.sin(a) * r, i % 3 ? COCO : 0x8a6a3a); }
  F.cyl(0.018, 0.012, 0.016, 6, u + 0.06, 0, w + 0.02, P0.tapa);
}

/** Étoffe de tapa qui sèche entre deux perches, au vent ; ses dents et ses losanges bruns et noirs */
function tapaFrame(F: Fr, u: number, w: number, ry: number) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) G.cyl(0.007, 0.009, 0.27, 4, s * 0.12, 0, 0, P0.postD);
  G.rod(0.006, 0.27, 0, 0.26, 0, P0.post);
  const [x, z] = F.at(u, w), R = F.ry + ry, c = Math.cos(R), s = Math.sin(R);
  const sw = K.sway([x, F.y + 0.255, z], [c, 0, -s], 0.12, 0.8);
  sw.add(new THREE.BoxGeometry(0.2, 0.16, 0.004).translate(0, -0.085, 0), 0, 0, 0, P0.tapa, R);
  for (let k = 0; k < 5; k++) {
    const du = -0.08 + k * 0.04;
    for (const [dv, up] of [[-0.03, true], [-0.13, false]] as [number, boolean][]) sw.add(new THREE.CircleGeometry(0.014, 3), du * c + 0.003 * s, dv, -du * s + 0.003 * c, up ? P0.tapaBrown : P0.tapaBlack, R, false, up ? Math.PI / 2 : -Math.PI / 2);
    sw.add(new THREE.CircleGeometry(0.01, 4), du * c + 0.003 * s, -0.08, -du * s + 0.003 * c, k % 2 ? P0.tapaBrown : P0.tapaBlack, R);
  }
}

/** Taches de sable corallien et de terre battue sous les pas (jamais un disque plein) */
function sand(F: Fr, seed: number, n = 5, half = 0.42, col = P0.sand) {
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash2(i, k, seed);
    F.add(new THREE.CircleGeometry(0.08 + h(1) * 0.1, 7).rotateX(-Math.PI / 2).scale(1.4, 1, 0.9), (h(2) * 2 - 1) * half, 0.003 + i * 0.0006, (h(3) * 2 - 1) * half, i % 3 ? col : dark(col, 0.86), h(4) * 3);
  }
}

/** Carré de taros : boue sombre, grandes feuilles en cœur sur leurs tiges */
function taroPatch(F: Fr, u: number, w: number, wd: number, d: number, seed: number) {
  F.box(wd, 0.012, d, u, 0, w, 0x4a3e30);
  F.box(wd - 0.02, 0.002, d - 0.02, u, 0.012, w, WATER);
  const nx = Math.max(2, Math.round(wd / 0.07)), nz = Math.max(1, Math.round(d / 0.07));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = u - wd / 2 + ((i + 0.5) * wd) / nx, z = w - d / 2 + ((j + 0.5) * d) / nz, h = 0.05 + hash2(i, j, seed) * 0.03;
    F.cyl(0.003, 0.003, h, 3, x, 0.01, z, 0x6a8a4a);
    F.add(new THREE.ConeGeometry(0.03, 0.02, 5).rotateX(0.5), x, 0.01 + h, z, i % 2 ? TARO : dark(TARO, 0.85), hash2(i, j + 7, seed) * 6);
  }
}

/** Buisson d'hibiscus ou de tiaré, fleurs rouges ou blanches */
function bush(F: Fr, u: number, w: number, s = 1, flower = 0xd8484a) {
  F.sphere(0.05 * s, u, 0.02, w, 0x4f8a3e, 0.8);
  for (let k = 0; k < 4; k++) F.sphere(0.012 * s, u + Math.cos(k * 1.7) * 0.04 * s, 0.05 * s, w + Math.sin(k * 1.7) * 0.04 * s, flower);
}

/** Torche de bambou plantée, sa flamme */
function torch(F: Fr, u: number, w: number, h = 0.3) {
  F.cyl(0.008, 0.01, h, 4, u, 0, w, P0.bamboo);
  for (const k of [0.3, 0.7]) F.cyl(0.011, 0.011, 0.008, 4, u, h * k, w, P0.postD);
  F.flame(u, h, w, 0.6);
}

/** Tambour de bois (pahu) : fût sculpté, peau tendue et ses lacets */
function drum(F: Fr, u: number, w: number, h = 0.12) {
  F.cyl(0.035, 0.028, h, 7, u, 0, w, P1.carved);
  F.cyl(0.038, 0.038, 0.008, 7, u, h, w, P0.tapa);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; F.box(0.004, h * 0.6, 0.004, u + Math.cos(a) * 0.036, h * 0.4, w + Math.sin(a) * 0.036, P0.sennit); }
  F.cyl(0.03, 0.03, 0.012, 7, u, h * 0.3, w, P1.carvedD);
}

// ---------- Les maisons ----------

/** Le fare d'une époque : poteaux, murs de nattes (ou de bambou), porte, et son grand toit arrondi */
function fareBody(F: Fr, m: number, r: number, wallH: number, wall: number, door: number, o: { lash?: number[]; roof?: number; R?: number; H?: number; posts?: number } = {}) {
  shell(F, 0, 0, 0, m, [[r, 0], [r, wallH]], wall, { segs: 4 });
  // les tresses des nattes : deux lignes plus sombres
  for (const h of [wallH * 0.35, wallH * 0.7]) shell(F, 0, h, 0, m, [[r + 0.003, 0], [r + 0.003, 0.008]], dark(wall, 0.8), { segs: 4 });
  for (const [a, b] of stadium(m, r + 0.006, 2)) F.cyl(0.012, 0.013, wallH, 5, a, 0, b, o.posts ?? P0.post);
  F.box(0.1, wallH * 0.85, 0.02, 0, 0, r - 0.002, door);
  fareRoof(F, 0, wallH, 0, m, o.R ?? r + 0.09, o.H ?? 0.36, { c: o.roof, lash: o.lash });
}

/** Grenier sur pilotis (pata) : quatre pieux, plancher, petit toit arrondi, l'échelle taillée dans un tronc */
function granary(F: Fr, u: number, w: number, roof: number) {
  const G = F.sub(u, 0, w);
  for (const [a, b] of [[-0.05, -0.04], [0.05, -0.04], [-0.05, 0.04], [0.05, 0.04]]) G.cyl(0.008, 0.01, 0.13, 4, a, 0, b, P0.postD);
  G.box(0.14, 0.012, 0.11, 0, 0.13, 0, P0.post);
  G.box(0.11, 0.07, 0.08, 0, 0.142, 0, P1.mat);
  fareRoof(G, 0, 0.21, 0, 0.04, 0.085, 0.12, { c: roof, ridge: false, segs: 3 });
  G.add(new THREE.BoxGeometry(0.02, 0.17, 0.01).translate(0, 0.085, 0), 0.02, 0, 0.075, P0.post, 0, false, 0.3);
}

function house0(F: Fr, o: ModelOpts) {
  const v = o.v, sh = v % 3, seed = 900 + v;
  sand(F, seed);
  if (sh === 0) {
    // fare ovale : le toit de palmes descend jusqu'au sol ; auvent sur deux perches devant l'entrée, natte roulée
    fareRoof(F, 0, 0, -0.06, 0.26, 0.26, 0.5);
    F.box(0.12, 0.14, 0.03, 0, 0, 0.17, 0x2e2420);
    for (const s of [-1, 1]) F.cyl(0.008, 0.01, 0.17, 4, s * 0.08, 0, 0.27, P0.postD);
    fareRoof(F, 0, 0.16, 0.24, 0.1, 0.07, 0.06, { c: P0.thatchD, ridge: false, segs: 3 });
    F.rod(0.014, 0.12, 0, 0.13, 0.19, P1.mat);
  } else if (sh === 1) {
    // fale rond : poteaux en cercle sur un rond de pierres, côtés ouverts, stores de palmes à demi baissés derrière
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; F.sphere(0.024, Math.cos(a) * 0.28, 0.006, Math.sin(a) * 0.28 - 0.04, i % 2 ? P0.basalt : P0.basaltL, 0.6); }
    F.add(new THREE.CircleGeometry(0.25, 9).rotateX(-Math.PI / 2), 0, 0.012, -0.04, P1.mat);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; F.cyl(0.011, 0.012, 0.16, 5, Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24 - 0.04, P0.post); }
    for (let i = 0; i < 4; i++) { const a = Math.PI + (i / 4) * Math.PI + 0.6; F.box(0.17, 0.07, 0.01, Math.cos(a) * 0.245, 0.09, Math.sin(a) * 0.245 - 0.04, P0.thatchL, Math.PI / 2 - a); }
    fareRoof(F, 0, 0.16, -0.04, 0, 0.32, 0.34);
    F.fig(-0.06, -0.02, cloth(0, v + 1), 0.4, true);
    F.fig(0.08, -0.1, cloth(0, v + 2), -0.6, true);
  } else {
    // fare et son grenier sur pilotis
    fareRoof(F, -0.1, 0, -0.08, 0.18, 0.22, 0.44);
    F.box(0.11, 0.13, 0.03, -0.1, 0, 0.13, 0x2e2420);
    granary(F, 0.3, -0.24, P0.thatchD);
  }
  // la vie autour : le four de terre, les cocos, la pirogue tirée sur ses rouleaux ou l'étoffe qui sèche, les palmiers
  const side = v % 2 ? 1 : -1;
  umu(F, side * 0.33, 0.3);
  cocos(F, -side * 0.36, -0.36);
  if (v % 4 < 2) { vaa(F, -side * 0.2, 0.38, 0.1 * side, 0.34); for (const s of [-1, 1]) F.rod(0.01, 0.12, -side * 0.2 + s * 0.08, 0.006, 0.38, P0.postD, Math.PI / 2 + 0.1 * side); }
  else tapaFrame(F, -side * 0.24, 0.36, 0.1);
  F.palm(-side * 0.38, -0.22 + (v % 3) * 0.05, 0.62);
  if (v % 3 !== 1) F.palm(side * 0.4, -0.34, 0.5);
  // l'habitante bat l'écorce sur sa bûche, un autre revient avec les poissons
  F.rod(0.018, 0.14, side * 0.14, 0.006, 0.32, P0.post);
  F.fig(side * 0.14, 0.4, cloth(0, v), Math.PI, true);
  if (!o.F) { for (let k = 0; k < 3; k++) { F.sphere(0.03, -0.1 + k * 0.1, 0, 0.44, 0x7a5a3a, 0.5); F.add(new THREE.ConeGeometry(0.025, 0.05, 4), -0.1 + k * 0.1, 0.02, 0.44, LEAF); } }
  else { const [x, z] = F.at(side * 0.33, 0.08); K.dryingRack(F.p, x, z, 1.3, true); }
}

function house1(F: Fr, o: ModelOpts) {
  const v = o.v, seed = 920 + v, xa = o.L ? -0.5 : -0.44, xb = o.R ? 0.5 : 0.44, side = v % 2 ? 1 : -1;
  sand(F, seed, 3);
  paepae(F, (xa + xb) / 2, -0.07, xb - xa, 0.6, 0.07, seed);
  const G = F.sub(0, 0.08, -0.1);
  fareBody(G, 0.28, 0.17, 0.15, P1.mat, 0x2e2420, { R: 0.26, H: 0.34 });
  // l'entrée : deux poteaux sculptés, la frise de tapa au-dessus, un store de natte roulé
  for (const s of [-1, 1]) carvedPost(G, s * 0.075, 0.2, 0.15, 0.012, false);
  tapa(G, 0, 0.13, 0.205, 0.17, 0.026);
  G.rod(0.012, 0.16, 0.2, 0.13, 0.17, P1.mat);
  // sur la plateforme : la natte où l'on tresse, le bol de bois, une femme au travail
  G.box(0.16, 0.004, 0.1, -side * 0.24, 0, 0.24, P1.mat, 0.2);
  G.cyl(0.03, 0.02, 0.025, 7, -side * 0.18, 0, 0.27, P1.carved);
  G.fig(-side * 0.26, 0.24, cloth(1, v), side * 0.6, true);
  // les abords : taros (ou un banc de pierre côté rue), four de terre, palmiers, l'étoffe qui sèche
  if (!o.F) taroPatch(F, side * 0.16, 0.39, 0.4, 0.13, seed);
  else { F.box(0.2, 0.04, 0.05, side * 0.24, 0, 0.36, P0.basaltL); F.fig(side * 0.3, 0.42, cloth(1, v + 3), Math.PI, false); }
  umu(F, -side * 0.36, 0.34);
  F.palm(side * 0.4, -0.42, 0.6);
  if (v % 3) F.palm(-side * 0.42, -0.38, 0.5);
  if (v % 2) tapaFrame(F, side * 0.36, 0.04, Math.PI / 2); else { cocos(F, side * 0.38, 0.06); K.wickerBasket(F.p, ...F.at(side * 0.36, -0.06), 0xd8b040, 0.8); }
}

function house2(F: Fr, o: ModelOpts) {
  const v = o.v, seed = 940 + v, xa = o.L ? -0.5 : -0.46, xb = o.R ? 0.5 : 0.46, side = v % 2 ? 1 : -1;
  const roof = [P0.thatch, dark(P0.thatch, 0.9), new THREE.Color(P0.thatch).lerp(new THREE.Color(P0.thatchL), 0.5).getHex()][(o.row ?? v) % 3];
  sand(F, seed, 3);
  // la plateforme à deux gradins
  paepae(F, (xa + xb) / 2, -0.1, xb - xa, 0.62, 0.06, seed, P0.basaltL, false);
  paepae(F, 0, -0.14, 0.64, 0.42, 0.06, seed + 1, P1.coralD);
  F.box(0.2, 0.06, 0.07, 0, 0, 0.24, P0.basaltL); F.box(0.18, 0.03, 0.06, 0, 0.06, 0.13, P0.basaltL);
  const G = F.sub(0, 0.12, -0.15);
  // le fare pote'e : murs de bambou serrés, faîtage aux ligatures noires et rouges
  fareBody(G, 0.4, 0.14, 0.2, P0.bamboo, 0x2a2220, { lash: [P2.lashBlack, P2.lashRed], roof, R: 0.24, H: 0.4, posts: P1.carved });
  for (const [a, b] of stadium(0.4, 0.143, 4)) G.box(0.006, 0.2, 0.006, a, 0, b, dark(P0.bamboo, 0.75));
  // la ceinture de ligatures noires et rouges en losanges, en haut des murs
  for (let k = 0; k < 9; k++) G.add(new THREE.CircleGeometry(0.011, 4), -0.2 + k * 0.05, 0.18, 0.146, k % 2 ? P2.lashRed : P2.lashBlack);
  // aux deux bouts du faîte, les planches de rive sculptées qui se croisent et dépassent, leurs dents rouges
  for (const sx of [-1, 1]) for (const t of [-1, 1]) {
    G.add(new THREE.BoxGeometry(0.018, 0.11, 0.01).translate(0, 0.055, 0), sx * 0.26, 0.38, -t * 0.02, P1.carvedD, Math.PI / 2, false, t * 0.5);
    G.add(new THREE.CircleGeometry(0.008, 3), sx * 0.27, 0.44, t * 0.03, P2.lashRed, sx * Math.PI / 2);
  }
  // la planche sculptée au-dessus de la porte, ses ligatures en losanges, les deux poteaux gardiens
  G.box(0.2, 0.035, 0.012, 0, 0.13, 0.17, P1.carved);
  for (let k = 0; k < 5; k++) G.add(new THREE.CircleGeometry(0.01, 4), -0.08 + k * 0.04, 0.1475, 0.177, k % 2 ? P2.lashRed : P2.lashBlack);
  for (const s of [-1, 1]) carvedPost(G, s * 0.085, 0.2, 0.16, 0.013);
  // les abords : palissade de bambou et taros (côté jardin), grenier sur pilotis, pirogue sous son abri, palmiers
  if (!o.F) {
    for (let i = 0; i < 9; i++) F.cyl(0.008, 0.008, 0.1 + (i % 2) * 0.02, 4, -0.42 + i * 0.105, 0, 0.46, P0.bamboo);
    F.rod(0.005, 0.86, 0, 0.07, 0.46, P0.postD);
    taroPatch(F, -side * 0.2, 0.36, 0.34, 0.1, seed);
    bush(F, side * 0.3, 0.36, 1, 0xf4f0e8);
  } else { F.fig(side * 0.22, 0.4, cloth(2, v), 0.3); F.fig(side * 0.32, 0.36, cloth(2, v + 2), -2.4); }
  if (v % 2) granary(F, side * 0.38, -0.36, roof); else { vaa(F, side * 0.32, 0.2, Math.PI / 2, 0.32); }
  F.palm(-side * 0.42, -0.4, 0.62);
  umu(F, -side * 0.38, 0.24);
  G.fig(side * 0.2, 0.25, cloth(2, v + 1), Math.PI / 2 * side, true);
}

/** Toit de tôle peinte qui garde la forme arrondie, ses nervures */
function ironRoof(F: Fr, m: number, R: number, H: number, c: number) {
  shell(F, 0, 0, 0, m, [[R, 0], [R * 0.45, H * 0.62], [0, H]], c);
  shell(F, 0, -0.012, 0, m, [[R + 0.012, 0], [R + 0.004, 0.012]], dark(c, 0.7));
  for (let k = 0; k < 4; k++) { const x = -m / 2 + (k * m) / 3; F.add(new THREE.BoxGeometry(0.008, 0.006, R * 1.15).translate(0, 0, R * 0.55), x, H * 0.28, 0, dark(c, 0.8), 0, false, 0); }
  F.rod(0.008, m + 0.02, 0, H, 0, dark(c, 0.7));
}

function house3(F: Fr, o: ModelOpts) {
  const v = o.v, seed = 960 + v, xa = o.L ? -0.5 : -0.44, xb = o.R ? 0.5 : 0.44, side = v % 2 ? 1 : -1;
  const paint = [P3.paintRust, P3.paintGreen, P3.paintBlue][(o.row ?? v) % 3], shut = [P3.paintGreen, P3.paintBlue, P3.paintRust][v % 3];
  paepae(F, (xa + xb) / 2, -0.06, xb - xa, 0.6, 0.05, seed, P1.coral, false);
  const G = F.sub(0, 0.06, -0.12);
  // la maison de chaux de corail, sa frise de tapa peinte sous l'égout
  G.box(0.56, 0.26, 0.32, 0, 0, 0, P3.lime);
  G.box(0.57, 0.03, 0.33, 0, 0, 0, P3.limeD);
  tapa(G, 0, 0.225, 0.163, 0.54, 0.026);
  const R = G.sub(0, 0.26, 0);
  ironRoof(R, 0.32, 0.23, 0.26, paint);
  // fenêtres à volets peints, porte, véranda sur poteaux sculptés, son toit en appentis
  for (const s of [-1, 1]) {
    G.box(0.08, 0.1, 0.01, s * 0.17, 0.08, 0.161, P3.win, 0, true);
    for (const t of [-1, 1]) G.box(0.035, 0.1, 0.008, s * 0.17 + t * 0.06, 0.08, 0.163, shut);
  }
  G.box(0.09, 0.17, 0.012, 0, 0, 0.162, P1.carvedD);
  G.box(0.6, 0.012, 0.14, 0, 0, 0.23, P0.post);
  for (const x of [-0.27, -0.09, 0.09, 0.27]) carvedPost(G, x, 0.29, 0.2, 0.01, false);
  G.add(new THREE.BoxGeometry(0.64, 0.01, 0.18).translate(0, 0, 0.09), 0, 0.235, 0.15, paint, 0, false, 0, 0.3);
  G.rod(0.005, 0.56, 0, 0.08, 0.295, P3.lime);
  // la lampe à pétrole de la véranda, le fauteuil à bascule, l'aïeule qui s'y repose
  G.box(0.02, 0.03, 0.02, side * 0.18, 0.16, 0.285, LAMP, 0, true);
  G.fig(-side * 0.16, 0.25, cloth(3, v), Math.PI * 0.1, true);
  // derrière : la cuisine sous son toit de palmes qui fume, la citerne de tôle
  F.box(0.16, 0.1, 0.12, -side * 0.32, 0, -0.38, P0.bamboo);
  fareRoof(F, -side * 0.32, 0.1, -0.38, 0.06, 0.1, 0.12, { ridge: false, segs: 3 });
  F.smoke(-side * 0.32, 0.24, -0.38, 0);
  F.cyl(0.06, 0.06, 0.16, 8, side * 0.36, 0, -0.36, P3.iron);
  for (const h of [0.05, 0.1]) F.cyl(0.062, 0.062, 0.006, 8, side * 0.36, h, -0.36, dark(P3.iron, 0.8));
  // le jardin : clôture peinte, hibiscus et tiaré, un manguier (ou côté rue, un vélo contre la véranda)
  if (!o.F) {
    for (let i = 0; i < 9; i++) F.box(0.016, 0.08, 0.012, -0.42 + i * 0.105, 0, 0.47, P3.lime);
    F.box(0.86, 0.012, 0.01, 0, 0.055, 0.47, P3.lime);
    bush(F, -0.3, 0.4, 1.1); bush(F, 0.3, 0.4, 1, 0xf4f0e8); bush(F, 0.05, 0.4, 0.8, 0xe0a040);
  } else { F.fig(side * 0.3, 0.4, cloth(3, v + 2), -0.4); }
  F.palm(side * 0.43, 0.1, 0.6);
}

function house4(F: Fr, o: ModelOpts) {
  const v = o.v, side = v % 2 ? 1 : -1, xa = o.L ? -0.5 : -0.46, xb = o.R ? 0.5 : 0.46;
  const wood = v % 3 === 0, roofC = wood ? P4.glulam : P4.concrete;
  // le socle et la terrasse de bois
  F.box(xb - xa, 0.04, 0.62, (xa + xb) / 2, 0, -0.06, P4.concreteD);
  F.box(0.8, 0.012, 0.2, 0, 0.04, 0.16, P4.glulamD);
  const G = F.sub(0, 0.04, -0.12);
  // la maison : murs de béton blanc, grande baie vitrée à montants de bois lamellé, brise-soleil de lattes
  G.box(0.6, 0.24, 0.3, 0, 0, 0, P4.concrete);
  G.box(0.36, 0.2, 0.01, -side * 0.06, 0.01, 0.152, P4.glass, 0, true);
  for (let k = 0; k < 5; k++) G.box(0.012, 0.2, 0.014, -side * 0.06 - 0.18 + k * 0.09, 0.01, 0.155, P4.glulam);
  for (let k = 0; k < 7; k++) G.box(0.01, 0.2, 0.03, side * 0.2 + (k - 3) * 0.02, 0.02, 0.17, P4.glulam);
  // un grand motif de tapa sur le pignon
  const T = G.sub(side * 0.301, 0, 0, side * Math.PI / 2);
  T.box(0.22, 0.16, 0.004, 0, 0.04, 0, P0.tapa);
  for (let k = 0; k < 4; k++) for (const [y, up] of [[0.08, true], [0.15, false]] as [number, boolean][]) T.add(new THREE.CircleGeometry(0.025, 3), -0.075 + k * 0.05, y, 0.004, up ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  // le grand toit en coque, inspiré du fale, ses côtes de bois sous l'avancée, les panneaux solaires
  shell(G, 0, 0.24, 0, 0.34, [[0.29, 0], [0.26, 0.035], [0.17, 0.08], [0.06, 0.105], [0, 0.11]], roofC, { segs: 6 });
  shell(G, 0, 0.226, 0, 0.34, [[0.3, 0], [0.295, 0.016]], wood ? P4.glulamD : P4.concreteD, { segs: 6 });
  // les côtes de bois lamellé qui enjambent le toit, et leur bouquet dressé au pignon, comme les cases du Centre Tjibaou
  for (const x of [-0.12, 0, 0.12]) for (const [r0, y0, r1, y1] of [[0.29, 0, 0.17, 0.08], [0.17, 0.08, 0, 0.11]]) for (const t of [-1, 1]) {
    const dz = t * (r1 - r0), dy = y1 - y0, L = Math.hypot(dz, dy);
    G.add(new THREE.BoxGeometry(0.014, 0.012, L).translate(0, 0.008, L / 2), x, 0.24 + y0, t * r0, P4.glulamD, 0, false, 0, Math.atan2(-dy, dz));
  }
  for (let k = 0; k < 5; k++) G.box(0.016, 0.22 + k * 0.05 - Math.abs(k - 2) * 0.06, 0.012, -side * (0.42 + Math.abs(k - 2) * 0.01), 0.18, -0.1 + k * 0.05, P4.glulam);
  for (const [a, b] of stadium(0.3, 0.27, 3)) G.add(new THREE.BoxGeometry(0.012, 0.012, 0.1).translate(0, 0, -0.05), a, 0.235, b, P4.glulamD, Math.atan2(a, b));
  const S = G.sub(0, 0.24, -0.13);
  for (const s of [-1, 1]) S.add(new THREE.BoxGeometry(0.13, 0.008, 0.07), s * 0.08, 0.162, 0, P4.solar, 0, false, 0, -0.25);
  // la terrasse : chaise longue, plantes en pot, un vélo ; un habitant
  G.box(0.06, 0.02, 0.12, side * 0.28, 0, 0.3, P4.glulam, 0.3);
  for (const x of [-0.36, 0.36]) { F.cyl(0.03, 0.025, 0.05, 7, x, 0.04, 0.22, P4.concreteD); F.sphere(0.04, x, 0.09, 0.22, 0x4f8a3e); }
  F.fig(-side * 0.18, 0.2, cloth(4, v), 0.4);
  F.palm(side * 0.42, -0.4, 0.66);
  if (!o.F) { bush(F, -0.25, 0.42, 1); bush(F, 0.05, 0.43, 0.9, 0xf4f0e8); F.box(0.8, 0.03, 0.02, 0, 0, 0.47, P4.glulamD); }
}

/** Hauteurs des tours de l'âge futuriste selon leur rang (comme FUTURE_HOUSE_H de models.ts) */
const TOWER_H = [2.0, 2.7, 3.4, 3.9];

function house5(F: Fr, o: ModelOpts) {
  const v = o.v, tier = o.tier ?? 1, H = TOWER_H[tier] + ((v >> 1) % 3) * 0.12;
  // le bassin et les pilotis, l'anneau du compas d'étoiles au pied
  F.box(0.86, 0.03, 0.7, 0, 0, -0.04, P4.concreteD);
  F.box(0.78, 0.004, 0.62, 0, 0.03, -0.04, WATER);
  F.add(new THREE.TorusGeometry(0.33, 0.008, 3, 16).rotateX(Math.PI / 2), 0, 0.036, -0.04, P5.neon, 0, 'neon');
  for (const [a, b] of stadium(0.1, 0.16, 2)) F.cyl(0.012, 0.016, 0.24, 5, a, 0.03, b - 0.04, P5.shellD);
  if (o.L) F.box(0.2, 0.05, 0.1, -0.42, 1.0, -0.04, P5.pearlGlass, 0, true);
  if (o.R) F.box(0.2, 0.05, 0.1, 0.42, 1.0, -0.04, P5.pearlGlass, 0, true);
  // les coques tressées nacrées, empilées en s'affinant, chacune ceinturée de son jardin de taros et d'algues
  const n = Math.max(4, Math.round((H - 0.4) / 0.3)), step = (H - 0.42) / n;
  for (let i = 0; i < n; i++) {
    // (variante 1 : chaque coque tourne d'un cran sur la précédente ; variante 2 : moins effilée, jardins plus larges)
    const kind = v % 3, y = 0.26 + i * step, t = i / n, r = 0.25 - t * (kind === 2 ? 0.04 : 0.09), m = 0.14 - t * 0.06, c = i % 2 ? P5.shell : P5.weave;
    const ry = kind === 1 ? i * 0.45 : 0, garden = kind === 2 ? 0.05 : 0.03;
    shell(F, 0, y, -0.04, m, [[r * 0.82, 0], [r, step * 0.3], [r * 0.9, step * 0.75], [r * 0.7, step]], c, { segs: 4, ry, cap: i === n - 1 ? 'top' : undefined });
    shell(F, 0, y + step * 0.32, -0.04, m, [[r + 0.006, 0], [r + 0.006, step * 0.22]], P5.pearlGlass, { segs: 4, ry, glow: true });
    if (i % 2 === 0 || kind === 2) shell(F, 0, y + step * 0.02, -0.04, m, [[r * 0.86 + garden, 0], [r * 0.86 + garden, 0.03]], P5.algae, { segs: 4, ry });
    if (i % 3 === 1) shell(F, 0, y + step * 0.72, -0.04, m, [[r * 0.92 + 0.004, 0], [r * 0.92 + 0.004, 0.008]], P5.neon, { segs: 4, ry, glow: 'neon' });
  }
  // au sommet : le mât et la voile solaire en pince de crabe
  const top = 0.26 + n * step;
  F.cyl(0.008, 0.01, 0.4, 4, 0, top, -0.04, P5.shellD);
  const sail = new THREE.BufferGeometry();
  sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.16, 0.36, 0, -0.04, 0.4, 0, 0, 0, 0, -0.04, 0.4, 0, 0.16, 0.36, 0], 3));
  F.add(sail, 0, top + 0.02, -0.04, P5.solar, (v % 4) * 0.7);
  F.add(new THREE.TorusGeometry(0.05, 0.005, 3, 10), 0, top + 0.42, -0.04, P5.neon2, 0, 'neon');
  F.fig(0.3, 0.34, cloth(5, v), 0.4);
  F.fig(-0.28, 0.32, cloth(5, v + 2), -0.5);
}

function houseM(F: Fr, age: number, o: ModelOpts) {
  [house0, house1, house2, house3, house4, house5][age](F, o);
}

// ---------- La place du village (3 × 3) ----------

/** Banc de tronc de cocotier, couché */
function trunkBench(F: Fr, u: number, w: number, ry: number) { F.add(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6).rotateZ(Math.PI / 2), u, 0.025, w, P0.post, ry); }

function gather0(F: Fr, o: ModelOpts) {
  const seed = 1100 + o.v;
  sand(F, seed, 9, 1.2);
  // le grand feu au milieu, son cercle de pierres, les bûches
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; F.sphere(0.035, Math.cos(a) * 0.17, 0.01, Math.sin(a) * 0.17, i % 2 ? P0.basalt : P0.basaltL, 0.6); }
  for (let k = 0; k < 5; k++) F.rod(0.02, 0.24, 0, 0.03, 0, P0.postD, (k / 5) * Math.PI, 0.25);
  F.box(0.12, 0.03, 0.12, 0, 0.005, 0, 0xff8a2a, 0.4, true);
  F.flame(0, 0.04, 0, 1.8);
  F.smoke(0, 0.3, 0, 1);
  // les bancs de troncs en cercle, les danseurs, ceux qui chantent assis, les tambours
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    trunkBench(F, Math.cos(a) * 0.72, Math.sin(a) * 0.72, Math.PI / 2 - a);
    F.fig(Math.cos(a) * 0.8, Math.sin(a) * 0.8, cloth(0, i), -Math.PI / 2 - a, true);
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; F.fig(Math.cos(a) * 0.42, Math.sin(a) * 0.42, cloth(0, i + 2), -a, false, 'cheer'); }
  for (const [x, z] of [[-0.55, -0.85], [-0.4, -0.95], [-0.25, -0.98]]) drum(F, x, z, 0.14);
  F.fig(-0.4, -1.05, cloth(0, 4), 0, false);
  // quatre torches, les palmiers du rivage, deux pirogues tirées au sec, le four de terre, les poissons qui sèchent
  for (const [x, z] of [[-1.0, -1.0], [1.0, -1.0], [-1.0, 1.0], [1.0, 1.0]]) torch(F, x, z, 0.34);
  for (const [x, z, h] of [[-1.3, -0.4, 0.8], [-1.25, 0.5, 0.7], [1.3, -1.2, 0.85], [0.6, -1.3, 0.7], [1.32, 0.3, 0.75]]) F.palm(x, z, h);
  vaa(F, 0.95, 1.2, 0.2, 0.42); vaa(F, 0.55, 1.3, -0.1, 0.38, P0.postD);
  umu(F, 1.05, -0.4); umu(F, 1.15, -0.15);
  K.dryingRack(F.p, ...F.at(-1.05, 1.15), 0.3, true);
  cocos(F, 1.2, 0.6, 8);
  K.wickerBasket(F.p, ...F.at(-0.85, 0.5), 0xd8b040);
  tapaFrame(F, -1.2, -1.2, 0.6);
}

function gather1(F: Fr, o: ModelOpts) {
  const seed = 1120 + o.v;
  sand(F, seed, 6, 1.25);
  // la place des danses : dalles de basalte, bordure de pierres dressées, la petite plateforme des anciens au fond
  F.box(2.04, 0.018, 1.44, 0, 0, 0.1, P0.basalt);
  F.box(1.96, 0.02, 1.36, 0, 0, 0.1, P1.coral);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) if ((i + j) % 3 === 0) F.box(0.18, 0.004, 0.18, -0.9 + i * 0.2, 0.02, -0.5 + j * 0.2, P1.coralD);
  for (let i = 0; i < 14; i++) {
    const t = i / 13, x = -1.0 + t * 2.0, h = 0.08 + hash2(i, 1, seed) * 0.06;
    for (const z of [-0.6, 0.8]) if (!(z > 0 && Math.abs(x) < 0.2)) F.box(0.06, h, 0.04, x, 0, z, i % 2 ? P1.coral : P0.basalt);
  }
  paepae(F, 0, -1.0, 1.1, 0.5, 0.1, seed + 3, P1.coralD, false);
  const G = F.sub(0, 0.11, -1.0);
  for (const [a, b] of stadium(0.5, 0.16, 2)) G.cyl(0.014, 0.015, 0.2, 5, a, 0, b, P1.carved);
  G.box(0.8, 0.006, 0.3, 0, 0, 0, P1.mat);
  fareRoof(G, 0, 0.2, 0, 0.5, 0.26, 0.34);
  tapa(G, 0, 0.17, 0.165, 0.7, 0.03);
  for (const x of [-0.25, 0, 0.25]) G.fig(x, -0.02, cloth(1, x * 8 + 3), 0, true);
  // les deux poteaux sculptés de l'entrée, les danseurs en deux rangs, les tambours sous leur abri
  for (const s of [-1, 1]) carvedPost(F, s * 0.22, 0.85, 0.42, 0.026);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) F.fig(-0.5 + i * 0.25, 0.0 + r * 0.25, cloth(1, i + r), Math.PI, false, 'cheer', 0.02);
  for (let i = 0; i < 3; i++) { drum(F, 1.15, -0.3 + i * 0.14, 0.13); F.fig(1.25, -0.3 + i * 0.14, cloth(1, i), -Math.PI / 2, true); }
  fareRoof(F, 1.18, 0.24, -0.16, 0.24, 0.14, 0.16, { ridge: false });
  for (const [a, b] of [[1.08, -0.38], [1.08, 0.06], [1.3, -0.38], [1.3, 0.06]]) F.cyl(0.008, 0.01, 0.24, 4, a, 0, b, P0.post);
  // le public assis sur l'herbe, torches, palmiers, buissons de tiaré
  for (let i = 0; i < 6; i++) F.fig(-1.15, -0.4 + i * 0.18, cloth(1, i + 4), Math.PI / 2, true);
  for (const [x, z] of [[-1.05, 0.95], [1.05, 0.95], [-0.7, -0.65], [0.7, -0.65]]) torch(F, x, z, 0.32);
  for (const [x, z, h] of [[-1.3, -1.25, 0.8], [1.3, -1.2, 0.8], [1.35, 1.15, 0.7], [-1.35, 1.2, 0.75]]) F.palm(x, z, h);
  for (const [x, z] of [[-0.6, 1.2], [0.6, 1.2], [1.25, 0.6]]) bush(F, x, z, 1.3, 0xf4f0e8);
  umu(F, -1.1, 1.0);
}

function gather2(F: Fr, o: ModelOpts) {
  const seed = 1140 + o.v;
  sand(F, seed, 5, 1.25);
  // deux terrasses de basalte : la grande maison des fêtes au fond, la place devant
  paepae(F, 0, -0.75, 2.4, 1.1, 0.08, seed, P0.basaltL, false);
  paepae(F, 0, -0.9, 1.6, 0.6, 0.07, seed + 1, P1.coralD, false);
  for (const s of [-1, 1]) F.box(0.3, 0.07, 0.1, s * 0.35, 0.0, -0.15, P0.basaltL);
  F.box(2.24, 0.014, 1.04, 0, 0, 0.62, P0.basalt);
  F.box(2.16, 0.016, 0.96, 0, 0, 0.62, P1.coral);
  for (let i = 0; i < 10; i++) F.box(0.2, 0.003, 0.2, -0.9 + i * 0.2, 0.016, 0.62 + (i % 2 ? 0.2 : -0.2), P1.coralD);
  const G = F.sub(0, 0.15, -0.9);
  // la maison des fêtes : grands poteaux sculptés, côtés ouverts, toit immense aux ligatures noires et rouges
  for (const [a, b] of stadium(0.9, 0.22, 2)) carvedPost(G, a, b, 0.26, 0.016, false);
  for (let k = 0; k < 4; k++) carvedPost(G, -0.45 + k * 0.3, 0.22, 0.26, 0.016, false);
  G.box(1.3, 0.006, 0.4, 0, 0, 0, P1.mat);
  fareRoof(G, 0, 0.26, 0, 0.9, 0.36, 0.48, { lash: [P2.lashBlack, P2.lashRed], segs: 6 });
  for (let k = 0; k < 6; k++) G.add(new THREE.CircleGeometry(0.014, 4), -0.5 + k * 0.2, 0.245, 0.24, k % 2 ? P2.lashRed : P2.lashBlack);
  G.box(1.12, 0.03, 0.01, 0, 0.23, 0.235, P1.carved);
  for (let i = 0; i < 5; i++) G.fig(-0.4 + i * 0.2, -0.05 + (i % 2) * 0.08, cloth(2, i), 0, true);
  // le festin posé sur les feuilles, les porteurs de paniers
  F.box(0.9, 0.006, 0.18, 0, 0.15, -0.5, 0x5f8a3e);
  for (let k = 0; k < 8; k++) F.sphere(0.022, -0.38 + k * 0.11, 0.16, -0.5, [0x8ab04a, COCO, 0xd8b040, 0xc8784a][k % 4]);
  // les danseurs, les tambours, les bannières de tapa aux couleurs du chef qui ondulent
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; F.fig(Math.cos(a) * 0.4, 0.6 + Math.sin(a) * 0.28, cloth(2, i + 1), -a, false, 'cheer', 0.016); }
  for (let i = 0; i < 3; i++) { drum(F, -1.0 + i * 0.14, 0.95, 0.14); F.fig(-1.0 + i * 0.14, 1.05, cloth(2, i + 3), Math.PI, true); }
  for (const [x, z] of [[-1.1, 0.15], [1.1, 0.15], [-1.1, 1.1], [1.1, 1.1]]) {
    F.cyl(0.01, 0.012, 0.6, 4, x, 0, z, P1.carved);
    const [wx, wz] = F.at(x, z), sw = K.sway([wx, F.y + 0.58, wz], [0, 1, 0], 0.35, 0.7);
    sw.box(0.02, 0.24, 0.08, 0.012, -0.25, 0.04, TEAM_BANNER); sw.box(0.022, 0.012, 0.08, 0.012, -0.03, 0.04, TEAM_B);
  }
  for (const [x, z] of [[-0.5, 1.15], [0.5, 1.15]]) torch(F, x, z, 0.34);
  // le public, les palmiers, les pirogues doubles qui ont amené les invités
  for (let i = 0; i < 6; i++) F.fig(1.1, 0.4 + i * 0.12, cloth(2, i + 2), -Math.PI / 2, true);
  for (const [x, z, h] of [[-1.35, -1.3, 0.85], [1.35, -1.3, 0.85], [-1.35, 0.5, 0.75], [1.35, 1.3, 0.7]]) F.palm(x, z, h);
  vaa(F, 0.7, 1.35, 0, 0.4); vaa(F, 0.7, 1.22, 0, 0.4, P0.postD);
  umu(F, -1.15, 0.55);
}

function gather3(F: Fr, o: ModelOpts) {
  const seed = 1160 + o.v;
  // le parvis de corail, le marché couvert : piliers de chaux, toit de tôle peinte arrondi aux deux bouts
  F.box(2.6, 0.016, 2.0, 0, 0, 0.1, P1.coral);
  for (let i = 0; i < 12; i++) F.box(0.2, 0.003, 0.2, -1.1 + i * 0.2, 0.016, 1.0, dark(P1.coral, 0.9));
  F.box(2.0, 0.04, 0.9, 0, 0, -0.35, P3.limeD);
  const G = F.sub(0, 0.04, -0.35);
  for (const [a, b] of stadium(1.4, 0.4, 2)) { G.box(0.05, 0.36, 0.05, a, 0, b, P3.lime); G.box(0.07, 0.03, 0.07, a, 0.33, b, P3.limeD); }
  for (let k = -2; k <= 2; k++) for (const b of [-0.4, 0.4]) { G.box(0.05, 0.36, 0.05, k * 0.28, 0, b, P3.lime); }
  tapa(G, 0, 0.32, 0.43, 1.4, 0.03);
  const R = G.sub(0, 0.36, 0);
  ironRoof(R, 1.4, 0.5, 0.42, [P3.paintRust, P3.paintGreen][o.v % 2]);
  // les étals : régimes de bananes, poissons, cocos, taros ; les marchandes assises, les lampes
  for (let k = 0; k < 5; k++) {
    const x = -0.6 + k * 0.3, goods = [0xe0c040, 0x9ab0c0, COCO, TARO, 0xc8784a][k];
    G.box(0.22, 0.08, 0.14, x, 0, 0.05, P0.post);
    for (let j = 0; j < 4; j++) G.sphere(0.02, x - 0.07 + j * 0.045, 0.09, 0.05, goods);
    G.fig(x, -0.08, cloth(3, k), 0, true);
    G.box(0.02, 0.03, 0.02, x, 0.3, 0.05, LAMP, 0, true);
  }
  // la foule, la charrette de coprah et ses sacs, le mât aux couleurs de l'île, palmiers, bancs
  for (let i = 0; i < 8; i++) F.fig(-0.9 + i * 0.26, 0.45 + (i % 3) * 0.18, cloth(3, i + 1), (i % 2 ? 1 : -1) * 2.6);
  F.box(0.24, 0.06, 0.14, 0.9, 0.06, 0.75, P0.post);
  for (const s of [-1, 1]) F.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 8).rotateX(Math.PI / 2), 0.9, 0.06, 0.75 + s * 0.08, P0.postD);
  for (let k = 0; k < 3; k++) F.sphere(0.04, 0.84 + k * 0.06, 0.13, 0.75, P3.copra, 0.7);
  F.cyl(0.008, 0.01, 0.7, 4, -1.1, 0, 0.9, P3.lime);
  { const [x, z] = F.at(-1.1, 0.9), sw = K.sway([x, F.y + 0.68, z], [0, 1, 0], 0.5, 0.7); sw.box(0.16, 0.1, 0.004, 0.08, -0.1, 0, TEAM_FLAG); }
  for (const [x, z, h] of [[-1.35, -1.2, 0.85], [1.35, -1.2, 0.85], [-1.35, 1.25, 0.75], [1.35, 0.3, 0.8]]) F.palm(x, z, h);
  for (const x of [-0.5, 0.5]) { F.box(0.24, 0.03, 0.06, x, 0.04, 1.15, P0.post); F.box(0.24, 0.05, 0.01, x, 0.07, 1.18, P0.post); }
  bush(F, -1.2, 0.4, 1.2); bush(F, 1.2, 0.95, 1.2, 0xf4f0e8);
  sand(F, seed, 3, 1.3);
}

function gather4(F: Fr, o: ModelOpts) {
  // le parc : pelouse, allées, le pavillon aux côtes de bois lamellé dressées en demi-cercle (comme les cases du Centre
  // Tjibaou), sa scène, le grand motif de tapa incrusté dans le dallage
  F.box(2.8, 0.012, 2.8, 0, 0, 0, 0x8ab86a);
  F.box(0.4, 0.004, 2.8, 0, 0.012, 0, P4.concreteD); F.box(2.8, 0.004, 0.4, 0, 0.012, 0.3, P4.concreteD);
  F.add(new THREE.CircleGeometry(0.75, 16).rotateX(-Math.PI / 2), 0, 0.017, 0.3, P4.concrete);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; F.add(new THREE.CircleGeometry(0.07, 3).rotateX(-Math.PI / 2), Math.cos(a) * 0.6, 0.019, 0.3 + Math.sin(a) * 0.6, i % 2 ? P0.tapaBrown : P0.tapaBlack, -a); }
  F.box(1.2, 0.05, 0.5, 0, 0, -0.75, P4.concreteD);
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (0.05 + (i / 10) * 0.9), x = Math.cos(a) * 0.62, z = -0.75 - Math.sin(a) * 0.36, h = 0.5 + Math.sin(a) * 0.45;
    F.box(0.04, h, 0.03, x, 0.05, z, P4.glulam, -a + Math.PI / 2);
    F.box(0.05, 0.02, 0.04, x, 0.05 + h, z, P4.glulamD, -a + Math.PI / 2);
  }
  shell(F, 0, 0.5, -0.8, 0.5, [[0.4, 0], [0.34, 0.08], [0, 0.14]], P4.glulam, { segs: 6 });
  F.fig(0, -0.6, cloth(4, 1), 0, false, 'cheer', 0.05);
  F.fig(0.2, -0.65, cloth(4, 3), 0, false, 'idle', 0.05);
  // le public, les promeneurs, bancs, palmiers en jardinières, lampadaires, massifs
  for (let i = 0; i < 7; i++) F.fig(-0.45 + i * 0.15, 0.05 + (i % 2) * 0.1, cloth(4, i), Math.PI, true);
  for (let i = 0; i < 5; i++) F.fig(-1.0 + i * 0.5, 1.05 - (i % 2) * 0.15, cloth(4, i + 2), i % 2 ? 0.8 : -2.2);
  for (const [x, z, r] of [[-0.9, 0.3, 0], [0.9, 0.3, Math.PI], [-0.4, 1.0, Math.PI / 2], [0.4, 1.0, Math.PI / 2]]) { F.box(0.22, 0.025, 0.06, x, 0.03, z, P4.glulam, r); F.box(0.22, 0.05, 0.01, x, 0.055, z, P4.glulamD, r); }
  for (const [x, z, h] of [[-1.25, -1.2, 0.85], [1.25, -1.2, 0.85], [-1.2, 1.2, 0.8], [1.2, 1.2, 0.8], [-1.25, 0, 0.7], [1.25, 0, 0.7]]) { F.cyl(0.08, 0.07, 0.06, 8, x, 0, z, P4.concreteD); F.palm(x, z, h); }
  for (const [x, z] of [[-0.75, -0.2], [0.75, -0.2], [-0.75, 0.8], [0.75, 0.8]]) { F.cyl(0.006, 0.008, 0.36, 4, x, 0, z, P4.steel); F.box(0.05, 0.015, 0.05, x, 0.36, z, LAMP, 0, true); }
  for (const [x, z] of [[-0.9, -0.6], [0.9, -0.6], [-0.95, 0.75], [0.95, 0.75]]) bush(F, x, z, 1.4, x < 0 ? 0xd8484a : 0xf4f0e8);
}

function gather5(F: Fr, o: ModelOpts) {
  // l'agora des cités-récifs : gradins arrondis plantés de taros et d'algues, la coque nacrée sur ses piliers, les voiles
  // solaires, et le compas d'étoiles en néon violet incrusté dans le sol
  F.box(2.8, 0.02, 2.8, 0, 0, 0, P5.shellD);
  for (let k = 0; k < 3; k++) {
    shell(F, 0, 0.02, 0, 0, [[1.3 - k * 0.15, 0], [1.3 - k * 0.15, 0.04 + k * 0.04]], k % 2 ? P5.weave : P5.shell, { segs: 10, cap: 'top' });
    shell(F, 0, 0.06 + k * 0.04, 0, 0, [[1.25 - k * 0.15, 0], [1.25 - k * 0.15, 0.012]], P5.algae, { segs: 10 });
  }
  F.add(new THREE.CircleGeometry(0.82, 16).rotateX(-Math.PI / 2), 0, 0.145, 0, P5.pearlGlass);
  F.add(new THREE.TorusGeometry(0.7, 0.012, 3, 24).rotateX(Math.PI / 2), 0, 0.15, 0, P5.neon, 0, 'neon');
  F.add(new THREE.TorusGeometry(0.4, 0.008, 3, 20).rotateX(Math.PI / 2), 0, 0.15, 0, P5.neon2, 0, 'neon');
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, l = i % 4 ? 0.12 : 0.28; F.box(0.012, 0.006, l, Math.cos(a) * (0.7 - l / 2), 0.145, Math.sin(a) * (0.7 - l / 2), i % 4 ? P5.neon : P5.neon2, Math.PI / 2 - a, 'neon'); }
  // la coque nacrée posée sur quatre piliers, et ses deux voiles solaires
  for (const [a, b] of stadium(0.5, 0.35, 1)) F.cyl(0.02, 0.025, 0.62, 5, a, 0.145, b - 0.75, P5.shellD);
  shell(F, 0, 0.75, -0.75, 0.5, [[0.36, 0], [0.42, 0.06], [0.3, 0.14], [0, 0.18]], P5.shell, { segs: 6, cap: 'both' });
  shell(F, 0, 0.72, -0.75, 0.5, [[0.37, 0], [0.37, 0.03]], P5.neon, { segs: 6, glow: 'neon' });
  for (const s of [-1, 1]) {
    F.cyl(0.01, 0.014, 1.2, 4, s * 1.05, 0.02, -0.95, P5.shellD);
    const sail = new THREE.BufferGeometry();
    sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, s * -0.4, 0.75, 0, s * 0.05, 1.0, 0, 0, 0, 0, s * 0.05, 1.0, 0, s * -0.4, 0.75, 0], 3));
    F.add(sail, s * 1.05, 0.2, -0.95, P4.solar, s * 0.4);
  }
  // les habitants, les palmiers, les bassins
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.3; F.fig(Math.cos(a) * 0.55, Math.sin(a) * 0.55 + 0.1, cloth(5, i), -a, false, i % 3 ? 'idle' : 'cheer', 0.145); }
  for (let i = 0; i < 5; i++) F.fig(-0.4 + i * 0.2, -0.75, cloth(5, i + 1), 0, true, 'idle', 0.145);
  for (const [x, z, h] of [[-1.3, 1.3, 0.85], [1.3, 1.3, 0.85], [-1.3, -1.3, 0.85], [1.3, -1.3, 0.85]]) F.palm(x, z, h);
  for (const s of [-1, 1]) { F.box(0.3, 0.03, 0.3, s * 1.1, 0.02, 0.9, P5.shell); F.box(0.26, 0.004, 0.26, s * 1.1, 0.05, 0.9, WATER); }
  void o;
}

// ---------- Le bûcheron et la carrière ----------

function lumber0(F: Fr) {
  K.workGround(F.p, 1200, [[-0.15, -0.2, 0.25], [0.25, 0.2, 0.12]], { patches: 6, ferns: 3, chips: 10, pebbles: 3 });
  // l'abri de palmes en appentis, sur ses perches
  for (const x of [-0.32, 0.02]) { F.cyl(0.01, 0.012, 0.3, 4, x, 0, -0.08, P0.postD); F.cyl(0.01, 0.012, 0.12, 4, x, 0, -0.34, P0.postD); }
  F.add(new THREE.BoxGeometry(0.44, 0.02, 0.34).translate(0, 0, 0), -0.15, 0.22, -0.21, P0.thatch, 0, false, 0);
  shell(F, -0.15, 0.2, -0.21, 0.3, [[0.12, 0], [0, 0.06]], P0.thatchD, { segs: 2 });
  // troncs de cocotiers couchés, souches, palmes coupées en tas, l'herminette de pierre
  for (let k = 0; k < 4; k++) F.rod(0.026, 0.5, -0.1, 0.026 + (k > 2 ? 0.045 : 0), -0.24 + (k % 3) * 0.055, k % 2 ? 0x9a7452 : 0x8a6a48);
  for (const [x, z] of [[0.3, -0.3], [0.36, 0.06]]) { F.cyl(0.03, 0.04, 0.05, 6, x, 0, z, 0x9a7452); F.cyl(0.028, 0.028, 0.004, 6, x, 0.05, z, 0xd8b88a); }
  for (let k = 0; k < 4; k++) F.add(new THREE.BoxGeometry(0.3, 0.01, 0.06), -0.25, 0.01 + k * 0.012, 0.28, LEAF, 0.3 + k * 0.4);
  F.palm(0.36, -0.36, 0.6);
  F.palm(-0.4, 0.08, 0.55);
  // le bûcheron à l'herminette sur un tronc, un autre qui porte des palmes
  F.rod(0.03, 0.4, 0.15, 0.03, 0.18, 0x9a7452, 0.4);
  F.fig(0.18, 0.28, cloth(0, 1), Math.PI, false, 'cheer');
  F.fig(-0.05, 0.34, cloth(0, 3), 2.4);
  cocos(F, 0.36, 0.34, 5);
}

function lumber1(F: Fr) {
  K.workGround(F.p, 1210, [[0, -0.18, 0.28]], { patches: 5, ferns: 2, chips: 12, pebbles: 2 });
  paepae(F, -0.05, -0.2, 0.6, 0.34, 0.04, 1211, P0.basaltL, false);
  const G = F.sub(-0.05, 0.05, -0.2);
  for (const [a, b] of stadium(0.3, 0.12, 1)) G.cyl(0.011, 0.012, 0.2, 5, a, 0, b, P0.post);
  fareRoof(G, 0, 0.2, 0, 0.3, 0.19, 0.22);
  // sous l'abri : les troncs sur leur chevalet, les tresses de fibre de coco qu'on roule en cordes
  for (const s of [-1, 1]) G.box(0.02, 0.06, 0.18, s * 0.18, 0, 0, P0.postD);
  for (let k = 0; k < 3; k++) G.rod(0.024, 0.48, 0, 0.08, -0.05 + k * 0.05, 0x9a7452);
  for (let k = 0; k < 3; k++) G.add(new THREE.TorusGeometry(0.025, 0.008, 3, 8).rotateX(Math.PI / 2), 0.2 - k * 0.06, 0.008, 0.12, P0.sennit);
  G.fig(0.12, 0.16, cloth(1, 2), Math.PI, true);
  // le grimpeur dans le cocotier, son compagnon qui ramasse les noix, le tas de cocos, les paniers
  F.palm(0.34, 0.24, 0.66);
  F.fig(0.35, 0.28, cloth(1, 1), Math.PI, false, 'idle', 0.3);
  F.fig(0.18, 0.36, cloth(1, 4), -0.6);
  cocos(F, 0.08, 0.36, 8);
  K.wickerBasket(F.p, ...F.at(-0.2, 0.32), COCO, 0.9);
  F.palm(-0.38, 0.3, 0.55);
  for (const [x, z] of [[-0.36, -0.42], [0.4, -0.36]]) { F.cyl(0.026, 0.034, 0.05, 6, x, 0, z, 0x9a7452); F.cyl(0.024, 0.024, 0.004, 6, x, 0.05, z, 0xd8b88a); }
  for (let k = 0; k < 3; k++) F.add(new THREE.BoxGeometry(0.26, 0.01, 0.05), -0.3, 0.008 + k * 0.01, 0.05, LEAF, 1.2 + k * 0.5);
}

function lumber2(F: Fr) {
  K.workGround(F.p, 1220, [[0, -0.15, 0.32]], { patches: 5, chips: 16, pebbles: 2 });
  // la grande scierie ouverte, ses poteaux sculptés, son faîtage aux ligatures noires et rouges
  paepae(F, 0, -0.2, 0.84, 0.44, 0.04, 1221, P0.basaltL, false);
  const G = F.sub(0, 0.05, -0.2);
  for (const [a, b] of stadium(0.44, 0.16, 1)) carvedPost(G, a, b, 0.24, 0.012, false);
  fareRoof(G, 0, 0.24, 0, 0.44, 0.24, 0.26, { lash: [P2.lashBlack, P2.lashRed] });
  // la fosse de sciage : le tronc sur ses tréteaux, le scieur en haut et celui d'en bas, la longue scie
  for (const s of [-1, 1]) { G.box(0.02, 0.12, 0.16, s * 0.16, 0, 0, P0.postD); }
  G.rod(0.03, 0.52, 0, 0.14, 0, 0x9a7452);
  G.box(0.006, 0.2, 0.03, 0.05, 0.02, 0.0, 0x8a8f94);
  G.fig(0.05, -0.06, cloth(2, 1), Math.PI / 2, false, 'idle', 0.17);
  G.fig(0.05, 0.08, cloth(2, 3), Math.PI / 2, false, 'idle', 0);
  // les planches empilées, les troncs qui attendent, un porteur de planche, les palmiers
  for (let k = 0; k < 4; k++) F.box(0.4, 0.012, 0.08, -0.12, k * 0.013, 0.3, k % 2 ? 0xc8a070 : 0xb89060, 0.05);
  for (let k = 0; k < 3; k++) F.rod(0.026, 0.42, 0.26, 0.026 + (k > 1 ? 0.045 : 0), 0.24 + (k % 2) * 0.055, 0x9a7452, 1.4);
  F.fig(0.2, 0.42, cloth(2, 2), 1.2);
  F.box(0.3, 0.01, 0.05, 0.2, 0.2, 0.42, 0xc8a070, 1.2);
  F.palm(-0.42, 0.2, 0.6);
  F.palm(0.42, -0.42, 0.55);
}

/** Bloc de basalte en prismes (les colonnes à six pans) */
function basaltColumns(F: Fr, u: number, w: number, seed: number, n = 7) {
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash2(i, k, seed), a = h(1) * 6.28, r = h(2) * 0.1;
    F.cyl(0.04, 0.042, 0.1 + h(3) * 0.2, 6, u + Math.cos(a) * r, 0, w + Math.sin(a) * r * 0.6, i % 2 ? P0.basalt : dark(P0.basalt, 0.85));
  }
}

function quarry0(F: Fr) {
  K.workGround(F.p, 1300, [[0, -0.28, 0.22]], { patches: 7, tint: 0x6a6660, pebbles: 8, ferns: 3, flints: 6 });
  // l'affleurement de basalte noir, les éclats au pied
  for (let i = 0; i < 6; i++) { const h = (k: number) => hash2(i, k, 1301); F.add(new THREE.DodecahedronGeometry(0.1 + h(1) * 0.05, 0).scale(1, 0.8 + h(2) * 0.4, 0.8), -0.32 + i * 0.13, 0.06 + h(3) * 0.04, -0.3 + h(4) * 0.06, i % 2 ? P0.basalt : dark(P0.basalt, 0.8), h(5) * 3); }
  basaltColumns(F, 0.32, -0.25, 1302, 4);
  for (let i = 0; i < 12; i++) { const h = (k: number) => hash2(i, k, 1303); F.add(new THREE.TetrahedronGeometry(0.012 + h(1) * 0.01), -0.3 + h(2) * 0.6, 0.008, -0.1 + h(3) * 0.2, P0.basaltL, h(4) * 3); }
  // le tailleur d'herminettes assis à son enclume de pierre, les lames finies sur la natte, l'herminette emmanchée
  F.box(0.1, 0.05, 0.08, 0.05, 0, 0.12, P0.basaltL);
  F.fig(0.05, 0.22, cloth(0, 2), Math.PI, true);
  F.box(0.2, 0.004, 0.12, -0.22, 0, 0.2, P1.mat);
  for (let k = 0; k < 4; k++) F.box(0.025, 0.008, 0.06, -0.29 + k * 0.045, 0.004, 0.2, P0.basalt, 0.2);
  F.add(new THREE.BoxGeometry(0.012, 0.012, 0.16).translate(0, 0, 0), 0.24, 0.012, 0.22, P0.post, 0.6);
  F.fig(0.3, 0.32, cloth(0, 4), -2.6);
  K.wickerBasket(F.p, ...F.at(-0.36, 0.34), P0.basalt, 0.9);
  F.palm(0.42, 0.38, 0.5);
}

function quarry1(F: Fr) {
  K.workGround(F.p, 1310, [[0, -0.25, 0.26]], { patches: 6, tint: 0x6a6660, pebbles: 6, ferns: 2, flints: 4 });
  // le front de taille : orgues de basalte, gradins entaillés
  basaltColumns(F, -0.2, -0.3, 1311, 8);
  basaltColumns(F, 0.15, -0.34, 1312, 7);
  F.box(0.8, 0.05, 0.14, 0, 0, -0.2, dark(P0.basalt, 0.9));
  // les blocs équarris, le traîneau sur ses rouleaux et les deux tireurs à la corde
  for (let k = 0; k < 3; k++) F.box(0.1, 0.06, 0.08, -0.32 + k * 0.12, 0, 0.0 + (k % 2) * 0.03, P0.basaltL, 0.1 * k);
  F.box(0.16, 0.012, 0.1, 0.12, 0.024, 0.15, P0.post);
  F.box(0.11, 0.07, 0.08, 0.12, 0.036, 0.15, P0.basalt);
  for (const z of [0.1, 0.2]) F.rod(0.012, 0.14, 0.12, 0.012, z, P0.post, Math.PI / 2);
  F.box(0.004, 0.004, 0.2, 0.12, 0.05, 0.3, P0.sennit);
  F.fig(0.08, 0.38, cloth(1, 1), 0, false, 'run');
  F.fig(0.16, 0.44, cloth(1, 3), 0, false, 'run');
  // le tailleur qui équarrit, l'abri de palmes, les herminettes
  F.fig(-0.2, 0.12, cloth(1, 2), Math.PI * 0.9, false, 'cheer');
  for (const [a, b] of [[0.28, 0.3], [0.44, 0.3], [0.28, 0.44], [0.44, 0.44]]) F.cyl(0.008, 0.01, 0.18, 4, a, 0, b, P0.postD);
  fareRoof(F, 0.36, 0.18, 0.37, 0.08, 0.11, 0.12, { ridge: false, segs: 3 });
  K.wickerBasket(F.p, ...F.at(0.36, 0.37), P0.basaltL, 0.8);
  F.palm(-0.42, 0.34, 0.55);
}

function quarry2(F: Fr) {
  K.workGround(F.p, 1320, [[0, -0.25, 0.28]], { patches: 7, tint: 0xd8d0bc, pebbles: 5, ferns: 2 });
  // la terrasse de corail entaillée en gradins de blocs blancs
  for (let k = 0; k < 3; k++) for (let i = 0; i < 6 - k; i++) F.box(0.13, 0.07, 0.12, -0.33 + i * 0.13 + k * 0.065, k * 0.07, -0.36 + k * 0.02, (i + k) % 2 ? P1.coral : P1.coralD);
  // la chèvre : trois perches liées, la corde, le bloc qui pend et se balance
  const top: [number, number, number] = [0.0, 0.4, -0.05];
  for (const [a, b] of [[-0.14, -0.15], [0.14, -0.15], [0, 0.12]]) {
    const dx = top[0] - a, dz = top[2] - b, L = Math.hypot(dx, top[1], dz);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, top[1], dz).normalize());
    F.add(new THREE.CylinderGeometry(0.008, 0.011, L, 4).translate(0, L / 2, 0).applyQuaternion(q), a, 0, b, P0.postD);
  }
  F.cyl(0.016, 0.016, 0.02, 6, 0, 0.39, -0.05, P2.lashBlack);
  { const [x, z] = F.at(0, -0.05), sw = K.sway([x, F.y + 0.39, z], [1, 0, 0], 0.08, 0.6); sw.box(0.004, 0.2, 0.004, 0, -0.2, 0, P0.sennit); sw.box(0.1, 0.06, 0.08, 0, -0.26, 0, P1.coral); }
  // les blocs taillés empilés, le four à chaux qui fume, les ouvriers
  for (let k = 0; k < 5; k++) F.box(0.1, 0.06, 0.08, 0.22 + (k % 3) * 0.1, Math.floor(k / 3) * 0.06, 0.12, k % 2 ? P1.coral : P1.coralD);
  F.cyl(0.1, 0.12, 0.16, 8, -0.3, 0, 0.22, P0.basaltL);
  F.cyl(0.07, 0.07, 0.004, 8, -0.3, 0.16, 0.22, 0x5a3a2a);
  F.cyl(0.03, 0.03, 0.006, 6, -0.3, 0.162, 0.22, 0xff8a2a, true);
  F.smoke(-0.3, 0.2, 0.22, 1);
  F.fig(-0.1, 0.18, cloth(2, 1), -0.4, false, 'cheer');
  F.fig(0.3, 0.3, cloth(2, 2), Math.PI, false);
  F.fig(-0.32, 0.38, cloth(2, 4), 0.3, false);
  for (let k = 0; k < 3; k++) F.sphere(0.03, -0.12 + k * 0.05, 0, 0.4, P3.lime, 0.6);
  F.palm(0.42, 0.4, 0.55);
}

// ---------- L'aiguillage des modèles propres ----------

/**
 * Dessine le modèle propre des Mahina pour cette sorte et cet âge ; faux s'il n'existe pas (le modèle européen recoloré le
 * remplace, une place restée en 2 × 2 par exemple). Chaque vague ajoute ici ses modèles et leurs paires dans `CIV_DONE`
 * (`src/civ.ts`)
 */
export function mahinaModel(p: Parts, kind: KindId, age: number, o: ModelOpts, size: number, kit: MahinaKit): boolean {
  K = kit;
  const F = new Fr(p);
  switch (kind) {
    case 'house': houseM(F, age, o); return true;
    case 'gather':
      if (size < 3) return false;
      [gather0, gather1, gather2, gather3, gather4, gather5][age](F, o);
      return true;
    case 'lumber': if (age > 2) return false; [lumber0, lumber1, lumber2][age](F); return true;
    case 'quarry': if (age > 2) return false; [quarry0, quarry1, quarry2][age](F); return true;
  }
  return false;
}
