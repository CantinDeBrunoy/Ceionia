import * as THREE from 'three';
import { type Glow } from './parts';
import { type V3, PI } from './frame';
import { Lean, C, IRON, H, dk } from './maquette';
import { facet } from './garrison';

/**
 * Les pièces communes des maisons façon maquette (kind `house`, lot 11) : le toit à deux pans, qui se raccorde d'une maison à
 * l'autre, et les petites choses posées devant ou derrière. La maison est le bâtiment le plus nombreux du jeu : rien n'y bouge,
 * et chaque pièce est comptée au triangle près
 */
export interface HouseO { v: number; L: boolean; R: boolean; F: boolean; row?: number; tier?: number; scene?: boolean }

/** Bande plate plaquée sur une façade, d'un point à l'autre, large de `t` */
export function bar(g: Lean, x0: number, y0: number, x1: number, y1: number, t: number, z: number, c: number) {
  const L = Math.hypot(x1 - x0, y1 - y0), a = (-(y1 - y0) / L) * t / 2, b = ((x1 - x0) / L) * t / 2;
  facet(g, [[x0 - a, y0 - b, z], [x1 - a, y1 - b, z], [x1 + a, y1 + b, z], [x0 + a, y0 + b, z]], c);
}
/** Facette vue des deux côtés (toile, drap) */
export function cloth(g: Lean, q: V3[], c: number, back = 0.7) { facet(g, q, c); facet(g, [...q].reverse(), dk(c, back)); }

/**
 * Toit à deux pans, faîte le long de x : murs hauts de `y`, faîte `rh` plus haut, demi-profondeur `hd` autour de `zc`, débord
 * `ov` à l'égout, de `r0` à `r1`. `free(s)` : ce bout-là est libre (rive et pignon), sinon une voisine s'y accole
 */
export class Pitch {
  readonly ang: number; readonly sa: number; readonly ca: number; readonly sl: number;
  constructor(readonly f: Lean, readonly y: number, readonly rh: number, readonly hd: number, readonly zc: number, readonly ov: number,
    readonly r0: number, readonly r1: number, readonly free: (s: number) => boolean, readonly t = 0.035) {
    this.ang = Math.atan2(rh, hd); this.sa = Math.sin(this.ang); this.ca = Math.cos(this.ang); this.sl = Math.hypot(rh, hd) + ov;
  }
  /** Les pans dessinés : les deux, ou celui de la rue seul (un appentis, dont `zc` est le mur du fond) */
  sides = [1, -1];
  /** Vrai si la voisine accolée peut être plus basse : la tranche mitoyenne est alors fermée elle aussi, un peu sous les tuiles */
  step = false;
  /** Le même toit dessiné ailleurs (la version de loin), ramené dans la case */
  to(f: Lean) { const q = new Pitch(f, this.y, this.rh, this.hd, this.zc, this.ov, Math.max(this.r0, -0.5), Math.min(this.r1, 0.5), this.free, this.t); q.sides = this.sides; q.step = this.step; return q; }
  /** Point du toit : pan `s` (1 sur la rue), à `u` le long du faîte, `t` en descendant depuis lui, `n` au-dessus du pan */
  on(s: number, u: number, t: number, n: number): V3 { return [u, this.y + this.rh - t * this.sa + n * this.ca, this.zc + s * (t * this.ca + n * this.sa)]; }
  /** Pièce plate posée sur un pan, de t0 (en haut) à t1 */
  flat(s: number, u0: number, u1: number, t0: number, t1: number, n0: number, n1: number, c: number, glow: Glow = false) {
    const q = [this.on(s, u0, t1, n1), this.on(s, u1, t1, n1), this.on(s, u1, t0, n0), this.on(s, u0, t0, n0)];
    facet(this.f, s > 0 ? q : q.reverse(), c, glow);
  }
  /**
   * Des rangs qui se recouvrent, chaque pièce (large de `pw`) d'un ton à elle ; `patch` : la couleur d'une pièce d'ailleurs.
   * L'appareil suit la case, pas la maison : il tombe pareil d'une maison accolée à l'autre
   */
  shingles(rows: number, pw: number, c: number, patch: (s: number, j: number, i: number) => number | undefined = () => undefined) {
    const { f, r0, r1, sl, t } = this, rl = sl / rows, n = Math.ceil(1 / pw) + 1;
    for (const s of this.sides) for (let j = 0; j < rows; j++) {
      for (let i = 0, u = -0.5 + (j % 2 ? pw * 0.52 : 0); i < n; i++, u += pw) {
        const a = i ? Math.max(u, r0) : r0, b = Math.min(i === n - 1 || u + pw > r1 - 0.03 ? r1 : u + pw, r1);
        if (b - a < 0.005) continue;
        this.flat(s, a, b, (j ? j - 0.5 : 0) * rl, (j + 1) * rl, t - (j ? 0.007 : 0.001), t + 0.011, patch(s, j, i) ?? dk(c, 0.84 + H(i + j * 11, 31 + s) * 0.26));
        if (b >= r1) break;
      }
      // (l'ombre du rang : une bande sombre couchée au pied de son bord. Une tranche debout, vue par la tranche, semait des points
      // noirs sur tout le toit. Chaque rang passe loin sous le précédent : pas de jour entre eux)
      if (j < rows - 1) this.flat(s, r0, r1, (j + 1) * rl - 0.004, (j + 1) * rl + 0.006, t + 0.0003, t + 0.0023, dk(c, 0.66));
      else { const q = [this.on(s, r0, sl - 0.004, 0), this.on(s, r1, sl - 0.004, 0), this.on(s, r1, sl - 0.004, t + 0.0095), this.on(s, r0, sl - 0.004, t + 0.0095)]; facet(f, s > 0 ? q : q.reverse(), dk(c, 0.7)); }
    }
  }
  /** Tuiles romaines : des rangs plats, et les files de tuiles rondes qui descendent le pan ; `ante` : les antéfixes, palmettes dressées au bout des files sur la rue */
  tiles(rows: number, c: number, ante?: number, files = 18) {
    this.shingles(rows, 2 / files, c); const { f, r0, r1, sl, t } = this, n0 = t + 0.006, n1 = t + 0.026, h = 0.012;
    for (const s of this.sides) for (let i = 0; i < files + 2; i++) {
      const u = -0.5 + (i - 0.5) / files, k = dk(c, 0.86 + H(i, 41 + s) * 0.26); if (u < r0 + h || u > r1 - h) continue;
      for (const e of [-1, 1]) { const q = [this.on(s, u + e * h, sl, n0), this.on(s, u, sl, n1), this.on(s, u, 0.04, n1), this.on(s, u + e * h, 0.04, n0)]; facet(f, s * e < 0 ? q : q.reverse(), e * s > 0 ? k : dk(k, 0.9)); }
      if (ante !== undefined && s > 0) facet(f, [this.on(s, u - 0.014, sl + 0.003, t - 0.012), this.on(s, u + 0.014, sl + 0.003, t - 0.012), this.on(s, u + 0.014, sl + 0.003, n1 - 0.006), this.on(s, u, sl + 0.003, n1 + 0.014), this.on(s, u - 0.014, sl + 0.003, n1 - 0.006)], ante);
    }
  }
  /** Le dessous des pans, et la planche de rive aux bouts libres */
  edges(c: number, under = dk(c, 0.72)) {
    const { f, r0, r1, sl, t } = this;
    for (const s of this.sides) {
      const un = [this.on(s, r0, 0, 0), this.on(s, r1, 0, 0), this.on(s, r1, sl, 0), this.on(s, r0, sl, 0)]; facet(f, s > 0 ? un : un.reverse(), under);
      for (const e of [-1, 1]) if (this.free(e) || this.step) {
        const o = this.free(e), k = (e < 0 ? r0 : r1) + (o ? e * 0.0008 : 0), a = o ? sl + 0.006 : sl - 0.004, b = o ? t + 0.014 : t - 0.002, l = o ? -0.006 : 0, q = [this.on(s, k, a, l), this.on(s, k, 0, l), this.on(s, k, 0, b), this.on(s, k, a, b)];
        facet(f, s * e > 0 ? q : q.reverse(), c);
      }
    }
  }
  /** Le faîtage en tuiles rondes ; `end` : la pièce qui ferme les bouts libres */
  ridge(c: number, end: number, r = 0.03) {
    const { f, r0, r1, zc } = this, y = this.y + this.rh;
    for (let k = 0; k < 4; k++) f.add(new THREE.CylinderGeometry(r, r, (r1 - r0) / 4, 5, 1, true, -PI / 2, PI).rotateX(-PI / 2).rotateY(PI / 2), r0 + ((k + 0.5) * (r1 - r0)) / 4, y + 0.01, zc, dk(c, k % 2 ? 0.7 : 0.8));
    for (const s of [-1, 1]) if (this.free(s) || this.step) { const e = (s < 0 ? r0 : r1) + (this.free(s) ? s * 0.0008 : 0), k = r * 1.4, q: V3[] = [[e, y - 0.006, zc], [e, y + r, zc - s * k], [e, y + r + 0.012, zc], [e, y + r, zc + s * k]]; facet(f, q, end); }
  }
  /** De loin : `n` bandes par pan, leur rive, et le faîte */
  plain(c: number, edge: number, n = 3) {
    const { f, r0, r1, sl, t } = this;
    for (const s of this.sides) {
      for (let k = 0; k < n; k++) this.flat(s, r0, r1, (k * sl) / n - (k ? 0.012 : 0), ((k + 1) * sl) / n - (k === n - 1 ? 0.012 : 0), t - 0.004, t + 0.012, dk(c, [0.9, 1.0, 0.94][k % 3]));
      for (const e of [-1, 1]) if (this.free(e) || this.step) { const u = e < 0 ? r0 : r1, q = [this.on(s, u, sl - 0.012, 0), this.on(s, u, 0, 0), this.on(s, u, 0, t), this.on(s, u, sl - 0.012, t)]; facet(f, s * e > 0 ? q : q.reverse(), edge); }
    }
    f.shell('bd', r1 - r0, 0.03, 0.055, (r0 + r1) / 2, this.y + this.rh + 0.008, this.zc, dk(c, 0.76));
  }
}

/** Couleurs des fleurs */
export const BLOOM = [0xd84a5a, 0xf2d24a, 0xf2a6c8, 0xf6f2e6, 0xb07ad8, 0xe88a3a];
/** Jardinière fleurie, posée à `y` contre le mur `z` ; `k` : ses couleurs */
export function flowerBox(f: Lean, x: number, y: number, z: number, w: number, k: number, wood: number = C.wood) {
  f.shell('bd', w, 0.026, 0.034, x, y, z + 0.018, wood);
  for (let j = 0, n = Math.round(w / 0.033); j < n; j++) f.add(new THREE.OctahedronGeometry(0.018, 0), x - w / 2 + ((j + 0.5) * w) / n, y + 0.036, z + 0.018, j % 3 === 2 ? 0x5f9a4a : BLOOM[(j + k) % 6]);
}
/** Pot et son arbuste, ou ses fleurs si `bloom` */
export function pot(f: Lean, x: number, z: number, k = 1, bloom?: number, clay: number = C.terracotta) {
  f.wall(0.024 * k, 0.017 * k, 0.034 * k, 6, x, 0, z, clay); f.ball(0.027 * k, x, 0.05 * k, z, 0x5f9a4a, false, 1, 0.95, 1);
  if (bloom !== undefined) for (let j = 0; j < 3; j++) f.add(new THREE.OctahedronGeometry(0.0095 * k, 0), x + (j - 1) * 0.017 * k, (0.062 + (j % 2) * 0.012) * k, z + 0.017 * k, BLOOM[(bloom + j) % 6]);
}
/** Plante grimpante sur un mur, de `y0` à `y1` : des touffes plates qui se recouvrent en montant vers `side`, et ses fleurs */
export function climber(f: Lean, x: number, y0: number, y1: number, z: number, side: number, flower?: number, seed = 1) {
  const n = 6, top = y1 - y0; f.shell('tbd', 0.01, top * 0.4, 0.008, x, y0, z + 0.004, 0x6a5038);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.7) / n, r = 0.034 + H(k, seed) * 0.014, u = x + side * t * t * 0.06 + (k % 2 ? 0.012 : -0.012), y = y0 + top * (0.12 + 0.86 * t), q: V3[] = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2 + k, e = r * (0.75 + H(i + k * 7, seed + 1) * 0.45); q.push([u + Math.cos(a) * e, Math.min(y + Math.sin(a) * e, y1), z + 0.006 + k * 0.0012]); }
    facet(f, q, [0x5f9a4a, 0x72a855, 0x558c44][k % 3]);
    if (flower !== undefined) for (let i = 0; i < 2; i++) f.add(new THREE.OctahedronGeometry(0.0105, 0), u + (H(k, seed + 3 + i) - 0.5) * 0.05, y + (H(k, seed + 5 + i) - 0.5) * 0.04, z + 0.016, BLOOM[flower % 6]);
  }
}
/** Banc de planches contre un mur */
export function bench(f: Lean, x: number, z: number, w: number, c: number = C.wood, leg = C.darkwood) { f.shell('d', w, 0.012, 0.045, x, 0.05, z, c); for (const s of [-1, 1]) f.shell('tb', 0.012, 0.05, 0.036, x + s * (w / 2 - 0.018), 0, z, leg); }
/** Seau plein d'eau */
export function bucket(f: Lean, x: number, z: number, r = 0.028, y = 0) { f.wall(r, r * 0.78, r * 1.7, 7, x, y, z, 0x9a7048); f.wall(r * 1.06, r * 1.02, 0.007, 7, x, y + r * 1.1, z, IRON); f.add(new THREE.CircleGeometry(r * 0.92, 7).rotateX(-PI / 2), x, y + r * 1.5, z, 0x7ac0e0); }
/** Pile de bûches contre le mur */
export function logs(g: Lean, x: number, z: number) { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { g.add(new THREE.CylinderGeometry(0.017, 0.017, 0.075, 6, 1, true).rotateX(PI / 2), x + (i - (3 - r) / 2) * 0.036, 0.017 + r * 0.03, z, dk(C.wood, 0.8 + ((r + i) % 3) * 0.1)); g.add(new THREE.CircleGeometry(0.017, 6), x + (i - (3 - r) / 2) * 0.036, 0.017 + r * 0.03, z + 0.038, 0xdcc09a); } }
/** Corde à linge entre deux perches, à `z` : draps et chemise, immobiles */
export function washing(f: Lean, x: number, z: number, w: number, k: number, post: number = C.wood) {
  for (const s of [-1, 1]) f.wall(0.006, 0.008, 0.24, 4, x + (s * w) / 2, 0, z, post);
  f.shell('bd', w, 0.003, 0.003, x, 0.232, z, 0xe8e2d4);
  [[-0.3, 0.26, 0.11, 0xf4f0e6], [0.02, 0.2, 0.085, [0x7a9ac8, 0xd8786c, 0xc8b878, 0x7fae8a][k % 4]], [0.3, 0.24, 0.12, 0xece6d8]].forEach(([u, cw, h, c], i) => { const a = x + (u - cw / 2) * w, b = x + (u + cw / 2) * w, d = (i % 2 ? -1 : 1) * 0.012; cloth(f, [[a, 0.234 - h, z + d], [b, 0.234 - h, z - d * 0.4], [b, 0.234, z], [a, 0.234, z]], c, 0.86); });
}
/** Carré de potager : la terre, deux rangs de choux, un tuteur fleuri */
export function patch(f: Lean, x: number, z: number, w: number, k: number) {
  f.shell('b', w, 0.012, 0.11, x, 0, z, 0x7a5a42);
  for (let r = 0; r < 2; r++) for (let i = 0, n = Math.round(w / 0.07); i < n; i++) f.add(new THREE.ConeGeometry(0.024, 0.034, 5, 1, true), x - w / 2 + ((i + 0.5) * w) / n, 0.028, z - 0.026 + r * 0.052, (r + k) % 2 ? 0x8ab85a : [0x5f9a4a, 0x8a5a8a][k % 2]);
}
/** Rosier ou buis posé au sol, sans pot */
export const bush = (f: Lean, x: number, z: number, r: number, c = 0x6aa04e) => f.ball(r, x, r * 0.7, z, c, false, 1, 0.85, 1);
/** Chat repu, affalé à plat ventre, pattes pendantes, tourné vers -x ; `sabre` : son ancêtre aux longues dents */
export function cat(c: Lean, [T1, T2]: [number, number], sabre = false) {
  c.ball(0.05, 0, 0.026, 0, T1, false, 1.5, 0.85, 1.05, 1); c.ball(0.04, 0.012, 0.008, 0, 0xf6dcb0, false, 1.35, 0.8, 1.42); c.ball(0.034, -0.092, 0.034, 0.008, T1, false, 1.05, 0.9, 1);
  for (const s of [-1, 1]) {
    c.add(new THREE.ConeGeometry(0.013, 0.026, 4, 1, true), -0.09, 0.068, 0.008 + s * 0.018, T2);
    for (const d of [-0.05, 0.042]) { c.tube([d, 0.016, s * 0.034], [d - 0.004, -0.022, s * 0.066], 0.014, T1, false, 5); c.add(new THREE.OctahedronGeometry(0.017, 0), d - 0.004, -0.026, s * 0.068, 0xf6f2e6); }
  }
  for (const d of [-0.032, 0, 0.032]) c.shell('b', 0.011, 0.009, 0.05, d, 0.0605 - (d ? 0.005 : 0), 0, T2); c.shell('b', 0.018, 0.013, 0.026, -0.121, 0.02, 0.01, 0xf6f2e6); c.box(0.008, 0.008, 0.01, -0.132, 0.032, 0.01, 0x5a2a22);
  c.tube([0.066, 0.02, 0], [0.1, 0.01, 0.04], 0.01, T1, false, 5); c.tube([0.1, 0.01, 0.04], [0.104, -0.06, 0.092], 0.009, T2, false, 5);
  if (sabre) for (const s of [-1, 1]) c.add(new THREE.ConeGeometry(0.005, 0.034, 4, 1, true).rotateX(PI), -0.126, 0.006, 0.01 + s * 0.01, 0xf6f2e6);
}
/** Retourne des pièces de gauche à droite (deux sommets échangés par triangle : la face vue reste la face vue) */
export function mirror(gs: THREE.BufferGeometry[]) {
  for (const g of gs) for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name] as THREE.BufferAttribute, d = a.array as Float32Array, n = a.itemSize;
    if (name === 'position' || name === 'normal') for (let i = 0; i < d.length; i += 3) d[i] = -d[i];
    for (let i = 0; i < d.length; i += 3 * n) for (let c = 0; c < n; c++) { const t = d[i + n + c]; d[i + n + c] = d[i + 2 * n + c]; d[i + 2 * n + c] = t; }
  }
}
