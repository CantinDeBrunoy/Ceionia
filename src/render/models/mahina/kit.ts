import * as THREE from 'three';
import type { Glow, Parts } from '../../parts';
import { hash2 } from '../../../core/rng';
import type { People } from '../../../world/archipelago';
import type { ConcessionKit } from '../concession';

/**
 * Le kit commun des Mahina (la bible : `docs/civ-polynesiens.md`) : les palettes par âge, le repère local `Fr`, et les formes
 * signatures que toutes les vagues partagent (coque en stade, toit de palmes arrondi aux deux bouts et sa perche de faîte,
 * paepae, pilotis, poteaux sculptés sobres, frise de tapa, va'a, toit en coque, coque tressée nacrée, voile solaire). Une
 * forme utile à plusieurs bâtiments vient ici, pas dans le fichier d'une vague. Origine au centre du lot, façade vers +z,
 * 1 = une case, couleurs de sommets. Jamais de turquoise (les Sablais) ni de rouge laqué (les Jadéens)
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

// ---------- Le kit des Mahina ----------

export type Pose = 'idle' | 'cheer' | 'run';
/** Ce que `models.ts` prête aux modèles des Mahina : personnages, fumées, flammes, pièces qui ondulent, sol de chantier */
export interface MahinaKit {
  figure(p: Parts, x: number, z: number, body: number, ry?: number, sit?: boolean, hair?: number, pose?: Pose, up?: number): void;
  smoke(x: number, y: number, z: number, kind: number): void;
  flame(x: number, y: number, z: number, s?: number): void;
  sway(pivot: [number, number, number], axis: [number, number, number], amp: number, freq: number): Parts;
  /** une pièce qui tourne sans fin (radar, rotor), `speed` radians par seconde */
  turn?(pivot: [number, number, number], axis: [number, number, number], speed: number): Parts;
  sink(h: number): void;
  placed(p: Parts, x: number, z: number, ry: number, k: number, draw: () => void): void;
  workGround(p: Parts, seed: number, busy: number[][], o: { half?: number; y?: number; patches?: number; tint?: number; stumps?: number; ferns?: number; chips?: number; chip?: number; flints?: number; pebbles?: number; fagots?: number }): void;
  dryingRack(p: Parts, x: number, z: number, ry: number, fish?: boolean): void;
  wickerBasket(p: Parts, x: number, z: number, fill: number, s?: number): void;
  palmTree(p: Parts, x: number, z: number, h: number, y0?: number): void;
  trampled(p: Parts, x: number, z: number, r: number, seed: number, y?: number): void;
  car(p: Parts, x: number, z: number, ry: number, body: number, y?: number): void;
  bike(p: Parts, x: number, z: number, color: number, ry?: number, y?: number): void;
  bench(p: Parts, x: number, z: number, ry?: number, y?: number): void;
  solar(p: Parts, x: number, y: number, z: number, n: number, w?: number, d?: number): void;
  hvac(p: Parts, x: number, y: number, z: number, w?: number): void;
  kidAt(p: Parts, x: number, z: number, body: number, ry: number, pose?: Pose, hair?: number): void;
  /** le faisceau tournant d'un phare (voir beacon.ts) : sa lanterne, sa couleur, sa vitesse en tours par seconde */
  beam?(x: number, y: number, z: number, color: number, speed: number): void;
  /** l'allié du moment et le kit de la concession, pour les bâtiments partagés avec lui (l'école commune et notre aile) */
  zone?(): { ally: People; kit: ConcessionKit };
}
export let K: MahinaKit;
/** Le kit prêté par models.ts, posé par mahinaModel avant chaque dessin */
export function setKit(k: MahinaKit) { K = k; }

export const dark = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
export const HAIR = 0x2a221e;
/** Les étoffes des habitants, par âge : tapa et pareu, puis chemises à motifs, puis tenues tressées (rien du cliché) */
export const CLOTHES = [
  [P0.tapa, P1.ochre, P0.tapaBrown, 0xc89a5a, 0x9a6a44],
  [P0.tapa, P1.ochre, P0.tapaBrown, P1.mat, 0x8e5a3a],
  [P0.tapa, P2.lashRed, P0.tapaBrown, P1.mat, P1.nightBlue],
  [P3.lime, P3.paintBlue, 0xd8786c, P3.paintGreen, 0xe0b04a],
  [P3.lime, P3.paintBlue, 0xd8786c, P3.paintGreen, 0xe0a03a, P4.solar],
  [P5.shell, P5.weave, 0x8a7ab8, P1.nacre, P5.algae],
];
export const cloth = (age: number, i: number) => CLOTHES[age][Math.abs(Math.round(i)) % CLOTHES[age].length];
export const LEAF = 0x5fa84a, TARO = 0x4f8a3e, COCO = 0x6a4a2a, WATER = 0x5f8fa0, LAMP = 0xffd08a;

/** Un repère local (origine, hauteur, cap) : on y dessine comme au centre du lot, il pose les pièces là où il faut */
export class Fr {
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
export function stadium(m: number, r: number, segs: number): [number, number][] {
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
export function shell(F: Fr, u: number, v: number, w: number, m: number, prof: number[][], c: number, o: { segs?: number; ry?: number; glow?: Glow; cap?: 'top' | 'both' } = {}) {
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
export function fareRoof(F: Fr, u: number, v: number, w: number, m: number, R: number, H: number, o: { c?: number; ry?: number; lash?: number[]; ridge?: boolean; segs?: number; fringe?: boolean } = {}) {
  const c = o.c ?? P0.thatch, ry = o.ry ?? 0, segs = o.segs ?? 5;
  shell(F, u, v, w, m, [[R, 0], [0, H]], dark(c, 0.8), { ry, segs });
  shell(F, u, v, w, m, [[R + 0.02, -0.035], [R * 0.6, H * 0.4 - 0.03]], dark(c, 0.72), { ry, segs });
  // les rangs de palmes posés en bottes inégales qui se chevauchent, le rang de l'égout effiloché
  const light = new THREE.Color(c).lerp(new THREE.Color(P0.thatchL), 0.5).getHex(), tints = [c, dark(c, 0.86), light, dark(c, 0.94), dark(light, 0.95)];
  const rows = H > 0.22 ? 5 : H > 0.1 ? 4 : 3, seed = Math.round((R * 97 + H * 131 + m * 53) * 100);
  thatchRows(F.sub(u, v, w, ry), m, R, H, rows, tints, segs, seed);
  // la frange : des mèches de palmes qui pendent sous l'égout
  if (o.fringe !== false) {
    const G = F.sub(u, v, w, ry);
    stadium(m, R + 0.016, segs * 2).forEach(([a, b], i) => { if (i % 2 === 0) G.box(0.018, 0.035 + hash2(i, 1, seed) * 0.025, 0.006, a, -0.05, b, dark(c, 0.62 + (i % 3) * 0.06), Math.atan2(a - Math.max(-m / 2, Math.min(m / 2, a)), b)); });
  }
  const G = F.sub(u, v, w, ry);
  // le boudin de palmes qui coiffe le faîte (ou le toupet d'un toit rond)
  if (m > 0.01) G.add(new THREE.CylinderGeometry(0.024, 0.024, m + 0.03, 6).rotateZ(Math.PI / 2).scale(1, 0.8, 1), 0, H - 0.004, 0, dark(c, 0.78));
  else G.add(new THREE.ConeGeometry(0.035, 0.06, 6).translate(0, 0.03, 0), 0, H - 0.02, 0, dark(c, 0.78));
  if (o.ridge === false) return;
  const L = m + 0.1;
  G.rod(0.012, L, 0, H + 0.02, 0, P0.postD);
  for (const s of [-1, 1]) G.add(new THREE.CylinderGeometry(0.009, 0.012, 0.09, 4).translate(0, 0.045, 0), s * L / 2, H + 0.015, 0, P0.postD, 0, false, -s * 0.9);
  const lash = o.lash ?? [P0.sennit];
  const n = Math.max(2, Math.round(L / 0.09));
  for (let i = 0; i <= n; i++) G.add(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 6).rotateZ(Math.PI / 2), -L / 2 + 0.03 + (i * (L - 0.06)) / n, H + 0.02, 0, lash[i % lash.length]);
}

/** Le tour d'un stade de rayon r, les côtés droits recoupés tous les ~8 cm (même nombre de points à tout rayon) */
export function perim(m: number, r: number, segs: number): [number, number][] {
  const out: [number, number][] = [], ns = m > 0.01 ? Math.max(1, Math.round(m / 0.08)) : 1;
  for (let i = 0; i <= segs; i++) { const a = -Math.PI / 2 + (i / segs) * Math.PI; out.push([m / 2 + r * Math.cos(a), r * Math.sin(a)]); }
  for (let k = 1; k < ns; k++) out.push([m / 2 - (k * m) / ns, r]);
  for (let i = 0; i <= segs; i++) { const a = Math.PI / 2 + (i / segs) * Math.PI; out.push([-m / 2 + r * Math.cos(a), r * Math.sin(a)]); }
  for (let k = 1; k < ns; k++) out.push([-m / 2 + (k * m) / ns, -r]);
  return out;
}

/**
 * Rangs de chaume sur un toit en stade (rayon R à l'égout, faîte de longueur m à la hauteur H) : chaque rang est une
 * suite de bottes de teintes inégales, un peu soulevées, qui chevauchent le rang du dessous ; celles de l'égout
 * descendent plus ou moins bas
 */
export function thatchRows(G: Fr, m: number, R: number, H: number, rows: number, tints: number[], segs: number, seed: number) {
  const at = (t: number) => perim(m, R * (1 - t), segs * 2);
  for (let j = 0; j < rows; j++) {
    const t0 = j / rows - (j ? 0.04 : 0), t1 = Math.min(0.96, (j + 1) / rows + 0.06), lo = at(t0), hi = at(t1), lift = 0.024 - j * 0.0025;
    for (let k = 0; k < lo.length; k++) {
      const k2 = (k + 1) % lo.length, a0 = lo[k], a1 = lo[k2];
      if (Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) < 1e-5) continue;
      const h = (q: number) => hash2(k, j * 5 + q, seed), drop = (j === 0 ? 0.008 : 0.002) + h(1) * (j === 0 ? 0.02 : 0.012), out = lift + h(2) * 0.008;
      const push = (p: [number, number], d: number): number[] => { const cx = Math.max(-m / 2, Math.min(m / 2, p[0])), dx = p[0] - cx, dz = p[1], l = Math.hypot(dx, dz) || 1; return [p[0] + (dx / l) * d, 0, p[1] + (dz / l) * d]; };
      const b0 = push(a0, out), b1 = push(a1, out), c0 = push(hi[k], out * 0.35), c1 = push(hi[k2], out * 0.35), i0 = push(a0, 0), i1 = push(a1, 0);
      b0[1] = b1[1] = i0[1] = i1[1] = H * t0 - drop; c0[1] = c1[1] = H * t1;
      const mid = [(b0[0] + b1[0]) / 2, (b0[2] + b1[2]) / 2], ox = mid[0] - Math.max(-m / 2, Math.min(m / 2, mid[0])), oz = mid[1];
      const ux = b1[0] - b0[0], uy = b1[1] - b0[1], uz = b1[2] - b0[2], vx = c1[0] - b0[0], vy = c1[1] - b0[1], vz = c1[2] - b0[2];
      const nx = uy * vz - uz * vy, nz = ux * vy - uy * vx, flip = nx * ox + nz * oz < 0;
      // le dessus de la botte, puis sa tranche sous le bord, qui fait l'ombre du rang
      const pos = flip ? [...b0, ...c1, ...b1, ...b0, ...c0, ...c1, ...b0, ...b1, ...i1, ...b0, ...i1, ...i0] : [...b0, ...b1, ...c1, ...b0, ...c1, ...c0, ...b0, ...i1, ...b1, ...b0, ...i0, ...i1];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      G.add(g, 0, 0, 0, tints[Math.floor(h(3) * tints.length)]);
    }
  }
}

/** Paepae : plateforme de basalte en assises de deux tons, dalle du dessus, marche devant (largeur le long de x) */
export function paepae(F: Fr, u: number, w: number, wd: number, d: number, h: number, seed: number, top = P0.basaltL, step = true) {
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
export function tapa(F: Fr, u: number, v: number, w: number, len: number, h = 0.03, ry = 0, n0 = 0) {
  const G = F.sub(u, 0, w, ry);
  G.box(len, h, 0.006, 0, v, 0, P0.tapa);
  const n = Math.max(3, Math.floor(len / 0.034));
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + ((i + 0.5) * len) / n, up = (i + n0) % 2 === 0;
    G.add(new THREE.CircleGeometry(h * 0.42, 3), x, v + h * 0.5, 0.0036, up ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  }
}

/** Poteau de bois sculpté, sobre : entailles en anneaux, deux tons, et une tête en chevrons au sommet */
export function carvedPost(F: Fr, u: number, w: number, h: number, r = 0.016, top = true) {
  F.cyl(r, r * 1.1, h, 6, u, 0, w, P1.carved);
  for (let k = 1; k < 4; k++) F.cyl(r * 1.18, r * 1.18, 0.012, 6, u, h * (k / 4.2), w, P1.carvedD);
  if (top) { F.cyl(r * 1.3, r * 1.05, 0.04, 6, u, h, w, P1.carvedD); F.cyl(r * 0.6, r * 1.3, 0.025, 6, u, h + 0.04, w, P1.carved); }
}

/** Pirogue à balancier (va'a), le long de x, tournée de ry : coque taillée, creux sombre, flotteur et ses deux bras liés, pagaie */
export function vaa(F: Fr, u: number, w: number, ry: number, len = 0.36, hull = P0.post) {
  const G = F.sub(u, 0, w, ry);
  G.add(new THREE.CylinderGeometry(0.03, 0.03, len * 0.72, 6).rotateZ(Math.PI / 2).scale(1, 0.75, 1), 0, 0.03, 0, hull);
  for (const s of [-1, 1]) G.add(new THREE.ConeGeometry(0.03, len * 0.16, 6).rotateZ(-s * Math.PI / 2).scale(1, 0.75, 1), s * len * 0.44, 0.03, 0, hull);
  G.box(len * 0.68, 0.004, 0.034, 0, 0.051, 0, dark(hull, 0.55));
  G.rod(0.011, len * 0.5, 0, 0.022, 0.15, P0.bamboo);
  for (const s of [-1, 1]) { G.box(0.012, 0.01, 0.17, s * len * 0.14, 0.055, 0.075, P0.post); G.box(0.008, 0.035, 0.008, s * len * 0.14, 0.022, 0.15, P0.postD); }
  G.box(0.11, 0.004, 0.016, len * 0.08, 0.057, -0.004, P0.postD, 0.3);
}

/** Four de terre (umu) : tas de feuilles de bananier sur les pierres chaudes, qui fume */
export function umu(F: Fr, u: number, w: number) {
  F.sphere(0.06, u, 0, w, 0x6f8a3e, 0.45);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; F.sphere(0.017, u + Math.cos(a) * 0.072, 0.006, w + Math.sin(a) * 0.072, i % 2 ? P0.basalt : P0.basaltL, 0.7); }
  F.smoke(u, 0.05, w, 1);
}

/** Tas de noix de coco, et une ouverte */
export function cocos(F: Fr, u: number, w: number, n = 6) {
  for (let i = 0; i < n; i++) { const a = i * 2.3, r = i < 4 ? 0.03 : 0.012; F.sphere(0.02, u + Math.cos(a) * r, i < 4 ? 0.016 : 0.045, w + Math.sin(a) * r, i % 3 ? COCO : 0x8a6a3a); }
  F.cyl(0.018, 0.012, 0.016, 6, u + 0.06, 0, w + 0.02, P0.tapa);
}

/** Étoffe de tapa qui sèche entre deux perches, au vent ; ses dents et ses losanges bruns et noirs */
export function tapaFrame(F: Fr, u: number, w: number, ry: number) {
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
export function sand(F: Fr, seed: number, n = 5, half = 0.42, col = P0.sand) {
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash2(i, k, seed);
    F.add(new THREE.CircleGeometry(0.08 + h(1) * 0.1, 7).rotateX(-Math.PI / 2).scale(1.4, 1, 0.9), (h(2) * 2 - 1) * half, 0.003 + i * 0.0006, (h(3) * 2 - 1) * half, i % 3 ? col : dark(col, 0.86), h(4) * 3);
  }
}

/** Carré de taros : boue sombre, grandes feuilles en cœur sur leurs tiges */
export function taroPatch(F: Fr, u: number, w: number, wd: number, d: number, seed: number) {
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
export function bush(F: Fr, u: number, w: number, s = 1, flower = 0xd8484a) {
  F.sphere(0.05 * s, u, 0.02, w, 0x4f8a3e, 0.8);
  for (let k = 0; k < 4; k++) F.sphere(0.012 * s, u + Math.cos(k * 1.7) * 0.04 * s, 0.05 * s, w + Math.sin(k * 1.7) * 0.04 * s, flower);
}

/** Torche de bambou plantée, sa flamme */
export function torch(F: Fr, u: number, w: number, h = 0.3) {
  F.cyl(0.008, 0.01, h, 4, u, 0, w, P0.bamboo);
  for (const k of [0.3, 0.7]) F.cyl(0.011, 0.011, 0.008, 4, u, h * k, w, P0.postD);
  F.flame(u, h, w, 0.6);
}

/** Tambour de bois (pahu) : fût sculpté, peau tendue et ses lacets */
export function drum(F: Fr, u: number, w: number, h = 0.12) {
  F.cyl(0.035, 0.028, h, 7, u, 0, w, P1.carved);
  F.cyl(0.038, 0.038, 0.008, 7, u, h, w, P0.tapa);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; F.box(0.004, h * 0.6, 0.004, u + Math.cos(a) * 0.036, h * 0.4, w + Math.sin(a) * 0.036, P0.sennit); }
  F.cyl(0.03, 0.03, 0.012, 7, u, h * 0.3, w, P1.carvedD);
}

// ---------- Pièces communes des maisons et des grands bâtiments ----------


/** Le fare d'une époque : poteaux, murs de nattes (ou de bambou), porte, et son grand toit arrondi */
export function fareBody(F: Fr, m: number, r: number, wallH: number, wall: number, door: number, o: { lash?: number[]; roof?: number; R?: number; H?: number; posts?: number } = {}) {
  shell(F, 0, 0, 0, m, [[r, 0], [r, wallH]], wall, { segs: 4 });
  // les tresses des nattes : deux lignes plus sombres
  for (const h of [wallH * 0.35, wallH * 0.7]) shell(F, 0, h, 0, m, [[r + 0.003, 0], [r + 0.003, 0.008]], dark(wall, 0.8), { segs: 4 });
  for (const [a, b] of stadium(m, r + 0.006, 2)) F.cyl(0.012, 0.013, wallH, 5, a, 0, b, o.posts ?? P0.post);
  F.box(0.1, wallH * 0.85, 0.02, 0, 0, r - 0.002, door);
  fareRoof(F, 0, wallH, 0, m, o.R ?? r + 0.09, o.H ?? 0.36, { c: o.roof, lash: o.lash });
}

/** Grenier sur pilotis (pata) : quatre pieux, plancher, petit toit arrondi, l'échelle taillée dans un tronc */
export function granary(F: Fr, u: number, w: number, roof: number) {
  const G = F.sub(u, 0, w);
  for (const [a, b] of [[-0.05, -0.04], [0.05, -0.04], [-0.05, 0.04], [0.05, 0.04]]) G.cyl(0.008, 0.01, 0.13, 4, a, 0, b, P0.postD);
  G.box(0.14, 0.012, 0.11, 0, 0.13, 0, P0.post);
  G.box(0.11, 0.07, 0.08, 0, 0.142, 0, P1.mat);
  fareRoof(G, 0, 0.21, 0, 0.04, 0.085, 0.12, { c: roof, ridge: false, segs: 3 });
  G.add(new THREE.BoxGeometry(0.02, 0.17, 0.01).translate(0, 0.085, 0), 0.02, 0, 0.075, P0.post, 0, false, 0.3);
}

export function ironRoof(F: Fr, m: number, R: number, H: number, c: number) {
  shell(F, 0, 0, 0, m, [[R, 0], [R * 0.45, H * 0.62], [0, H]], c);
  shell(F, 0, -0.012, 0, m, [[R + 0.012, 0], [R + 0.004, 0.012]], dark(c, 0.7));
  // les joints des feuilles de tôle, puis les nervures des deux longs pans, du bas jusqu'au faîte
  for (const f of [0.3, 0.62]) shell(F, 0, H * 0.62 * f, 0, m, [[R - R * 0.55 * f + 0.004, 0], [R - R * 0.55 * f - 0.002, 0.01]], dark(c, 0.78));
  const gap = m > 0.8 ? 0.1 : 0.055, n = Math.max(2, Math.round(m / gap));
  for (let k = 0; k <= n; k++) for (const t of [-1, 1]) for (const [r0, y0, r1, y1] of [[R, 0, R * 0.45, H * 0.62], [R * 0.45, H * 0.62, 0.01, H]]) {
    // une bande plate de deux triangles, tournée vers le ciel, au lieu d'une baguette : six fois moins lourd. La pente est
    // cuite dans la pièce : le rx de Parts tourne autour de l'axe x du monde, pas du repère, et partirait de travers
    const dz = t * (r1 - r0), dy = y1 - y0, L = Math.hypot(dz, dy), a = Math.atan2(-dy, dz);
    F.add(new THREE.PlaneGeometry(0.008, L).rotateX(Math.cos(a) >= 0 ? -Math.PI / 2 : Math.PI / 2).translate(0, Math.cos(a) >= 0 ? 0.005 : -0.005, L / 2).rotateX(a), -m / 2 + (k * m) / n, y0, t * r0, dark(c, k % 2 ? 0.8 : 0.88));
  }
  // les traînées de rouille, le faîtage, les gouttières
  for (let k = 0; k < Math.max(2, n / 3); k++) { const x = -m / 2 + hash2(k, 1, Math.round(m * 100)) * m; F.add(new THREE.PlaneGeometry(0.02, R * 0.45).rotateX(Math.PI / 2).translate(0, -0.006, R * 0.22).rotateX(Math.atan2(-H * 0.62, -R * 0.55)), x, 0.0, R * 0.98, P3.ironRust); }
  F.rod(0.01, m + 0.03, 0, H, 0, dark(c, 0.7));
  for (const t of [-1, 1]) F.rod(0.007, m + 0.02, 0, -0.014, t * (R + 0.014), dark(c, 0.6));
}

// ---------- Les formes des âges suivants (simples au départ, chaque vague les enrichit) ----------

/** Pilotis : un pieu à chaque point d'un stade de longueur m et de rayon R (grenier, fare sur l'eau, tour-récif) */
export function stilts(F: Fr, u: number, w: number, m: number, R: number, h: number, c = P0.postD, r = 0.01, segs = 2) {
  for (const [a, b] of stadium(m, R, segs)) F.cyl(r, r * 1.2, h, 5, u + a, 0, w + b, c);
}

/** Toit en coque du Moderne (béton blanc ou bois lamellé), bombé, inspiré du fale, et son égout plus sombre */
export function hullRoof(F: Fr, u: number, v: number, w: number, m: number, R: number, H: number, c = P4.concrete, edge = P4.concreteD) {
  shell(F, u, v, w, m, [[R, 0], [R * 0.9, H * 0.32], [R * 0.58, H * 0.73], [R * 0.2, H * 0.95], [0, H]], c, { segs: 6 });
  shell(F, u, v - 0.014, w, m, [[R + 0.01, 0], [R + 0.005, 0.016]], edge, { segs: 6 });
}

/** Coque tressée nacrée des cités-récifs : une lentille fermée, sa bande de verre perle qui luit, un liseré de néon violet */
export function nacreShell(F: Fr, u: number, v: number, w: number, m: number, R: number, H: number, c = P5.shell, o: { ry?: number; neon?: boolean } = {}) {
  shell(F, u, v, w, m, [[R * 0.8, 0], [R, H * 0.3], [R * 0.9, H * 0.75], [R * 0.68, H]], c, { segs: 4, ry: o.ry, cap: 'both' });
  shell(F, u, v + H * 0.32, w, m, [[R + 0.006, 0], [R + 0.006, H * 0.22]], P5.pearlGlass, { segs: 4, ry: o.ry, glow: true });
  if (o.neon !== false) shell(F, u, v + H * 0.72, w, m, [[R * 0.92 + 0.004, 0], [R * 0.92 + 0.004, 0.008]], P5.neon, { segs: 4, ry: o.ry, glow: 'neon' });
  // les rangs du tressage, plus sombres
  for (const [f, k] of [[0.12, 0.85], [0.6, 0.88], [0.9, 0.85]]) shell(F, u, v + H * f, w, m, [[R * (f < 0.3 ? 0.88 : f < 0.7 ? 0.98 : 0.74) + 0.006, 0], [R * (f < 0.3 ? 0.9 : f < 0.7 ? 0.96 : 0.72) + 0.006, 0.01]], dark(c, k), { segs: 4, ry: o.ry });
}

/** Voile solaire en pince de crabe sur son mât, comme une voile de pirogue (h : hauteur de la voile, ry : son cap) */
export function solarSail(F: Fr, u: number, v: number, w: number, h: number, ry = 0, c = P4.solar) {
  F.cyl(0.008, 0.011, h * 1.1, 4, u, v, w, P5.shellD);
  const g = new THREE.BufferGeometry(), a = h * 0.42;
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.05 * h, 0, a, h * 0.9, 0, -0.1 * a, h, 0, 0, 0.05 * h, 0, -0.1 * a, h, 0, a, h * 0.9, 0], 3));
  F.add(g, u, v, w, c, ry);
}
