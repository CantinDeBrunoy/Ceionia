import * as THREE from 'three';
import { Parts } from '../parts';
import { TEAM_A, TEAM_B, TEAM_FLAG_R, team } from '../teamPaint';
import { Fr, P0, P1, P2, P3, P4, P5, dark } from './mahina/kit';
import { PA } from './mahina/pa';

/**
 * Les navires des Mahina (la bible : `docs/civ-polynesiens.md`, section 10), au niveau de détail des bâtiments, sur le modèle
 * d'`asianShips.ts` : la pirogue à balancier de la pêche (va'a), la grande pirogue double à voiles en pince de crabe du
 * commerce et de la guerre (Antiquité, Médiéval), le vapeur à balancier (Industriel), le catamaran à moteur (Moderne), le
 * catamaran à foils et sa voile solaire (Futuriste). Chacun en trois emplois : pêche, commerce, guerre (aux couleurs du
 * blason, sentinelles `TEAM_A`, `TEAM_B`). Proue vers +z, flottaison à y = 0, environ une case de long. Dessinés dans un
 * repère `Fr` : les bâtiments de la vague 4 les posent aussi à quai ou sur la cale (`mahina/vague4.ts`).
 * L'aiguillage par peuple est au plus petit : `freighter` (models.ts), `vesselModel` (seaTraffic.ts), `ourShipModel`
 * (ourShips.ts) et `cargoShip` (cargoShips.ts) demandent ici le navire mahina quand la partie est mahina
 */

type V3 = [number, number, number];
/**
 * L'emploi d'un navire ; `build` : en chantier sur sa cale (ni voile, ni équipage, ni cargaison) ; `ride` : le bateau d'une
 * équipe d'expédition (voiles, sans équipage dessiné ni cargaison : l'équipe y monte, voir `expeditionScenes.ts`)
 */
export type CivUse = 'fish' | 'trade' | 'war' | 'build' | 'ride';
const SKIN = 0x8a5a3c, HAIR = 0x2a221e, ROPE = 0x8a7452, NEON = P5.neon, WHITE = 0xf2efe8;

/** Une perche (espar, cordage, montant) de A à B, dans le repère de F */
export function spar(F: Fr, a: V3, b: V3, r: number, c: number, seg = 4) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  if (L < 1e-4) return;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  F.add(new THREE.CylinderGeometry(r, r, L, seg).translate(0, L / 2, 0).applyQuaternion(q), a[0], a[1], a[2], c);
}

/** Des triangles (sommets dans le repère de F), des deux faces */
function tris(F: Fr, pts: V3[], c: number, glow: false | 'neon' | true = false) {
  const pos: number[] = [];
  for (let i = 0; i + 2 < pts.length; i += 3) { const [a, b, d] = [pts[i], pts[i + 1], pts[i + 2]]; pos.push(...a, ...b, ...d, ...a, ...d, ...b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  F.add(g, 0, 0, 0, c, 0, glow);
}

/** Un marin mahina debout ou assis (pieds en y), tourné de ry : pagne ou chemise, bras, tête, chignon */
export function crew(F: Fr, x: number, y: number, z: number, body: number, ry = 0, sit = false, hold?: 'paddle' | 'spear') {
  const G = F.sub(x, y, z, ry);
  if (sit) G.box(0.022, 0.012, 0.03, 0, 0, 0.006, dark(body, 0.7));
  else G.box(0.018, 0.03, 0.012, 0, 0, 0, SKIN);
  const t = sit ? 0.012 : 0.03;
  G.box(0.026, 0.03, 0.016, 0, t, 0, body);
  for (const s of [-1, 1]) G.box(0.007, 0.026, 0.008, s * 0.017, t + 0.004, 0.004, SKIN);
  G.sphere(0.0105, 0, t + 0.042, 0, SKIN);
  G.sphere(0.007, 0, t + 0.052, -0.004, HAIR);
  if (hold === 'paddle') { spar(G, [0.02, t + 0.05, 0.01], [0.03, t - 0.05, 0.03], 0.0025, P0.postD); G.box(0.012, 0.03, 0.003, 0.031, t - 0.06, 0.032, P0.post); }
  if (hold === 'spear') { spar(G, [0.02, t - 0.02, 0], [0.02, t + 0.11, 0.01], 0.0022, P0.postD); G.add(new THREE.ConeGeometry(0.004, 0.018, 4).translate(0, 0.009, 0), 0.02, t + 0.11, 0.01, P0.basalt); }
}

/** Coque taillée d'une pirogue le long de z, centrée en x : fût, deux pointes, creux sombre, plat-bord, étraves relevées */
function canoeHull(F: Fr, x: number, len: number, r: number, c: number, o: { post?: number; rise?: number } = {}) {
  const mid = len * 0.7, y = 0.012;
  F.add(new THREE.CylinderGeometry(r, r, mid, 7).rotateX(Math.PI / 2).scale(1, 0.78, 1), x, y, 0, c);
  for (const s of [-1, 1]) F.add(new THREE.ConeGeometry(r, len * 0.16, 7).rotateX(s * Math.PI / 2).scale(1, 0.78, 1), x, y, s * (mid / 2 + len * 0.08 - 0.002), c);
  F.box(r * 1.3, 0.004, mid * 0.96, x, y + r * 0.78 - 0.004, 0, dark(c, 0.45));
  for (const s of [-1, 1]) F.box(0.006, 0.01, mid, x + s * r * 0.78, y + r * 0.74 - 0.006, 0, dark(c, 0.7));
  // les bords rapportés (planches cousues), et leurs coutures de fibre
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) F.box(0.003, 0.012, 0.004, x + s * r * 0.8, y + r * 0.6, -mid / 2 + 0.04 + (k * (mid - 0.08)) / 4, P0.sennit);
  if (o.post !== undefined) {
    const rise = o.rise ?? 0.08;
    // l'étrave et l'étambot qui remontent, sculptés, une tête ronde au bout
    for (const s of [-1, 1]) {
      const z0 = s * (mid / 2 + len * 0.1), top: V3 = [x, y + r + rise, s * (mid / 2 + len * 0.17)];
      spar(F, [x, y + r * 0.5, z0], top, 0.007, o.post, 5);
      F.sphere(0.011, top[0], top[1], top[2], dark(o.post, 0.8), 1.1);
      for (let k = 1; k < 3; k++) F.add(new THREE.CircleGeometry(0.004, 5).rotateY(Math.PI / 2), x + 0.0075, y + r * 0.5 + (rise + r * 0.5) * (k / 3), z0 + (top[2] - z0) * (k / 3), P1.nacre);
    }
  }
}

/**
 * Voile en pince de crabe, dans le plan yz du repère (pied en (x, y, z), pinces vers +y) : la toile de pandanus en deux
 * triangles, ses lés plus sombres, les deux vergues qui la bordent. `col` : la natte, ou la couleur du blason
 */
function crabSail(F: Fr, x: number, y: number, z: number, h: number, col: number, o: { rim?: number; lean?: number; band?: number } = {}) {
  const a = h * 0.5, lean = o.lean ?? 1, B: V3 = [x, y, z], A: V3 = [x, y + h, z + a * lean], C: V3 = [x, y + h * 1.04, z - a * 0.32 * lean], M: V3 = [x, y + h * 0.78, z + a * 0.22 * lean];
  tris(F, [B, A, M, B, M, C], col);
  // les lés de la natte : trois bandes plus sombres qui partent du pied
  for (const t of [0.3, 0.55, 0.8]) spar(F, [x + 0.002, y + h * 0.08, z], [x + 0.002, y + h * (0.78 + t * 0.2), z + (A[2] - z) * t * 0.9 - (1 - t) * a * 0.2 * lean], 0.0018, o.band ?? dark(col < 0 ? P2.sail : col, 0.8), 3);
  const rim = o.rim ?? PA.redD;
  spar(F, B, A, 0.0045, rim);
  spar(F, B, C, 0.0045, rim);
}

/** Tresse de tapa qui flotte en haut d'un mât (fanion), le long de -z */
function streamer(F: Fr, x: number, y: number, z: number, c: number, len = 0.08) {
  for (let k = 0; k < 3; k++) F.box(0.003, 0.012 - k * 0.003, len / 3, x, y - k * 0.003, z - len / 6 - (k * len) / 3, k % 2 ? P0.tapa : c, 0, false, -0.08 * k);
}

/** Paniers, régimes de bananes, noix de coco, nattes roulées et ballots de tapa : la cargaison d'une pirogue */
function goods(F: Fr, x: number, y: number, z: number, n: number, seed: number) {
  for (let k = 0; k < n; k++) {
    const t = (k * 7 + seed) % 5, u = x + ((k % 3) - 1) * 0.04, w = z + Math.floor(k / 3) * 0.045;
    if (t === 0) { F.cyl(0.018, 0.014, 0.024, 6, u, y, w, P1.mat); F.sphere(0.012, u, y + 0.026, w, 0x6a8a3a); }
    else if (t === 1) for (let i = 0; i < 3; i++) F.sphere(0.011, u + (i - 1) * 0.012, y + 0.01, w, 0x6a4a2a);
    else if (t === 2) F.add(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 6).rotateZ(Math.PI / 2), u, y + 0.011, w, P1.mat);
    else if (t === 3) { F.box(0.04, 0.022, 0.03, u, y, w, P0.tapa); F.box(0.042, 0.004, 0.032, u, y + 0.012, w, P0.tapaBrown); }
    else F.sphere(0.016, u, y + 0.012, w, 0xc8b048, 0.8);
  }
}

/** Le pavillon du village au bout d'une hampe (y, z du haut), la hampe du côté de +z */
function flag(F: Fr, y: number, z: number, w = 0.09) { F.box(0.004, w * 0.62, w, 0, y - w * 0.62, z - w / 2, TEAM_FLAG_R); }

/** Un feu de bord : sa boîte et sa lumière (rouge à bâbord, vert à tribord, blanc) */
function navLamp(F: Fr, x: number, y: number, z: number, c: number) { F.box(0.012, 0.01, 0.012, x, y, z, 0x2a2a2c); F.box(0.009, 0.009, 0.009, x, y + 0.007, z, c, 0, 'neon'); }

// ---------- La pirogue à balancier (pêche) ----------

/** Pirogue à balancier : coque, flotteur (ama) et ses deux bras liés, voile en pince de crabe, pêcheurs, filet et nasse */
export function outrigger(F: Fr, use: CivUse = 'fish') {
  const len = 0.78, hullC = P0.post;
  canoeHull(F, 0, len, 0.042, hullC, { post: PA.red, rise: 0.05 });
  // le flotteur, ses bras (iato) et leurs piquets, les ligatures noires et rouges
  const ax = 0.21;
  F.add(new THREE.CylinderGeometry(0.016, 0.016, len * 0.52, 6).rotateX(Math.PI / 2), ax, 0.008, 0, P0.bamboo);
  for (const s of [-1, 1]) F.add(new THREE.ConeGeometry(0.016, 0.06, 6).rotateX(s * Math.PI / 2), ax, 0.008, s * (len * 0.26 + 0.029), P0.bamboo);
  for (const z of [-0.13, 0.13]) {
    spar(F, [-0.04, 0.052, z], [ax + 0.02, 0.062, z], 0.006, P0.post);
    spar(F, [ax - 0.005, 0.016, z - 0.012], [ax - 0.005, 0.06, z], 0.003, P0.postD);
    spar(F, [ax - 0.005, 0.016, z + 0.012], [ax - 0.005, 0.06, z], 0.003, P0.postD);
    for (const dx of [0, 0.06, 0.12]) F.cyl(0.008, 0.008, 0.008, 5, dx, 0.052, z, dx % 0.12 ? P2.lashRed : P2.lashBlack);
  }
  // la plate-forme de lattes entre la coque et le flotteur
  for (let k = 0; k < 4; k++) F.box(0.12, 0.004, 0.016, 0.08, 0.062, -0.05 + k * 0.034, P0.bamboo);
  // le mât, la voile, ses haubans
  crabSail(F, 0, 0.05, 0.08, 0.34, P2.sail, { lean: 0.9 });
  spar(F, [0, 0.38, 0.14], [0, 0.06, 0.32], 0.0012, ROPE, 3);
  spar(F, [0, 0.38, 0.14], [ax, 0.06, 0.1], 0.0012, ROPE, 3);
  streamer(F, 0, 0.4, 0.27, P0.tapaBrown, 0.06);
  // les pêcheurs : l'un pagaie à l'arrière, l'autre lance le filet ou tient la ligne ; la pagaie de gouverne
  crew(F, 0, 0.04, -0.2, P0.tapaBrown, 0, true, 'paddle');
  crew(F, 0, 0.044, 0.2, P1.ochre, 0.3, false, use === 'war' ? 'spear' : undefined);
  spar(F, [0.012, 0.06, -0.26], [0.03, -0.04, -0.4], 0.003, P0.postD);
  F.box(0.004, 0.04, 0.016, 0.032, -0.05, -0.41, P0.post);
  // le filet roulé, la nasse d'osier, les poissons du jour, la ligne qui pend
  F.add(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 6).rotateX(Math.PI / 2), 0, 0.054, -0.04, 0x8a7a5a);
  F.cyl(0.016, 0.02, 0.03, 6, 0.08, 0.066, 0.02, P0.bamboo); F.cyl(0.006, 0.016, 0.008, 6, 0.08, 0.096, 0.02, dark(P0.bamboo, 0.8));
  for (let k = 0; k < 3; k++) F.add(new THREE.ConeGeometry(0.008, 0.035, 4).rotateZ(Math.PI / 2), 0.07 + k * 0.02, 0.07, -0.05, k % 2 ? 0x8a9aa4 : 0xb8c4cc);
  spar(F, [-0.01, 0.09, 0.23], [-0.08, 0.16, 0.38], 0.002, P0.postD, 3);
  spar(F, [-0.08, 0.16, 0.38], [-0.09, -0.02, 0.4], 0.0008, 0xd8d0c0, 3);
}

// ---------- La grande pirogue double (commerce, guerre) ----------

/** Grande pirogue double : deux coques, le pont lié, l'abri de palmes, deux voiles en pince de crabe, la rame de gouverne */
export function doubleHull(F: Fr, use: CivUse = 'trade'): V3[] {
  const len = 0.98, gap = 0.13, war = use === 'war', build = use === 'build';
  for (const s of [-1, 1]) canoeHull(F, s * gap, len, 0.05, war ? 0x6a5040 : P0.post, { post: PA.red, rise: 0.1 });
  // le pont : traverses liées (ligatures noires et rouges), plancher, garde-corps de perches
  const dy = 0.064;
  for (let k = 0; k < 7; k++) {
    const z = -0.3 + k * 0.1;
    spar(F, [-gap - 0.04, dy, z], [gap + 0.04, dy, z], 0.007, P0.postD);
    for (const s of [-1, 1]) F.cyl(0.01, 0.01, 0.01, 4, s * gap, dy - 0.004, z, k % 2 ? P2.lashRed : P2.lashBlack);
  }
  F.box(gap * 2 - 0.02, 0.008, 0.62, 0, dy + 0.004, 0, P1.carvedD);
  for (let k = 0; k < 9; k++) F.box(gap * 2 - 0.03, 0.002, 0.004, 0, dy + 0.012, -0.29 + k * 0.073, dark(P1.carvedD, 0.8));
  for (const s of [-1, 1]) {
    spar(F, [s * (gap + 0.02), dy + 0.045, -0.3], [s * (gap + 0.02), dy + 0.045, 0.3], 0.003, P0.bamboo);
    for (let k = 0; k < 5; k++) spar(F, [s * (gap + 0.02), dy + 0.01, -0.28 + k * 0.14], [s * (gap + 0.02), dy + 0.045, -0.28 + k * 0.14], 0.0025, P0.postD, 3);
  }
  // l'abri de palmes au milieu du pont : toit arrondi sur quatre poteaux (pas sur le bateau d'une équipe : elle s'y tient debout ;
  // à sa place, les nattes roulées et les gourdes du voyage, contre la poupe)
  const hz = -0.12;
  if (use !== 'ride') {
    for (const [a, b] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]]) F.cyl(0.004, 0.004, 0.06, 4, a, dy + 0.012, hz + b, P0.postD);
    F.add(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 7, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.6, 1), 0, dy + 0.07, hz, war ? P0.thatchD : P0.thatch);
    for (const s of [-1, 1]) F.add(new THREE.CylinderGeometry(0.076, 0.076, 0.008, 7, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.6, 1), 0, dy + 0.07, hz + s * 0.08, dark(P0.thatch, 0.75));
    F.box(0.1, 0.03, 0.12, 0, dy + 0.012, hz, P1.mat);
  } else {
    for (const s of [-1, 1]) F.add(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6).rotateZ(Math.PI / 2), 0, dy + 0.024, -0.27 + s * 0.026, s > 0 ? P1.mat : P0.tapa);
    for (const x of [-0.08, 0.08]) F.sphere(0.014, x, dy + 0.024, -0.27, P0.bamboo, 0.9);
  }
  // deux mâts et leurs voiles (le blason à la guerre, la natte au commerce), les haubans, les fanions de tapa
  const sails: [number, number][] = [[0.14, 0.5], [-0.26, 0.4]];
  for (const [z, h] of build ? [] : sails) {
    crabSail(F, 0, dy + 0.01, z, h, war ? TEAM_A : P2.sail, war ? { rim: team(TEAM_B, 0.8), band: team(TEAM_A, 0.8) } : {});
    for (const s of [-1, 1]) spar(F, [0, dy + h * 0.9, z], [s * (gap + 0.03), dy + 0.01, z - 0.04], 0.0012, ROPE, 3);
    streamer(F, 0, dy + h * 1.06, z - 0.17, war ? TEAM_B : P0.tapaBrown, 0.07);
  }
  if (war) flag(F, dy + 0.62, 0.13);
  // la grande rame de gouverne à la poupe, son appui
  spar(F, [0.05, dy + 0.06, -0.36], [0.09, -0.06, -0.58], 0.005, P0.postD);
  F.box(0.006, 0.07, 0.03, 0.095, -0.09, -0.6, P0.post);
  // l'équipage : le barreur, deux à la voile, les autres assis ; la cargaison, ou les guerriers, lances et massues
  const muzzles: V3[] = [];
  if (build || use === 'ride') return muzzles;
  crew(F, 0.04, dy + 0.012, -0.32, P2.lashRed, Math.PI * 0.1);
  crew(F, -0.05, dy + 0.012, 0.2, war ? team(TEAM_A, 0.9) : P1.ochre, 0.4);
  crew(F, 0.06, dy + 0.012, 0.05, war ? team(TEAM_B, 0.9) : P0.tapa, -0.5, true);
  if (war) {
    for (const [x, z] of [[-0.08, 0.02], [0.08, 0.26], [-0.08, -0.24], [0.08, -0.06]] as [number, number][]) { crew(F, x, dy + 0.012, z, k2(x, z), x > 0 ? -1.2 : 1.2, false, 'spear'); muzzles.push([x * 2.4, dy + 0.08, z]); }
    // les massues et les frondes rangées, la conque d'appel
    for (let k = 0; k < 3; k++) F.box(0.006, 0.006, 0.07, 0.02 + k * 0.012, dy + 0.014, 0.33, P1.carvedD, 0.2);
    F.add(new THREE.ConeGeometry(0.012, 0.035, 5).rotateZ(Math.PI / 2), -0.03, dy + 0.02, 0.33, 0xf0e0d0);
  } else {
    goods(F, -0.03, dy + 0.012, 0.22, 6, 3);
    goods(F, 0.03, dy + 0.012, -0.34, 3, 1);
    crew(F, -0.06, dy + 0.012, -0.02, P1.nightBlue, 1.2, true);
  }
  // les cochons et les poules du voyage, en cage d'osier
  F.box(0.05, 0.03, 0.04, -0.07, dy + 0.012, -0.32, P0.bamboo);
  F.sphere(0.012, -0.07, dy + 0.026, -0.32, 0x5a3e34, 0.8);
  return muzzles;
}
const k2 = (x: number, z: number) => (Math.round(x * 50 + z * 30) % 2 ? team(TEAM_A, 0.9) : P2.lashRed);

// ---------- La pirogue double de guerre des expéditions ----------

/** Plumes rouges et jaunes des guerriers */
const PLUME_R = 0xb8302a, PLUME_Y = 0xf0c040;

/** Un guerrier debout (pieds en y), sa crête de plumes sur la tête, sa lance dressée */
function warrior(F: Fr, x: number, y: number, z: number, body: number, ry: number) {
  crew(F, x, y, z, body, ry, false, 'spear');
  const G = F.sub(x, y, z, ry);
  G.box(0.004, 0.014, 0.022, 0, 0.085, -0.002, PLUME_R);
  G.box(0.005, 0.005, 0.024, 0, 0.098, -0.002, PLUME_Y);
}

/** L'étambot sculpté de la guerre : haute volute ajourée qui monte à la poupe, ses cercles de nacre, ses touffes de plumes */
function sternSpire(F: Fr, x: number, z: number, h: number) {
  const base: V3 = [x, 0.03, z], top: V3 = [x, 0.03 + h, z - h * 0.32];
  spar(F, base, top, 0.008, P1.carved, 5);
  spar(F, [x, 0.03 + h * 0.3, z - h * 0.09], [x, 0.03 + h * 0.85, z - h * 0.2], 0.004, PA.red, 4);
  for (let k = 1; k < 5; k++) F.add(new THREE.CircleGeometry(0.005, 5).rotateY(Math.PI / 2), x + 0.009, 0.03 + h * (k / 5.2), z - h * 0.32 * (k / 5.2), P1.nacre);
  for (const [t, c] of [[0.5, PLUME_R], [0.75, PLUME_Y], [1, PLUME_R]] as [number, number][]) F.box(0.006, 0.02, 0.012, x, 0.03 + h * t, z - h * 0.32 * t - 0.012, c, 0, false, 0.4);
}

/**
 * La pirogue double de guerre (pahi tama'i), à la place de la galère européenne dans une partie mahina : les expéditions armées
 * (le kraken, le mégalodon, le portail) et la traversée des recrues vers l'île du portail. Le repère et la taille de la galère
 * (`BOAT_MAKE.galley` d'`expeditionScenes.ts`) : environ 0,7 de long, pont à y = 0,05 où l'équipe se tient, entre x ±0,08 et z
 * ±0,22. Deux coques aux étraves hautes et sculptées, l'étambot en volute à plumes, le pont lié, une voile en pince de crabe
 * aux couleurs du blason (deux, plus la case de pont à la poupe, au Médiéval : `big`), le pavillon au mât, les pagayeurs assis
 * sur les coques, deux guerriers à crête de plumes et à lance à la proue, le tambour de guerre et la conque
 */
export function warCanoe(F: Fr, big = false) {
  const len = big ? 0.8 : 0.7, gap = 0.072, r = 0.036, dy = 0.042, z0 = big ? -0.29 : -0.24, z1 = 0.24;
  for (const s of [-1, 1]) {
    canoeHull(F, s * gap, len, r, 0x6a5040, { post: P1.carved, rise: 0.12 });
    // la tête sculptée de l'étrave : le visage du tiki, ses yeux de nacre, la langue tirée vers l'ennemi
    const bz = len * 0.5 - 0.004, by = 0.012 + r + 0.12 - 0.03;
    F.box(0.02, 0.026, 0.016, s * gap, by, bz, P1.carvedD);
    for (const e of [-1, 1]) F.add(new THREE.CircleGeometry(0.004, 5), s * gap + e * 0.005, by + 0.018, bz + 0.0085, P1.nacre);
    F.box(0.006, 0.008, 0.004, s * gap, by + 0.002, bz + 0.009, PA.red);
    sternSpire(F, s * gap, -len * 0.48, big ? 0.2 : 0.17);
    // la frise peinte le long des coques : triangles rouges et noirs
    for (let k = 0; k < 6; k++) F.box(0.003, 0.012, 0.03, s * (gap + r * 0.82), 0.026, -0.2 + k * 0.08, k % 2 ? P2.lashBlack : PA.red, 0, false, s * 0.5);
  }
  // la guirlande de plumes tendue entre les deux étambots
  const gz = -len * 0.48 - 0.04, gy = 0.03 + (big ? 0.2 : 0.17) * 0.62;
  spar(F, [-gap, gy, gz], [gap, gy, gz], 0.0012, ROPE, 3);
  for (let k = 0; k < 5; k++) F.box(0.008, 0.016, 0.004, -gap + 0.024 + k * ((gap * 2 - 0.048) / 4), gy - 0.012, gz, k % 2 ? PLUME_Y : PLUME_R);
  // le pont : traverses liées, plancher, garde-corps de perches
  for (let k = 0; k < 6; k++) {
    const z = z0 + 0.02 + (k * (z1 - z0 - 0.04)) / 5;
    spar(F, [-gap - 0.03, dy, z], [gap + 0.03, dy, z], 0.006, P0.postD);
    for (const s of [-1, 1]) F.cyl(0.008, 0.008, 0.008, 4, s * gap, dy - 0.004, z, k % 2 ? P2.lashRed : P2.lashBlack);
  }
  F.box(gap * 2 + 0.02, 0.006, z1 - z0, 0, dy + 0.002, (z0 + z1) / 2, P1.carvedD);
  for (let k = 0; k < 8; k++) F.box(gap * 2 + 0.01, 0.002, 0.003, 0, dy + 0.008, z0 + 0.03 + (k * (z1 - z0 - 0.06)) / 7, dark(P1.carvedD, 0.8));
  for (const s of [-1, 1]) spar(F, [s * (gap + 0.016), dy + 0.035, z0 + 0.02], [s * (gap + 0.016), dy + 0.035, z1 - 0.02], 0.0025, P0.bamboo, 3);
  // la ou les voiles en pince de crabe, au blason ; les haubans, les fanions, le pavillon du village au grand mât
  const sails: [number, number][] = big ? [[0.08, 0.42], [-0.17, 0.32]] : [[0.04, 0.4]];
  for (const [z, h] of sails) {
    crabSail(F, 0, dy + 0.008, z, h, TEAM_A, { rim: team(TEAM_B, 0.8), band: team(TEAM_A, 0.8) });
    for (const s of [-1, 1]) spar(F, [0, dy + h * 0.9, z], [s * (gap + 0.02), dy + 0.006, z - 0.05], 0.0011, ROPE, 3);
    // le fanion au bout de la vergue arrière
    streamer(F, 0, dy + 0.008 + h * 1.04, z - h * 0.16, TEAM_B, 0.07);
  }
  // le pavillon du village, sur une hampe au bout de la vergue avant de la grande voile
  const [fz, fh] = sails[0], tip: V3 = [0, dy + 0.008 + fh, fz + fh * 0.5];
  spar(F, tip, [0, tip[1] + 0.07, tip[2] + 0.01], 0.002, P0.postD, 3);
  flag(F, tip[1] + 0.07, tip[2] + 0.01, 0.07);
  // la case de pont du Médiéval, à la poupe : toit de chaume arrondi sur ses poteaux sculptés, les nattes du chef
  if (big) {
    const hz = -0.25;
    for (const [a, b] of [[-0.05, -0.03], [0.05, -0.03], [-0.05, 0.03], [0.05, 0.03]]) F.cyl(0.004, 0.004, 0.06, 4, a, dy + 0.008, hz + b, P1.carved);
    F.add(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 7, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.6, 1), 0, dy + 0.066, hz, P0.thatchD);
    for (const s of [-1, 1]) F.add(new THREE.CylinderGeometry(0.066, 0.066, 0.006, 7, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.6, 1), 0, dy + 0.066, hz + s * 0.04, PA.red);
    F.box(0.09, 0.012, 0.06, 0, dy + 0.008, hz, P1.mat);
  }
  // la grande pagaie de gouverne
  spar(F, [0.04, dy + 0.05, z0 - 0.02], [0.08, -0.05, z0 - 0.2], 0.004, P0.postD);
  F.box(0.005, 0.06, 0.024, 0.084, -0.08, z0 - 0.22, P0.post);
  // les pagayeurs assis sur les coques, pagaie à l'eau, de chaque bord
  const rows = big ? [-0.18, -0.08, 0.02, 0.12] : [-0.14, -0.04, 0.06, 0.15];
  for (const s of [-1, 1]) rows.forEach((z, k) => crew(F, s * (gap + 0.012), dy - 0.006, z, k % 2 ? team(TEAM_A, 0.9) : P2.lashRed, s > 0 ? Math.PI : 0, true, 'paddle'));
  // à la proue : deux guerriers à crête de plumes, lance dressée ; le tambour de guerre, la conque, les massues rangées
  for (const s of [-1, 1]) warrior(F, s * 0.04, dy + 0.008, z1 - 0.03, s > 0 ? team(TEAM_B, 0.9) : team(TEAM_A, 0.9), s * 0.3);
  F.cyl(0.016, 0.013, 0.04, 6, 0, dy + 0.008, z1 - 0.07, P1.carved); F.cyl(0.017, 0.017, 0.004, 6, 0, dy + 0.048, z1 - 0.07, P0.tapa);
  F.add(new THREE.ConeGeometry(0.009, 0.03, 5).rotateZ(Math.PI / 2), 0.03, dy + 0.014, z1 - 0.08, 0xf0e0d0);
  for (let k = 0; k < 3; k++) F.box(0.005, 0.005, 0.06, -0.05 + k * 0.01, dy + 0.009, z0 + 0.06, P1.carvedD, 0.15);
  // le faisceau de lances de rechange, liées contre le garde-corps, pointes de basalte vers la proue
  for (let k = 0; k < 4; k++) {
    const x = gap + 0.006, y = dy + 0.03 + (k % 2) * 0.006, z = -0.02 + k * 0.004;
    spar(F, [x, y, z - 0.12], [x, y + 0.01, z + 0.12], 0.0018, P0.postD, 3);
    F.add(new THREE.ConeGeometry(0.003, 0.014, 4).rotateX(Math.PI / 2), x, y + 0.01, z + 0.127, P0.basalt);
  }
}

// ---------- Le vapeur à balancier (Industriel) ----------

/**
 * Vapeur à balancier : coque de bois peinte, grand flotteur sur ses bras de fer, rouf de chaux au toit de tôle arrondi,
 * cheminée cerclée, voile d'appoint ferlée. Renvoie la bouche de sa cheminée
 */
export function steamOutrigger(F: Fr, use: CivUse = 'trade'): { funnel: V3; muzzles: V3[] } {
  const war = use === 'war', L = 0.86, B = 0.12, hullC = war ? 0x2e3236 : use === 'fish' ? P3.paintGreen : P3.paintBlue;
  // la coque : flancs, carène plus étroite, étrave en coin, poupe ronde, ligne de flottaison, plat-bord
  F.box(B, 0.09, L, 0, -0.035, 0, hullC);
  F.box(B * 0.66, 0.05, L * 0.94, 0, -0.07, 0, dark(hullC, 0.8));
  F.add(new THREE.ConeGeometry(B * 0.71, 0.16, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(1, 0.75, 1), 0, 0.01, L / 2 + 0.07, hullC);
  F.add(new THREE.CylinderGeometry(B / 2, B / 2 * 0.8, 0.09, 8, 1, false, Math.PI / 2, Math.PI), 0, -0.035, -L / 2, hullC);
  F.box(B * 1.02, 0.014, L, 0, -0.02, 0, war ? TEAM_A : P3.paintRust);
  F.box(B * 0.96, 0.01, L + 0.05, 0, 0.055, 0, P0.post);
  for (const s of [-1, 1]) F.box(0.006, 0.02, L, s * B * 0.5, 0.06, 0, war ? 0x1e2024 : P3.lime);
  // le flotteur et ses deux bras de fer, comme la pirogue de toujours
  const ax = 0.26;
  F.add(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 7).rotateX(Math.PI / 2), ax, 0.005, -0.02, war ? 0x3a3e44 : P3.lime);
  for (const s of [-1, 1]) F.add(new THREE.ConeGeometry(0.022, 0.07, 7).rotateX(s * Math.PI / 2), ax, 0.005, -0.02 + s * 0.285, war ? 0x3a3e44 : P3.lime);
  for (const z of [-0.18, 0.14]) { spar(F, [0.04, 0.07, z], [ax, 0.07, z], 0.007, P3.iron); spar(F, [ax, 0.02, z], [ax, 0.07, z], 0.005, P3.iron); spar(F, [0.12, 0.07, z], [ax, 0.025, z], 0.003, P3.iron); }
  // le rouf de chaux, ses hublots éclairés, son toit de tôle arrondi peint, la timonerie vitrée devant
  const rz = -0.12;
  F.box(0.09, 0.07, 0.24, 0, 0.065, rz, war ? 0x4a4e54 : P3.lime);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) F.add(new THREE.CircleGeometry(0.007, 6).rotateY(s * Math.PI / 2), s * 0.0455, 0.1, rz - 0.09 + k * 0.06, P3.win, 0, true);
  F.add(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 8, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.4, 1), 0, 0.135, rz, war ? 0x2e3236 : P3.paintRust);
  for (let k = 0; k < 5; k++) F.add(new THREE.CylinderGeometry(0.0605, 0.0605, 0.004, 8, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.4, 1), 0, 0.135, rz - 0.1 + k * 0.05, dark(war ? 0x2e3236 : P3.paintRust, 0.8));
  F.box(0.08, 0.06, 0.06, 0, 0.065, 0.06, war ? 0x4a4e54 : P0.post);
  F.box(0.082, 0.02, 0.062, 0, 0.1, 0.06, P3.win, 0, true);
  F.box(0.09, 0.008, 0.07, 0, 0.125, 0.06, war ? 0x2e3236 : P3.paintGreen);
  // la frise de tapa peinte sous la passerelle
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) F.add(new THREE.CircleGeometry(0.006, 3).rotateY(s * Math.PI / 2).rotateX(k % 2 ? 0 : Math.PI), s * 0.046, 0.075, rz - 0.1 + k * 0.05, k % 2 ? P0.tapaBrown : P0.tapaBlack);
  // la cheminée cerclée, sa bouche ; le mât de misaine et la voile d'appoint ferlée sur sa vergue
  const fz = -0.04;
  F.cyl(0.022, 0.024, 0.2, 8, 0, 0.12, fz, war ? 0x1e2024 : P2.lashBlack);
  F.cyl(0.0235, 0.0235, 0.03, 8, 0, 0.26, fz, war ? TEAM_B : P3.paintRust);
  F.cyl(0.026, 0.023, 0.012, 8, 0, 0.32, fz, 0x1e1c1a);
  spar(F, [0, 0.06, 0.24], [0, 0.44, 0.24], 0.006, P0.postD);
  spar(F, [0, 0.16, 0.24], [0, 0.4, 0.34], 0.004, PA.redD);
  F.add(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 5).rotateX(Math.PI / 2).rotateX(-0.42), 0, 0.28, 0.29, P2.sail);
  spar(F, [0, 0.44, 0.24], [0, 0.07, 0.48], 0.0012, ROPE, 3);
  spar(F, [0, 0.44, 0.24], [0, 0.33, fz], 0.0012, ROPE, 3);
  spar(F, [0, 0.33, fz], [0, 0.07, -0.42], 0.0012, ROPE, 3);
  // les feux, le pavillon à la poupe, la cloche
  navLamp(F, B / 2, 0.08, 0.06, 0xff3a2a); navLamp(F, -B / 2, 0.08, 0.06, 0x3aff7a); navLamp(F, 0, 0.44, 0.24, 0xfff4d8);
  spar(F, [0, 0.06, -0.42], [0, 0.2, -0.44], 0.003, P0.postD);
  flag(F, 0.2, -0.44, 0.07);
  F.cyl(0.008, 0.01, 0.014, 6, 0.02, 0.145, 0.06, 0xc8a040);
  const muzzles: V3[] = [];
  if (war) {
    // deux canons sur affût, à l'avant et à l'arrière, leurs pare-éclats aux couleurs ; plaques de blindage rivetées
    for (const z of [0.3, -0.34]) {
      F.cyl(0.03, 0.034, 0.02, 8, 0, 0.06, z, 0x3a3e44);
      F.box(0.05, 0.03, 0.012, 0, 0.08, z + Math.sign(z) * 0.02, TEAM_A);
      F.add(new THREE.CylinderGeometry(0.008, 0.01, 0.1, 6).rotateX(Math.PI / 2), 0, 0.095, z + Math.sign(z) * 0.06, 0x1e2024);
      muzzles.push([0, 0.095, z + Math.sign(z) * 0.11]);
    }
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) F.box(0.004, 0.04, 0.09, s * B * 0.505, -0.01, -0.32 + k * 0.1, dark(0x2e3236, 0.85 + (k % 2) * 0.1));
    crew(F, 0.03, 0.06, 0.24, team(TEAM_A, 0.9)); crew(F, -0.03, 0.06, -0.28, team(TEAM_A, 0.9), Math.PI);
  } else if (use === 'fish') {
    // les filets sur leur tangon, les paniers de poissons
    spar(F, [0, 0.12, 0.2], [0.2, 0.2, 0.2], 0.004, P0.postD);
    for (let k = 0; k < 4; k++) F.box(0.003, 0.12, 0.03, 0.06 + k * 0.04, 0.06, 0.2, 0x7a6a4a, 0, false, (k - 1.5) * 0.06);
    for (const z of [0.3, 0.36]) F.cyl(0.018, 0.015, 0.025, 6, 0.02, 0.06, z, P0.bamboo);
  } else if (use === 'trade') {
    // les sacs de coprah et les régimes sur le pont avant, le canot sur le rouf
    for (let k = 0; k < 6; k++) F.add(new THREE.IcosahedronGeometry(0.02, 0).scale(1.3, 0.7, 1), (k % 2 ? 0.02 : -0.02), 0.07 + Math.floor(k / 4) * 0.02, 0.28 + (k % 3) * 0.035, P3.copra);
    F.add(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI), 0, 0.175, rz, P0.post);
  }
  if (use !== 'build') { crew(F, 0.03, 0.06, 0.12, P3.paintBlue, 0.3); crew(F, -0.03, 0.06, -0.3, 0xd8786c, -2.6); }
  return { funnel: [0, 0.34, fz], muzzles };
}

// ---------- Le catamaran à moteur (Moderne) ----------

/** Catamaran à moteur : deux coques blanches à bande de tapa, pont, cabine vitrée, poste de pilotage, mât radar, panneaux */
export function motorCat(F: Fr, use: CivUse = 'trade'): { funnel: V3 | null; muzzles: V3[] } {
  const war = use === 'war', L = 0.92, gap = 0.12, hullC = war ? 0x6e7a86 : WHITE, accent = war ? TEAM_A : P1.nightBlue;
  for (const s of [-1, 1]) {
    const x = s * gap;
    F.box(0.07, 0.09, L * 0.8, x, -0.05, -0.02, hullC);
    F.add(new THREE.ConeGeometry(0.05, 0.2, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(0.7, 0.9, 1), x, -0.005, L * 0.38 + 0.08, hullC);
    F.box(0.072, 0.012, L * 0.8, x, -0.02, -0.02, accent);
    // la frise de tapa le long des coques (dents brunes et noires sur crème)
    F.box(0.073, 0.014, L * 0.5, x, 0.012, 0.02, P0.tapa);
    for (let k = 0; k < 9; k++) F.add(new THREE.CircleGeometry(0.007, 3).rotateY(s * Math.PI / 2).rotateX(k % 2 ? 0 : Math.PI), x + s * 0.0368, 0.019, -0.2 + k * 0.05, k % 2 ? P0.tapaBrown : P0.tapaBlack);
    // les moteurs à la poupe
    F.box(0.03, 0.05, 0.03, x, 0.0, -L * 0.42 - 0.03, 0x2a2c30);
    F.box(0.012, 0.06, 0.012, x, -0.06, -L * 0.42 - 0.03, 0x2a2c30);
  }
  // le pont, ses filières, la cabine vitrée bleu de nuit, le poste de pilotage et son toit
  F.box(gap * 2 + 0.08, 0.014, 0.6, 0, 0.04, -0.06, war ? 0x5a646e : P4.glulam);
  for (let k = 0; k < 8; k++) F.box(gap * 2 + 0.06, 0.002, 0.004, 0, 0.055, -0.32 + k * 0.07, dark(war ? 0x5a646e : P4.glulam, 0.85));
  for (const s of [-1, 1]) { spar(F, [s * (gap + 0.03), 0.09, -0.34], [s * (gap + 0.03), 0.09, 0.22], 0.002, P4.steel, 3); for (let k = 0; k < 5; k++) spar(F, [s * (gap + 0.03), 0.054, -0.34 + k * 0.14], [s * (gap + 0.03), 0.09, -0.34 + k * 0.14], 0.002, P4.steel, 3); }
  F.box(0.2, 0.08, 0.26, 0, 0.054, -0.12, war ? 0x7e8a96 : WHITE);
  for (const s of [-1, 1]) F.box(0.004, 0.035, 0.22, s * 0.1, 0.085, -0.12, P4.glass, 0, true);
  F.box(0.18, 0.035, 0.004, 0, 0.085, 0.012, P4.glass, 0, true);
  F.box(0.22, 0.01, 0.3, 0, 0.134, -0.12, war ? 0x5a646e : P4.glulam);
  // le pont supérieur : pilote et son pare-brise, ou panneaux solaires
  if (war) {
    F.box(0.12, 0.05, 0.1, 0, 0.144, -0.08, 0x7e8a96);
    F.box(0.11, 0.02, 0.004, 0, 0.17, -0.029, P4.glass, 0, true);
  } else {
    F.box(0.14, 0.004, 0.18, 0, 0.145, -0.16, P4.solar);
    for (let k = 0; k < 3; k++) F.box(0.002, 0.005, 0.18, -0.045 + k * 0.045, 0.146, -0.16, 0x8a96a8);
    F.box(0.06, 0.03, 0.004, 0, 0.144, -0.03, P4.glass);
  }
  // le mât radar, l'antenne, les feux, le pavillon
  F.cyl(0.004, 0.006, 0.18, 5, 0, 0.144, -0.2, P4.steel);
  F.box(0.08, 0.008, 0.016, 0, 0.29, -0.2, war ? 0x3a3e44 : P1.nightBlue);
  F.sphere(0.01, 0, 0.33, -0.2, 0xff3a2a);
  navLamp(F, gap + 0.03, 0.054, 0.2, 0xff3a2a); navLamp(F, -gap - 0.03, 0.054, 0.2, 0x3aff7a);
  flag(F, 0.25, -0.38, 0.07); spar(F, [0, 0.05, -0.38], [0, 0.25, -0.38], 0.002, P4.steel, 3);
  const muzzles: V3[] = [];
  if (war) {
    // la tourelle à l'avant, le tube, le numéro de coque, les deux lance-missiles, la vedette à la poupe
    F.cyl(0.04, 0.045, 0.03, 8, 0, 0.054, 0.18, 0x6e7a86);
    F.box(0.05, 0.025, 0.05, 0, 0.084, 0.18, 0x5a646e);
    F.add(new THREE.CylinderGeometry(0.006, 0.007, 0.12, 6).rotateX(Math.PI / 2), 0, 0.1, 0.25, 0x2a2c30);
    muzzles.push([0, 0.1, 0.32]);
    for (const s of [-1, 1]) { F.box(0.04, 0.03, 0.08, s * 0.1, 0.054, -0.3, 0x5a646e); muzzles.push([s * 0.1, 0.09, -0.25]); }
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) F.box(0.003, 0.03, 0.02, s * (gap + 0.0365), -0.02, 0.18 + k * 0.03, 0xf2f2f2);
    crew(F, 0.04, 0.054, 0.08, team(TEAM_A, 0.8)); crew(F, -0.05, 0.054, -0.28, team(TEAM_A, 0.8), Math.PI);
  } else if (use === 'fish') {
    // les cannes en éventail à la poupe, les glacières, le treuil du filet
    for (let k = 0; k < 4; k++) spar(F, [-0.1 + k * 0.066, 0.054, -0.3], [-0.16 + k * 0.106, 0.3, -0.44], 0.0018, 0x2a2826, 3);
    for (const x of [-0.06, 0.06]) F.box(0.05, 0.03, 0.04, x, 0.054, 0.12, 0xe8e4dc);
    F.add(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 7).rotateZ(Math.PI / 2), 0, 0.074, -0.3, 0x3a5a3e);
  } else {
    // les caisses de la cargaison et leur bâche, le canot pneumatique
    for (let k = 0; k < 4; k++) F.box(0.06, 0.04, 0.05, (k % 2 ? 0.05 : -0.05), 0.054, 0.12 + Math.floor(k / 2) * 0.06, [P4.glulam, P3.paintGreen, P0.tapa, P3.paintRust][k]);
    F.add(new THREE.CapsuleGeometry(0.018, 0.08, 2, 6).rotateX(Math.PI / 2), 0, 0.16, -0.32, 0x3a3e44);
  }
  crew(F, 0.05, 0.054, 0.04, P3.paintBlue, 0.4); crew(F, -0.06, 0.054, -0.32, 0xd8786c, Math.PI);
  return { funnel: war ? [0, 0.19, -0.2] : null, muzzles };
}

// ---------- Le catamaran à foils et sa voile solaire (Futuriste) ----------

/** Catamaran à foils : coques nacrées sur leurs foils, liseré violet, cockpit de verre perle, voile solaire en pince de crabe */
export function foilCat(F: Fr, use: CivUse = 'trade'): V3[] {
  const war = use === 'war', L = 0.94, gap = 0.14, lift = 0.05;
  for (const s of [-1, 1]) {
    const x = s * gap;
    // la coque fuselée, ses deux pointes, le liseré de néon, le tressage plus sombre
    F.add(new THREE.CylinderGeometry(0.04, 0.04, L * 0.66, 8).rotateX(Math.PI / 2).scale(1, 0.8, 1), x, lift, -0.02, P5.shell);
    F.add(new THREE.ConeGeometry(0.04, 0.2, 8).rotateX(Math.PI / 2).scale(1, 0.8, 1), x, lift, L * 0.33 + 0.08, P5.shell);
    F.add(new THREE.ConeGeometry(0.04, 0.08, 8).rotateX(-Math.PI / 2).scale(1, 0.8, 1), x, lift, -L * 0.33 - 0.06, P5.shellD);
    F.box(0.004, 0.006, L * 0.6, x + s * 0.04, lift + 0.01, 0, war ? TEAM_A : NEON, 0, war ? false : 'neon');
    for (let k = 0; k < 6; k++) F.add(new THREE.TorusGeometry(0.0405, 0.002, 3, 10, Math.PI).rotateY(Math.PI / 2).scale(1, 0.8, 1), x, lift, -0.24 + k * 0.09, P5.shellD);
    // les jambes des foils et leurs ailes, en dièdre
    for (const z of [0.22, -0.24]) {
      F.box(0.008, 0.1, 0.03, x, lift - 0.12, z, P4.steel);
      F.add(new THREE.BoxGeometry(0.14, 0.005, 0.04), x - s * 0.04, lift - 0.12, z, P5.shellD, 0, false, s * 0.12);
    }
  }
  // l'aile de liaison tressée, le cockpit de verre perle qui luit, les filets de trampoline à l'avant
  F.box(gap * 2, 0.016, 0.42, 0, lift + 0.03, -0.1, P5.weave);
  for (let k = 0; k < 6; k++) F.box(gap * 2 - 0.02, 0.002, 0.006, 0, lift + 0.047, -0.29 + k * 0.075, dark(P5.weave, 0.85));
  F.add(new THREE.SphereGeometry(0.08, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1.6), 0, lift + 0.046, -0.12, P5.pearlGlass, 0, true);
  F.add(new THREE.TorusGeometry(0.08, 0.004, 3, 16).rotateX(Math.PI / 2).scale(1, 1, 1.6), 0, lift + 0.048, -0.12, war ? TEAM_B : NEON, 0, war ? false : 'neon');
  F.box(gap * 2 - 0.04, 0.002, 0.18, 0, lift + 0.03, 0.22, 0x5a5a6a);
  for (let k = 0; k < 5; k++) F.box(0.002, 0.004, 0.18, -0.1 + k * 0.05, lift + 0.032, 0.22, P5.shellD);
  // la voile solaire en pince de crabe, ses cellules, son cadre de nacre ; la seconde, plus petite, à l'arrière
  for (const [z, h] of use === 'build' ? [] : [[0.08, 0.48], [-0.3, 0.3]] as [number, number][]) {
    crabSail(F, 0, lift + 0.04, z, h, war ? TEAM_A : P4.solar, { rim: P5.shellD, band: war ? team(TEAM_A, 0.8) : 0x4a5a7a });
    F.sphere(0.008, 0, lift + 0.04 + h * 1.06, z - h * 0.17, NEON);
  }
  // les feux de nacre, le pavillon
  for (const s of [-1, 1]) F.box(0.01, 0.01, 0.01, s * gap, lift + 0.04, L * 0.4, P5.neon2, 0, 'neon');
  flag(F, lift + 0.24, -0.42, 0.06); spar(F, [0, lift + 0.04, -0.42], [0, lift + 0.24, -0.42], 0.002, P5.shellD, 3);
  const muzzles: V3[] = [];
  if (war) {
    // deux nacelles à rayons sous l'aile, leur bouche violette ; le drone de veille posé à la poupe
    for (const s of [-1, 1]) {
      F.add(new THREE.CapsuleGeometry(0.014, 0.08, 2, 6).rotateX(Math.PI / 2), s * 0.07, lift + 0.01, 0.14, P5.shellD);
      F.box(0.012, 0.012, 0.006, s * 0.07, lift + 0.004, 0.2, NEON, 0, 'neon');
      muzzles.push([s * 0.07, lift + 0.01, 0.22]);
    }
    F.box(0.05, 0.012, 0.05, 0, lift + 0.05, -0.36, 0x3a3e48);
    crew(F, 0, lift + 0.046, 0.0, team(TEAM_A, 0.9));
  } else if (use === 'fish') {
    // les nasses lumineuses sur le pont arrière
    for (const x of [-0.06, 0.06]) { F.cyl(0.02, 0.02, 0.03, 8, x, lift + 0.046, -0.3, P5.pearlGlass, true); F.cyl(0.021, 0.021, 0.004, 8, x, lift + 0.076, -0.3, NEON, 'neon'); }
  } else if (use === 'trade') {
    // les capsules de la cargaison, tressées
    for (let k = 0; k < 3; k++) F.add(new THREE.CapsuleGeometry(0.02, 0.05, 2, 6).rotateX(Math.PI / 2), -0.06 + k * 0.06, lift + 0.066, -0.3, k % 2 ? P5.weave : P5.shell);
  }
  if (use !== 'build') crew(F, 0.04, lift + 0.046, 0.14, P5.weave, 0.4);
  return muzzles;
}

// ---------- L'aiguillage ----------

/** Les dimensions du navire marchand d'un âge, pour les feux et la cargaison d'une route (`cargoShip`) */
export interface CivCargoDims { half: number; bow: number; stern: number; rail: number; mast: number; mz: number; deckY: number; slots: [number, number][]; k: number }
const DIMS: Record<number, CivCargoDims> = {
  2: { half: 0.18, bow: 0.5, stern: -0.5, rail: 0.08, mast: 0.56, mz: 0.14, deckY: 0.076, slots: [[0, 0.22], [-0.06, 0.28], [0.06, 0.28], [0, 0.05]], k: 0.9 },
  3: { half: 0.06, bow: 0.5, stern: -0.45, rail: 0.065, mast: 0.44, mz: 0.24, deckY: 0.065, slots: [[0, 0.3], [-0.03, 0.36], [0.03, 0.36], [0, 0.42]], k: 0.7 },
  4: { half: 0.16, bow: 0.5, stern: -0.46, rail: 0.054, mast: 0.33, mz: -0.2, deckY: 0.054, slots: [[-0.05, 0.12], [0.05, 0.12], [-0.05, 0.19], [0.05, 0.19]], k: 0.8 },
  5: { half: 0.18, bow: 0.52, stern: -0.48, rail: 0.08, mast: 0.6, mz: 0.08, deckY: 0.096, slots: [[-0.06, 0.24], [0.06, 0.24], [0, 0.3], [0, 0.2]], k: 0.8 },
};
export const civCargoDims = (age: number) => DIMS[Math.max(2, Math.min(5, age))];

/** Le navire marchand mahina d'un âge (le navire du port, celui d'une route, le vapeur et le cargo des chantiers) ; renvoie sa cheminée */
export function civFreighter(p: Parts, age: number): V3 | null {
  const F = new Fr(p);
  if (age <= 2) { doubleHull(F, 'trade'); return null; }
  if (age === 3) return steamOutrigger(F, 'trade').funnel;
  if (age === 4) return motorCat(F, 'trade').funnel;
  foilCat(F, 'trade');
  return null;
}

/** Les navires de `vesselModel` (chantiers, pêche, convois) : la voile, le vapeur, le cargo, le navire à foils */
export function civVessel(p: Parts, kind: 'caravel' | 'galleon' | 'steamer' | 'cargo' | 'hydro', fish: boolean): V3 | null {
  const F = new Fr(p), use: CivUse = fish ? 'fish' : 'trade';
  switch (kind) {
    case 'caravel': if (fish) outrigger(F, 'fish'); else doubleHull(F, 'trade'); return null;
    case 'galleon': case 'steamer': return kind === 'steamer' && fish ? motorCat(F, 'fish').funnel : steamOutrigger(F, use).funnel;
    case 'cargo': return motorCat(F, use).funnel;
    case 'hydro': foilCat(F, use); return null;
  }
}

/** Nos navires de guerre mahina : la grande pirogue double au Médiéval, le vapeur à balancier armé, le catamaran armé */
export function civWarship(p: Parts, look: 'galleon' | 'ironclad' | 'destroyer'): { muzzles: V3[]; funnels: V3[] } {
  const F = new Fr(p);
  if (look === 'galleon') return { muzzles: doubleHull(F, 'war'), funnels: [] };
  if (look === 'ironclad') { const s = steamOutrigger(F, 'war'); return { muzzles: s.muzzles, funnels: [s.funnel] }; }
  const s = motorCat(F, 'war');
  return { muzzles: s.muzzles, funnels: s.funnel ? [s.funnel] : [] };
}

