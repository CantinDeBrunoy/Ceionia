import * as THREE from 'three';
import { Parts, type Glow } from './parts';
import { TEAM_FLAG } from './teamPaint';
import { hash2 } from '../core/rng';
import { currentCiv } from '../civ';
import { championsModel } from './champions';
import { Fr, quad, type V3 } from './frame';

/**
 * L'arène (3 × 3), le grand bâtiment des loisirs, à chaque âge : le Colisée ici, les quatre âges suivants dans `champions.ts`
 * (façon maquette). Même plan à tous les âges : l'enceinte au milieu de la parcelle, son entrée face à +z sur un parvis, deux
 * combattants au centre, la foule tout autour (la ola, si le moteur l'anime).
 * Antiquité : le Colisée, ovale de travertin à trois étages d'arcades et son attique, gradins en trois anneaux, sable de l'arène
 * où deux pugilistes aux cestes s'affrontent, loge impériale sous un velum pourpre, mâts du velarium et leurs toiles, porte
 * triomphale au quadrige doré, braseros et enseignes.
 * Les champions des cinq âges sont dessinés ici (`drawChampion`), pour les modèles comme pour le tournoi. Les aides du moteur de
 * modèles (pièces qui se balancent ou tournent, fumée, personnages animés) arrivent par `ArenaKit` pour ne pas importer models.ts
 */
export interface ArenaKit {
  sway: (pivot: V3, axis: V3, amp: number, freq: number) => Parts;
  turn: (pivot: V3, axis: V3, speed: number) => Parts;
  smoke: (x: number, y: number, z: number, kind: number) => void;
  /** Facultatif : balancement régulier, qui ne dépend pas du vent (les coups des boxeurs) ; à défaut, `sway` */
  swing?: (pivot: V3, axis: V3, amp: number, freq: number) => Parts;
  /** Facultatif : personnage animé (`animPart` de models.ts : la ola des gradins) ; à défaut, la foule est figée */
  fan?: (draw: (q: Parts) => void, pivot: V3, axis: V3, amp: number, freq: number, phase: number, bounce?: number) => void;
  /** Facultatif : la version de loin (âges 2 à 5, `champions.ts`) */
  far?: () => Parts;
}

const PI = Math.PI;
const H = (i: number, k: number) => hash2(i, k, 97);
const dk = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
const lt = (c: number, k: number) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), k).getHex();
const GOLD = 0xe8c66a, SKIN = [0xe8b894, 0xc89870, 0xf0c8a4, 0xa87850];

/**
 * Ovale centré en (0, cz) de la parcelle, de demi-grand axe r le long de x et r × ez le long de z : murs, gradins et anneaux.
 * Les sommets tombent aux mêmes angles pour toutes les pièces (décalés d'un demi-pan, pour qu'un pan fasse face à l'entrée)
 */
export class Oval {
  readonly t0: number;
  constructor(readonly f: Fr, readonly cz: number, readonly ez: number, readonly seg: number) { this.t0 = PI / seg; }
  x(r: number, t: number) { return Math.sin(t) * r; }
  z(r: number, t: number) { return this.cz + Math.cos(t) * r * this.ez; }
  /** Orientation de la normale sortante à l'angle t (0 : vers +z) */
  ry(t: number) { return Math.atan2(this.ez * Math.sin(t), Math.cos(t)); }
  /** Mur sans dessus ni dessous ; `inward` : vu de l'intérieur (podium, fond des gradins) */
  band(r: number, h: number, y: number, color: number, glow: Glow = false, inward = false, t0 = this.t0, tl = 2 * PI, seg = this.seg) {
    this.f.add(new THREE.CylinderGeometry(r, r, h, seg, 1, true, t0, tl).translate(0, h / 2, 0).scale(inward ? -1 : 1, 1, this.ez), 0, y, this.cz, color, glow);
  }
  /** Pente de gradins vue d'en haut, du rayon r0 (en bas, y0) au rayon r1 (en haut, y1) */
  slope(r0: number, y0: number, r1: number, y1: number, color: number, glow: Glow = false, t0 = this.t0, tl = 2 * PI, seg = this.seg) {
    this.f.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, true, t0, tl).translate(0, (y1 - y0) / 2, 0).scale(-1, 1, this.ez), 0, y0, this.cz, color, glow);
  }
  /** Anneau plat tourné vers le ciel (disque si r0 = 0) */
  flat(r0: number, r1: number, y: number, color: number, glow: Glow = false) {
    const g = r0 > 0 ? new THREE.RingGeometry(r0, r1, this.seg, 1, this.t0) : new THREE.CircleGeometry(r1, this.seg, this.t0);
    this.f.add(g.rotateX(-PI / 2).scale(1, 1, this.ez), 0, y, this.cz, color, glow);
  }
}

/** Arcade sombre (ou fenêtre cintrée) plaquée sur une façade : rectangle et demi-disque, face à +z du repère */
function arch(g: Fr, w: number, h: number, x: number, y: number, z: number, color: number, glow: Glow = false) {
  g.add(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), x, y, z, color, glow);
  g.add(new THREE.CircleGeometry(w / 2, 4, 0, PI), x, y + h, z, color, glow);
}

interface PersonO { y?: number; skin?: number; legs?: number; hair?: number; arms?: 'down' | 'up' | 'out' | 'one'; hat?: 'top' | 'cone' | 'cap' | 'none'; hatColor?: number }
/** Petit personnage figé, de la taille des habitants (≈ 0,19) : jambes, buste, tête, cheveux, bras, chapeau */
function person(f: Fr, x: number, z: number, ry: number, body: number, o: PersonO = {}) {
  const g = f.sub(x, z, ry), y = o.y ?? 0, skin = o.skin ?? SKIN[Math.floor(H(Math.round(x * 50), Math.round(z * 50)) * 4)], legs = o.legs ?? 0x3c3c48;
  g.box(0.02, 0.07, 0.022, -0.014, y, 0, legs); g.box(0.02, 0.07, 0.022, 0.014, y, 0, legs);
  g.box(0.055, 0.07, 0.035, 0, y + 0.07, 0, body);
  g.box(0.032, 0.032, 0.032, 0, y + 0.145, 0, skin);
  g.box(0.034, 0.012, 0.034, 0, y + 0.172, 0, o.hair ?? 0x4a3426);
  const arms = o.arms ?? 'down';
  for (const s of [-1, 1]) {
    if (arms === 'up' || (arms === 'one' && s > 0)) { g.box(0.016, 0.06, 0.018, s * 0.037, y + 0.135, 0, body); g.box(0.018, 0.018, 0.02, s * 0.037, y + 0.193, 0, skin); }
    else if (arms === 'out') { g.box(0.07, 0.016, 0.018, s * 0.075, y + 0.12, 0, body); g.box(0.018, 0.018, 0.02, s * 0.116, y + 0.119, 0, skin); }
    else { g.box(0.016, 0.055, 0.018, s * 0.037, y + 0.075, 0, body); g.box(0.018, 0.018, 0.02, s * 0.037, y + 0.06, 0, skin); }
  }
  const hc = o.hatColor ?? 0x2a2a30;
  if (o.hat === 'top') { g.cyl(0.02, 0.02, 0.045, 7, 0, y + 0.18, 0, hc); g.cyl(0.032, 0.032, 0.006, 8, 0, y + 0.18, 0, hc); }
  else if (o.hat === 'cone') g.cone(0.022, 0.06, 6, 0, y + 0.18, 0, hc);
  else if (o.hat === 'cap') { g.box(0.038, 0.018, 0.038, 0, y + 0.18, 0, hc); g.box(0.03, 0.006, 0.03, 0, y + 0.186, 0.03, hc); }
}

/** Spectateur assis (buste et tête) en (x, y, z) du repère, tourné de `ry` ; il se lève avec la ola si le kit l'anime */
function fan(f: Fr, kit: ArenaKit, x: number, y: number, z: number, ry: number, shirt: number, head: number, phase: number) {
  const draw = (q: Parts) => {
    const g = new Fr(q, f.X(x, z), f.Z(x, z), f.ry + ry, f.k, f.base);
    g.box(0.036, 0.046, 0.026, 0, y, 0, shirt);
    g.box(0.024, 0.024, 0.024, 0, y + 0.048, 0.003, head);
  };
  if (!kit.fan) { draw(f.p); return; }
  const r = f.ry + ry;
  kit.fan(draw, f.w(x, y, z), [Math.cos(r), 0, -Math.sin(r)], 0.05, 0.3, phase, 0.016);
}

/** Rangée de spectateurs sur un anneau des gradins, de l'angle t0 à t1, tournés vers le centre ; quelques places vides */
function ringRow(o: Oval, kit: ArenaKit, r: number, y: number, n: number, t0: number, t1: number, shirts: number[], heads: number[], seed: number, skip = 0.15) {
  for (let i = 0; i < n; i++) {
    if (H(i, seed) < skip) continue;
    const t = t0 + ((t1 - t0) * (i + 0.5)) / n;
    fan(o.f, kit, o.x(r, t), y, o.z(r, t), o.ry(t) + PI, shirts[Math.floor(H(i, seed + 1) * shirts.length)], heads[Math.floor(H(i, seed + 2) * heads.length)], -t * 3);
  }
}

interface FighterO { skin: number; shorts: number; glove: number; hair: number; legs?: number; boots?: number }
/**
 * Combattant en garde, tourné de `ry` (face à +z du repère) : jambes écartées, culotte, torse nu ; ses deux bras frappent (pièces
 * qui se balancent autour de l'épaule, chacune à son rythme)
 */
function fighter(f: Fr, kit: ArenaKit, x: number, y: number, z: number, ry: number, o: FighterO, seed: number) {
  if (bare) return;
  const g = f.sub(x, z, ry), legs = o.legs ?? o.skin;
  g.box(0.02, 0.07, 0.022, -0.02, y, -0.014, legs); g.box(0.02, 0.07, 0.022, 0.02, y, 0.014, legs);
  if (o.boots) { g.box(0.024, 0.022, 0.03, -0.02, y, -0.01, o.boots); g.box(0.024, 0.022, 0.03, 0.02, y, 0.018, o.boots); }
  g.box(0.058, 0.03, 0.036, 0, y + 0.062, 0, o.shorts);
  g.box(0.056, 0.056, 0.034, 0, y + 0.09, 0.004, o.skin);
  g.box(0.03, 0.032, 0.03, 0, y + 0.146, 0.008, o.skin);
  g.box(0.032, 0.012, 0.032, 0, y + 0.174, 0.006, o.hair);
  const r = f.ry + ry, fx = Math.sin(r), fz = Math.cos(r), ax: V3 = [Math.cos(r), 0, -Math.sin(r)], mk = kit.swing ?? kit.sway;
  for (const s of [-1, 1]) {
    const sw = mk(g.w(s * 0.036, y + 0.13, 0.008), ax, 0.35, 1.1 + 0.35 * s + 0.15 * seed);
    sw.box(0.018, 0.018, 0.06, fx * 0.03, -0.018, fz * 0.03, o.skin, r);
    sw.box(0.026, 0.026, 0.028, fx * 0.066, -0.022, fz * 0.066, o.glove, r);
  }
}

/**
 * Un champion des Mahina (le tournoi d'une partie mahina) : lutteur torse nu au pagne de tapa ou de rouge sourd et au chignon,
 * les mains nues, aux premiers âges ; dès l'Industriel, boxeur au sulu à liseré, aux couleurs de bleu de nuit ou de rouille.
 * Jamais de chevalier ni de ceste : les Mahina luttent
 */
function mahinaChampion(f: Fr, kit: ArenaKit, a: number, side: 0 | 1) {
  const skin = side ? 0x8e5e40 : 0xa8724c, hair = 0x1e1a18;
  if (a <= 2) {
    const pagne = side ? (a === 2 ? 0x8e3a24 : 0x7a3f22) : (a === 2 ? 0x24466e : 0xe9dcc0);
    fighter(f, kit, 0, 0, 0, 0, { skin, shorts: pagne, glove: skin, hair }, side);
    // le chignon, la ceinture de sennit, le collier de dents
    f.box(0.018, 0.016, 0.018, 0, 0.184, -0.004, hair);
    f.box(0.06, 0.008, 0.038, 0, 0.088, 0, 0xc8a878);
    f.box(0.04, 0.006, 0.006, 0, 0.135, 0.022, 0xf2ead8);
    return;
  }
  const sulu = side ? 0x9a4a32 : 0x24466e;
  fighter(f, kit, 0, 0, 0, 0, { skin, shorts: sulu, glove: a === 3 ? 0x5a3a28 : sulu, hair, boots: a === 4 ? 0xf4f0e8 : undefined }, side);
  f.box(0.06, 0.008, 0.038, 0, 0.088, 0, 0xf4f0e8);
}

/** Fanion accroché en (x, y, z) (le mât n'est pas dessiné) : il flotte au vent */
function flag(f: Fr, kit: ArenaKit, x: number, y: number, z: number, w: number, h: number, color: number, trim: number, glow: Glow = false) {
  const s = kit.sway(f.w(x, y, z), [0, 1, 0], 0.4, 0.9);
  // au blason du village : une toile entière, sans queue (la forme du blason la découpe), ni liseré sur l'emblème
  if (color === TEAM_FLAG) { s.box(w * 1.25, h, 0.006, w * 0.625, -h, 0, TEAM_FLAG); return; }
  s.box(w, h, 0.006, w / 2, -h, 0, color, 0, glow);
  s.box(w, 0.012, 0.008, w / 2, -0.012, 0, trim, 0, glow);
  s.box(w * 0.3, h * 0.6, 0.006, w + w * 0.12, -h * 0.8, 0, color, 0, glow, PI / 4);
}

/** Toile du velarium entre deux mâts : elle ondule autour de son bord extérieur */
function sail(kit: ArenaKit, a: V3, b: V3, c: V3, d: V3, color: number) {
  const pv: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const s = kit.sway(pv, [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L], 0.06, 0.5), rel = (q: V3): V3 => [q[0] - pv[0], q[1] - pv[1], q[2] - pv[2]];
  quad(s, rel(a), rel(b), rel(c), rel(d), color, false, true);
}

/** Brasero sur trépied : vasque de bronze, flamme qui vacille la nuit, un peu de fumée */
function brazier(f: Fr, kit: ArenaKit, x: number, y: number, z: number, smoke: boolean, h = 0.13, metal = 0x7a6040) {
  for (let k = 0; k < 3; k++) { const t = k * 2.094 + 0.5; f.tube([x + Math.sin(t) * 0.045, y, z + Math.cos(t) * 0.045], [x + Math.sin(t) * 0.018, y + h, z + Math.cos(t) * 0.018], 0.005, metal, false, 3); }
  f.cyl(0.045, 0.024, 0.035, 7, x, y + h - 0.01, z, metal);
  f.cone(0.036, 0.075, 5, x, y + h + 0.02, z, 0xff8a3a, true);
  f.cone(0.02, 0.05, 4, x + 0.008, y + h + 0.025, z - 0.006, 0xffd060, true);
  if (smoke) { const w = f.w(x, y + h + 0.1, z); kit.smoke(w[0], w[1], w[2], 0); }
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* ANTIQUITÉ : LE COLISÉE                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------ */
function colosseum(f: Fr, kit: ArenaKit) {
  const N = 32, A = 1.4, o = new Oval(f, -0.06, 0.8, N), cz = o.cz, dt = (2 * PI) / N;
  const TRAV = 0xe2d5b4, CORN = 0xd0c19c, COL = 0xeee5ca, DARK = 0x3a2e24, DARK2 = 0x56473a, MARB = 0xf2eee2, SAND = 0xdcc08a;
  const PURP = 0x6e2a72, RED = 0xb8402e, OCHRE = 0xe0b45a, BRONZE = 0xc8a050;
  const fz = o.z(A, 0);
  f.box(1.36, 0.004, 0.38, 0, 0, fz + 0.19, 0xd8ccae);

  // la façade : trois étages d'arcades sombres entre des colonnes engagées, corniches, attique à petites fenêtres
  o.band(A, 0.75, 0, TRAV);
  for (let k = 0; k < N; k++) {
    const ta = k * dt - dt / 2, tb = k * dt + dt / 2;
    const ax = o.x(A, ta), az = o.z(A, ta), bx = o.x(A, tb), bz = o.z(A, tb), L = Math.hypot(bx - ax, bz - az);
    const g = f.sub((ax + bx) / 2, (az + bz) / 2, Math.atan2(az - bz, bx - ax)), w = L * 0.5;
    if (k !== 0) { arch(g, w, 0.09, 0, 0.02, 0.003, DARK); arch(g, w, 0.08, 0, 0.23, 0.003, DARK2); arch(g, w, 0.07, 0, 0.43, 0.003, DARK2); }
    if (k % 2) g.add(new THREE.PlaneGeometry(0.05, 0.035), 0, 0.655, 0.003, DARK2);
  }
  for (let j = 1; j < N - 1; j++) { const t = o.t0 + j * dt; f.sub(o.x(A + 0.006, t), o.z(A + 0.006, t), o.ry(t)).box(0.022, 0.575, 0.014, 0, 0, 0, COL); }
  for (const y of [0.185, 0.395, 0.575]) o.band(A + 0.014, 0.02, y, CORN);
  o.band(A + 0.016, 0.03, 0, dk(TRAV, 0.85));
  o.band(A + 0.018, 0.035, 0.72, CORN);
  o.flat(A - 0.1, A + 0.018, 0.755, lt(TRAV, 0.15));

  // la cavea : podium de marbre, trois rangs de gradins séparés de couloirs, places de bois du peuple tout en haut
  o.band(A - 0.1, 0.095, 0.66, dk(TRAV, 0.88), false, true);
  o.slope(1.19, 0.56, 1.3, 0.66, 0x9a7a58);
  o.band(1.19, 0.03, 0.53, MARB, false, true); o.flat(1.16, 1.19, 0.53, CORN);
  o.slope(1.08, 0.45, 1.16, 0.53, TRAV); o.slope(1.0, 0.37, 1.08, 0.45, dk(TRAV, 0.92));
  o.band(1.0, 0.04, 0.33, MARB, false, true); o.flat(0.97, 1.0, 0.33, CORN);
  o.slope(0.88, 0.24, 0.97, 0.33, lt(TRAV, 0.25)); o.slope(0.78, 0.14, 0.88, 0.24, MARB);
  o.flat(0.72, 0.78, 0.14, CORN); o.band(0.72, 0.14, 0, MARB, false, true);
  // vomitoires : bouches sombres d'où sort la foule
  for (let k = 0; k < 8; k++) { const t = (k + 0.5) * PI / 4; f.sub(o.x(1.03, t), o.z(1.03, t), o.ry(t) + PI).box(0.05, 0.05, 0.04, 0, 0.36, 0, DARK); }
  // portes des gladiateurs aux deux bouts du grand axe
  for (const s of [-1, 1]) arch(f.sub(s * 0.716, cz, -s * PI / 2), 0.08, 0.05, 0, 0, 0, DARK);

  // l'arène : sable, traces, trappes ; deux pugilistes aux cestes et l'arbitre à la baguette
  o.flat(0, 0.72, 0.003, SAND);
  for (let k = 0; k < 6; k++) f.add(new THREE.CircleGeometry(0.04 + 0.04 * H(k, 1), 6).rotateX(-PI / 2), -0.5 + H(k, 2), 0.005, cz - 0.3 + 0.6 * H(k, 3), dk(SAND, 0.9));
  for (const s of [-1, 1]) f.box(0.06, 0.004, 0.06, s * 0.34, 0.003, cz + 0.18, 0x8a6a48);
  const pug: FighterO = { skin: 0xc89870, shorts: 0xf2eee2, glove: 0x6a4228, hair: 0x2a2018 };
  fighter(f, kit, -0.075, 0.004, cz + 0.012, PI / 2, pug, 0);
  fighter(f, kit, 0.075, 0.004, cz - 0.012, -PI / 2, { ...pug, skin: 0xe0b08a, shorts: RED, hair: 0x6a4a30 }, 1);
  person(f, 0.03, cz - 0.17, 0.25, 0xf2eee2, { y: 0.004, arms: 'one', legs: 0xc89870 });
  f.tube([0.075, 0.2, cz - 0.16], [0.09, 0.28, cz - 0.12], 0.003, 0x6e523c, false, 3);

  // la foule en toges, tunique claire surtout
  const shirts = [0xf2eee2, 0xf2eee2, 0xe8dcc0, RED, OCHRE, 0x8a6a9a, 0x6a8ab8, 0xc8783a], heads = [...SKIN, 0x3a2a20, 0x2a2a2e, 0x6a4a30];
  ringRow(o, kit, 0.83, 0.19, 26, -PI + 0.45, PI - 0.45, shirts, heads, 1, 0.2);
  ringRow(o, kit, 0.93, 0.29, 26, -PI + 0.4, PI - 0.4, shirts, heads, 2, 0.25);
  ringRow(o, kit, 1.07, 0.445, 22, -PI, PI, shirts, heads, 3, 0.45);
  ringRow(o, kit, 1.24, 0.605, 18, -PI, PI, shirts, heads, 4, 0.55);

  // la loge impériale (pulvinar) au fond : estrade de marbre, tenture pourpre, colonnes, velum pourpre frangé d'or
  const lz = -0.75;
  f.box(0.4, 0.32, 0.22, 0, 0, lz, MARB);
  f.box(0.4, 0.11, 0.008, 0, 0.2, lz + 0.112, PURP);
  f.box(0.41, 0.014, 0.012, 0, 0.19, lz + 0.114, GOLD); f.box(0.41, 0.014, 0.012, 0, 0.31, lz + 0.114, GOLD);
  for (const sx of [-0.17, 0.17]) for (const sz of [lz - 0.09, lz + 0.09]) f.cyl(0.012, 0.014, 0.24, 6, sx, 0.32, sz, COL);
  f.box(0.44, 0.012, 0.28, 0, 0.555, lz, GOLD);
  f.p.gable(0.44, 0.08, 0.28, 0, f.base + 0.567, lz, PURP);
  f.box(0.44, 0.045, 0.006, 0, 0.51, lz + 0.142, PURP);
  for (let k = 0; k < 7; k++) f.add(new THREE.ConeGeometry(0.018, 0.03, 3).rotateX(PI), -0.18 + k * 0.06, 0.497, lz + 0.144, GOLD);
  f.box(0.07, 0.12, 0.03, 0, 0.32, lz - 0.06, GOLD);
  person(f, 0, lz - 0.02, 0, PURP, { y: 0.32, arms: 'one', hat: 'cap', hatColor: GOLD, legs: 0xf2eee2 });
  fan(f, kit, -0.11, 0.32, lz, 0, 0xf2eee2, SKIN[0], 0); fan(f, kit, 0.11, 0.32, lz, 0, 0xf2eee2, 0x3a2a20, 0.5);
  for (const s of [-1, 1]) brazier(f, kit, o.x(0.75, PI + s * 0.36), 0.14, o.z(0.75, PI + s * 0.36), false, 0.1);

  // le velarium : mâts sur l'attique, toiles colorées tendues au-dessus des gradins (l'entrée et l'arène restent au soleil)
  const mx = (k: number) => o.x(A + 0.014, k * dt), mz = (k: number) => o.z(A + 0.014, k * dt);
  for (let k = 2; k < N; k += 2) f.tube([mx(k), 0.6, mz(k)], [mx(k), 0.95, mz(k)], 0.008, 0x8a6a48, false, 4);
  for (let k = 6; k < 26; k += 2) {
    const ta = k * dt, tb = (k + 2) * dt;
    sail(kit, f.w(o.x(A + 0.01, ta), 0.92, o.z(A + 0.01, ta)), f.w(o.x(A + 0.01, tb), 0.92, o.z(A + 0.01, tb)),
      f.w(o.x(1.1, tb), 0.83, o.z(1.1, tb)), f.w(o.x(1.1, ta), 0.83, o.z(1.1, ta)), [RED, OCHRE, 0xf2ead2][(k / 2) % 3]);
  }
  for (const k of [2, 4, 28, 30]) { f.ball(0.012, mx(k), 0.955, mz(k), GOLD); flag(f, kit, mx(k), 0.94, mz(k), 0.09, 0.045, k % 4 ? RED : PURP, GOLD); }

  // la porte triomphale face à +z : avant-corps, grande arche, colonnes, fronton, inscription de bronze, quadrige doré
  f.box(0.46, 0.8, 0.1, 0, 0, fz + 0.01, TRAV);
  arch(f, 0.17, 0.2, 0, 0, fz + 0.062, DARK);
  for (const s of [-1, 1]) { f.cyl(0.02, 0.022, 0.46, 6, s * 0.15, 0, fz + 0.075, COL); f.box(0.05, 0.02, 0.05, s * 0.15, 0.46, fz + 0.075, CORN); }
  f.box(0.46, 0.035, 0.05, 0, 0.48, fz + 0.075, CORN);
  f.p.gable(0.4, 0.08, 0.04, 0, f.base + 0.515, fz + 0.08, CORN);
  f.box(0.2, 0.06, 0.01, 0, 0.62, fz + 0.062, 0xa07838);
  for (let k = 0; k < 5; k++) f.box(0.022, 0.024, 0.006, -0.064 + k * 0.032, 0.638, fz + 0.068, GOLD);
  f.box(0.26, 0.04, 0.1, 0, 0.8, fz + 0.01, CORN);
  for (let k = 0; k < 4; k++) {
    const hx = -0.054 + k * 0.036;
    f.box(0.016, 0.03, 0.05, hx, 0.84, fz + 0.03, BRONZE); f.box(0.022, 0.028, 0.06, hx, 0.866, fz + 0.03, BRONZE); f.box(0.016, 0.032, 0.024, hx, 0.88, fz + 0.065, BRONZE);
  }
  f.box(0.11, 0.045, 0.035, 0, 0.84, fz - 0.025, BRONZE); f.box(0.03, 0.06, 0.03, 0, 0.885, fz - 0.025, BRONZE);
  f.box(0.36, 0.012, 0.1, 0, 0, fz + 0.1, MARB); f.box(0.3, 0.012, 0.05, 0, 0.012, fz + 0.08, MARB);

  // le parvis : braseros, enseignes de légion au vent, deux spectateurs qui arrivent
  for (const s of [-1, 1]) brazier(f, kit, s * 0.33, 0, fz + 0.22, true);
  for (const s of [-1, 1]) {
    const x = s * 0.6, z = fz + 0.3;
    f.cyl(0.006, 0.008, 0.5, 5, x, 0, z, 0x6e523c); f.ball(0.016, x, 0.51, z, GOLD); f.box(0.1, 0.008, 0.008, x, 0.46, z, GOLD);
    const sw = kit.sway(f.w(x, 0.46, z), [1, 0, 0], 0.15, 0.7);
    sw.box(0.09, 0.12, 0.006, 0, -0.12, 0.006, s > 0 ? RED : PURP);
    sw.box(0.092, 0.014, 0.008, 0, -0.125, 0.006, GOLD);
  }
  person(f, -0.42, fz + 0.3, 0.3, 0xf2eee2, {});
  person(f, 0.46, fz + 0.24, -0.5, RED, { hair: 0x2a2018 });
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* MOYEN ÂGE : LES LICES D'UN TOURNOI                                                                                  */
/* ------------------------------------------------------------------------------------------------------------------ */
interface KnightO { coat: number; c1: number; c2: number }
/** Chevalier au galop, lance baissée (face à +z du repère, la barrière à sa gauche, en +x) : cheval caparaçonné, armure, écu */
function knight(f: Fr, x: number, z: number, ry: number, o: KnightO) {
  if (bare) return;
  const g = f.sub(x, z, ry), MAIL = 0xa8aeb6, dc = dk(o.coat, 0.7);
  // le cheval : corps, caparaçon frangé aux armoiries, encolure couverte, chanfrein, jambes au galop, queue
  g.box(0.07, 0.075, 0.2, 0, 0.1, 0, o.coat);
  g.box(0.088, 0.07, 0.22, 0, 0.072, -0.005, o.c1);
  g.box(0.09, 0.012, 0.222, 0, 0.068, -0.005, o.c2);
  g.box(0.088, 0.06, 0.03, 0, 0.075, 0.11, o.c1);
  for (const s of [-1, 1]) { g.box(0.004, 0.035, 0.05, s * 0.045, 0.095, -0.05, o.c2); g.box(0.005, 0.012, 0.05, s * 0.0455, 0.107, -0.05, o.c1); }
  g.tube([0, 0.15, 0.08], [0, 0.225, 0.14], 0.023, o.c1, false, 5);
  g.tube([0, 0.228, 0.14], [0, 0.19, 0.215], 0.018, o.c1, false, 5);
  g.cone(0.01, 0.04, 4, 0, 0.235, 0.15, o.c2);
  g.tube([0.02, 0.1, 0.07], [0.02, 0.0, 0.15], 0.01, dc, false, 4); g.tube([-0.02, 0.1, 0.07], [-0.02, 0.035, 0.13], 0.01, dc, false, 4);
  g.tube([0.02, 0.1, -0.07], [0.02, 0.0, -0.15], 0.01, dc, false, 4); g.tube([-0.02, 0.1, -0.07], [-0.02, 0.0, -0.09], 0.01, dc, false, 4);
  g.tube([0, 0.15, -0.1], [0, 0.1, -0.17], 0.012, dk(o.coat, 0.5), false, 4);
  // le cavalier : jambes, surcot, heaume à cimier, écu à gauche, lance sous le bras droit
  for (const s of [-1, 1]) g.box(0.016, 0.06, 0.05, s * 0.046, 0.1, 0.0, MAIL);
  g.box(0.05, 0.07, 0.04, 0, 0.165, -0.01, o.c1);
  g.box(0.052, 0.016, 0.042, 0, 0.2, -0.01, o.c2);
  g.box(0.016, 0.016, 0.06, -0.034, 0.19, 0.02, MAIL);
  g.cyl(0.018, 0.02, 0.045, 6, 0, 0.235, -0.01, 0xb8bec6);
  g.box(0.03, 0.006, 0.004, 0, 0.258, 0.01, 0x1a1a1e);
  g.cone(0.012, 0.05, 4, 0, 0.28, -0.012, o.c2);
  g.box(0.006, 0.07, 0.055, 0.04, 0.14, 0.01, o.c2); g.box(0.007, 0.016, 0.056, 0.0405, 0.17, 0.01, o.c1); g.box(0.007, 0.07, 0.014, 0.0405, 0.14, 0.01, o.c1);
  g.tube([-0.03, 0.18, -0.08], [0.12, 0.215, 0.44], 0.007, o.c2, false, 5);
  g.ball(0.016, -0.0075, 0.185, 0.0, MAIL);
}

/** Robot de combat (face à +z du repère) : jambes d'acier, torse blindé à réacteur, visière lumineuse ; une scie circulaire qui
 * tourne au bras droit, une masse qui frappe au bras gauche */
function robot(f: Fr, kit: ArenaKit, x: number, z: number, ry: number, c1: number, c2: number, eye: number, seed: number) {
  if (bare) return;
  const g = f.sub(x, z, ry), r = f.ry + ry, fx = Math.sin(r), fz = Math.cos(r), ax: V3 = [Math.cos(r), 0, -Math.sin(r)], DK = 0x2a2e38;
  for (const s of [-1, 1]) {
    g.box(0.05, 0.022, 0.08, s * 0.045, 0.02, 0.01, DK);
    g.box(0.04, 0.07, 0.045, s * 0.045, 0.04, 0, c1);
    g.box(0.034, 0.06, 0.04, s * 0.045, 0.11, -0.005, c2);
    g.ball(0.032, s * 0.09, 0.28, 0, c2);
  }
  g.box(0.11, 0.035, 0.06, 0, 0.165, 0, DK);
  g.box(0.14, 0.1, 0.09, 0, 0.2, 0, c1);
  g.box(0.1, 0.05, 0.01, 0, 0.225, 0.046, c2);
  g.ball(0.018, 0, 0.25, 0.05, eye, 'neon');
  g.box(0.06, 0.045, 0.055, 0, 0.3, 0.005, c2);
  g.box(0.05, 0.012, 0.006, 0, 0.318, 0.034, eye, 'neon');
  g.tube([0.02, 0.345, 0], [0.03, 0.39, -0.01], 0.003, DK, false, 3); g.ball(0.008, 0.03, 0.39, -0.01, eye, 'neon');
  // bras droit : la scie
  g.box(0.03, 0.07, 0.03, -0.1, 0.19, 0, DK);
  g.box(0.032, 0.032, 0.09, -0.1, 0.18, 0.05, c1);
  const hub = g.w(-0.13, 0.196, 0.1), saw = kit.turn(hub, ax, 1.5);
  const qy = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...ax));
  const qz = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...ax));
  saw.add(new THREE.CylinderGeometry(0.058, 0.058, 0.006, 10).applyQuaternion(qy), 0, 0, 0, 0xc8d0d8);
  saw.add(new THREE.TorusGeometry(0.062, 0.006, 3, 10).applyQuaternion(qz), 0, 0, 0, 0xff8a3a, 0, 'neon');
  saw.add(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6).applyQuaternion(qy), 0, 0, 0, DK);
  // bras gauche : la masse
  const sw = (kit.swing ?? kit.sway)(g.w(0.1, 0.25, 0), ax, 0.4, 0.9 + 0.2 * seed);
  sw.box(0.03, 0.03, 0.12, fx * 0.06, -0.04, fz * 0.06, DK, r);
  sw.box(0.07, 0.05, 0.05, fx * 0.13, -0.062, fz * 0.13, c2, r);
  sw.box(0.072, 0.01, 0.052, fx * 0.13, -0.042, fz * 0.13, eye, r, 'neon');
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* L'ENSEMBLE                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */
/** Le modèle se dessine sans ses deux combattants (pendant un tournoi, la scène a les siens : voir `render/shows/tourney.ts`) */
let bare = false;

export function arena(p: Parts, age: number, kit: ArenaKit, noFighters = false, v = 0) {
  const a = Math.min(5, Math.max(1, age));
  if (a > 1) { championsModel(p, a, kit, noFighters, v); return; }
  bare = noFighters;
  try { colosseum(new Fr(p, 0, 0, 0, 1), kit); } finally { bare = false; }
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* LE TOURNOI (render/shows/tourney.ts)                                                                                */
/* ------------------------------------------------------------------------------------------------------------------ */
/** Le combat de l'âge : aux poings (pugilat, lutte, boxe), la joute à cheval, les robots */
export type BoutKind = 'fist' | 'joust' | 'robot';

/**
 * Où se tient le combat de l'arène à cet âge (repère du modèle) : le centre (`cz`), la hauteur du sol (`y`, le ring), la
 * demi-largeur de l'aire (`half`), les deux couloirs de la joute (`lanes`, de part et d'autre de la lice), la sorte de combat,
 * les couleurs des deux champions (pour le tableau), et les gradins (anneaux de l'ovale : rayon et hauteur, ou rangées droites)
 */
export function arenaBout(age: number): { kind: BoutKind; cz: number; y: number; half: number; lanes: [number, number]; colors: [number, number] } {
  const a = Math.min(5, Math.max(1, age));
  // chez les Mahina, pas de joute à cheval : les champions luttent au centre de l'arène des champions (`mahina/maquette/arena.ts`)
  if (a === 2 && currentCiv() === 'polynesiens') return { kind: 'fist', cz: -0.08, y: 0.004, half: 0.4, lanes: [0, 0], colors: [0x24466e, 0x8e3a24] };
  if (a === 1) return { kind: 'fist', cz: -0.06, y: 0.004, half: 0.42, lanes: [0, 0], colors: [0x3a6ab8, 0xb8402e] };
  if (a === 2) return { kind: 'joust', cz: -0.08, y: 0, half: 0.72, lanes: [0.06, -0.22], colors: [0x2a4a9a, 0xb8302a] };
  if (a === 3) return { kind: 'fist', cz: -0.22, y: 0.076, half: 0.2, lanes: [0, 0], colors: [0x3a8a4a, 0xc8302a] };
  if (a === 4) return { kind: 'fist', cz: -0.12, y: 0.066, half: 0.18, lanes: [0, 0], colors: [0xd8352e, 0x2a5ab8] };
  return { kind: 'robot', cz: -0.08, y: 0.03, half: 0.34, lanes: [0, 0], colors: [0xd84a2a, 0x2a6ad8] };
}

/**
 * Dessine l'un des deux champions de l'arène à cet âge (0 ou 1, aux couleurs du modèle), à l'origine, face à +z : pugiliste,
 * chevalier en selle, lutteur, boxeur ou robot. Les pièces qui frappent (bras, masse, scie) passent par le kit comme dans le
 * modèle : la scène du tournoi en fait des pièces qu'elle anime elle-même
 */
export function drawChampion(p: Parts, age: number, kit: ArenaKit, side: 0 | 1) {
  const f = new Fr(p, 0, 0, 0, 1, 0), a = Math.min(5, Math.max(1, age));
  if (a <= 4 && currentCiv() === 'polynesiens') { mahinaChampion(f, kit, a, side); return; }
  if (a === 1) {
    const pug: FighterO = { skin: 0xc89870, shorts: 0xf2eee2, glove: 0x6a4228, hair: 0x2a2018 };
    fighter(f, kit, 0, 0, 0, 0, side ? { ...pug, skin: 0xe0b08a, shorts: 0xb8402e, hair: 0x6a4a30 } : { ...pug, shorts: 0x3a6ab8 }, side);
  } else if (a === 2) {
    knight(f, 0, 0, 0, side ? { coat: 0x5a3a28, c1: 0xb8302a, c2: 0xf2ead2 } : { coat: 0xf0ece4, c1: 0x2a4a9a, c2: 0xf2c23a });
  } else if (a === 3) {
    const brawler: FighterO = { skin: 0xe8b894, shorts: 0xf2ead2, legs: 0x2a2a3a, glove: 0xe8b894, hair: 0x3a2618, boots: 0x2a2018 };
    fighter(f, kit, 0, 0, 0, 0, side ? { ...brawler, skin: 0xc89870, shorts: 0xc8302a, legs: 0x4a3a2a, glove: 0xc89870, hair: 0x1a1a1e } : { ...brawler, shorts: 0x3a8a4a }, side);
  } else if (a === 4) {
    fighter(f, kit, 0, 0, 0, 0, side ? { skin: 0xf0c8a4, shorts: 0x2a5ab8, glove: 0x2a5ab8, hair: 0xd8b060, boots: 0x2a2a30 } : { skin: 0xc89870, shorts: 0xd8352e, glove: 0xd8352e, hair: 0x1a1a1e, boots: 0xf4f4f0 }, side);
  } else {
    robot(f, kit, 0, 0, 0, side ? 0x2a6ad8 : 0xd84a2a, side ? 0x3a3a46 : 0xe8ecf0, side ? 0x4ae8ff : 0xffe24a, side);
  }
}
