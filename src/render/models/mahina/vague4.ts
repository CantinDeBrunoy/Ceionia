import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { TEAM_FLAG } from '../../teamPaint';
import { Fr, P0, P1, P2, P3, P4, P5, bush, carvedPost, cloth, cocos, dark, fareRoof, hullRoof, ironRoof, nacreShell, paepae, sand, shell, solarSail, stadium, stilts, tapa, tapaFrame, torch, umu } from './kit';
import { PA, doubleCanoe, pataka } from './pa';
import { bike, canoeOnTrestles, coralGarden, dog, fishNet, kid, pig, rolledMats, shellLamp, streetLamp } from './vie';

/**
 * Vague 4 des Mahina, la mer : le port d'une vieille partie, resté en 2 × 2. Le coin de pêche, le port, le chantier des
 * va'a, le phare et la halle aux poissons, à la norme de détail, sont dans `maquette/`. Les navires sont ceux de
 * `civShips.ts`. Le port garde le plan du port européen, que le jeu suppose : quai au bord +z (z = 1,45), jetée à droite
 * (x = 1,28) jusqu'à z = 2,85, eau du bassin devant, pas d'eau dessinée (celle du jeu s'y raccorde). Ses paires et ses noms :
 * `src/civ-mahina/vague4.ts`
 */

// ---------- Petites pièces de la mer ----------

/** Un poisson couché (ou pendu, `hang`) : corps aplati, queue, nageoire */
function fish(F: Fr, u: number, v: number, w: number, c: number, ry = 0, s = 1, hang = false) {
  const G = F.sub(u, v, w, ry);
  if (hang) {
    G.add(new THREE.IcosahedronGeometry(0.022 * s, 0).scale(0.45, 1.45, 0.8), 0, 0, 0, c);
    G.add(new THREE.ConeGeometry(0.016 * s, 0.024 * s, 4).scale(0.4, 1, 1).translate(0, -0.036 * s, 0), 0, 0, 0, dark(c, 0.85));
    return;
  }
  G.add(new THREE.IcosahedronGeometry(0.024 * s, 0).scale(1.5, 0.5, 0.6), 0, 0.008 * s, 0, c);
  G.add(new THREE.ConeGeometry(0.014 * s, 0.03 * s, 4).rotateZ(Math.PI / 2), -0.044 * s, 0.008 * s, 0, dark(c, 0.85));
}
const FISH = [0xb8c4cc, 0x8a9aa4, 0xe0925a, 0x6a8ab8, 0xd8b28c, 0xc86a5a];

/** Une mouette posée ou qui plane (`fly`) */
export function gull(F: Fr, u: number, v: number, w: number, ry = 0, fly = false) {
  const G = F.sub(u, v, w, ry);
  G.add(new THREE.IcosahedronGeometry(0.01, 0).scale(1.6, 0.8, 0.8), 0, 0.01, 0, 0xf4f2ee);
  G.sphere(0.006, 0.014, 0.018, 0, 0xf4f2ee);
  G.box(0.008, 0.002, 0.003, 0.022, 0.017, 0, 0xe0b040);
  for (const s of [-1, 1]) G.add(new THREE.BoxGeometry(0.014, 0.002, 0.026), -0.002, 0.016, s * 0.014, 0x9aa0a8, 0, false, 0, fly ? s * 0.35 : s * 0.05);
}

/** Pieu qui descend dans l'eau (jusqu'au fond, y = -0.56) */
export function pile(F: Fr, u: number, w: number, top: number, c = P0.postD, r = 0.016) { F.cyl(r, r * 1.15, top + 0.56, 5, u, -0.56, w, c); }

/** Panier de pêche tressé (pleinement dans le repère : cylindre, rebord, poissons qui dépassent) */
function basket(F: Fr, u: number, w: number, s = 1, full = true) {
  F.cyl(0.026 * s, 0.02 * s, 0.03 * s, 6, u, 0, w, P0.bamboo);
  F.cyl(0.027 * s, 0.027 * s, 0.005, 6, u, 0.03 * s, w, dark(P0.bamboo, 0.75));
  if (full) for (let k = 0; k < 2; k++) F.add(new THREE.ConeGeometry(0.006 * s, 0.03 * s, 4).rotateZ(Math.PI / 2 - 0.4), u - 0.006 + k * 0.012, 0.034 * s, w, FISH[k * 2]);
}

/** Rouleau de cordage de fibre, couché */
function coil(F: Fr, u: number, w: number, s = 1, c = P0.sennit) {
  F.add(new THREE.TorusGeometry(0.02 * s, 0.007 * s, 3, 8).rotateX(Math.PI / 2), u, 0.007 * s, w, c);
  F.add(new THREE.TorusGeometry(0.013 * s, 0.006 * s, 3, 7).rotateX(Math.PI / 2), u, 0.017 * s, w, dark(c, 0.9));
}

/** Ballot de tapa ou de nattes, ficelé */
function bale(F: Fr, u: number, w: number, ry = 0, c = P0.tapa, s = 1) {
  F.box(0.08 * s, 0.05 * s, 0.06 * s, u, 0, w, c, ry);
  F.box(0.082 * s, 0.008, 0.062 * s, u, 0.025 * s, w, P0.sennit, ry);
  F.box(0.008, 0.052 * s, 0.062 * s, u, 0, w, P0.sennit, ry);
}

/** Bitte d'amarrage de fer et son cordage */
function bollard(F: Fr, u: number, w: number, y = 0) {
  F.cyl(0.018, 0.022, 0.05, 6, u, y, w, 0x2a2c30);
  F.cyl(0.024, 0.024, 0.01, 6, u, y + 0.05, w, 0x2a2c30);
  F.add(new THREE.TorusGeometry(0.024, 0.006, 3, 7).rotateX(Math.PI / 2), u, y + 0.03, w, P0.sennit);
}

/** Feu de signal sur son cairn de basalte : pierres, panier de fer ou de bois, flamme et fumée */
function beacon(F: Fr, u: number, w: number, h = 0.16) {
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; F.sphere(0.04, u + Math.cos(a) * 0.05, 0.02, w + Math.sin(a) * 0.05, i % 2 ? P0.basalt : P0.basaltL, 0.8); }
  F.cyl(0.05, 0.07, h, 7, u, 0, w, P0.basalt);
  F.cyl(0.05, 0.04, 0.04, 7, u, h, w, P0.postD);
  F.flame(u, h + 0.04, w, 1.1);
  F.smoke(u, h + 0.14, w, 1);
}

/** Rails de l'Industriel le long de x, traverses */
function rails(F: Fr, u: number, w: number, len: number) {
  for (const s of [-1, 1]) F.box(len, 0.008, 0.008, u, 0.012, w + s * 0.05, 0x5a5650);
  for (let k = 0; k < Math.round(len / 0.1); k++) F.box(0.025, 0.006, 0.14, u - len / 2 + 0.05 + k * 0.1, 0.008, w, P0.postD);
}

/** Wagonnet de coprah (Industriel) sur ses rails */
function wagon(F: Fr, u: number, w: number, full = true) {
  for (const s of [-1, 1]) for (const t of [-1, 1]) F.add(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 7).rotateX(Math.PI / 2), u + s * 0.05, 0.028, w + t * 0.05, 0x2a2c30);
  F.box(0.16, 0.06, 0.1, u, 0.03, w, P3.paintGreen);
  F.box(0.162, 0.008, 0.102, u, 0.088, w, dark(P3.paintGreen, 0.75));
  if (full) for (let k = 0; k < 4; k++) F.add(new THREE.IcosahedronGeometry(0.02, 0).scale(1.3, 0.7, 1), u - 0.045 + k * 0.03, 0.098, w + (k % 2 ? 0.02 : -0.02), P3.copra);
}

/** Sacs de coprah empilés */
function sacks(F: Fr, u: number, w: number, n = 5, ry = 0) {
  for (let k = 0; k < n; k++) { const row = k < 3 ? 0 : 1, i = row ? k - 3 : k; F.add(new THREE.IcosahedronGeometry(0.026, 0).scale(1.4, 0.7, 1), u + (i - (row ? 0.5 : 1)) * 0.05, 0.016 + row * 0.03, w, k % 2 ? P3.copra : dark(P3.copra, 0.9), ry); }
}

// ---------- Le port resté en 2 × 2 (harbor d'une vieille partie) ----------

/**
 * Le port en 2 × 2, celui qu'une vieille partie a gardé (le port fait 3 × 3 depuis) : le modèle commun y mettait l'entrepôt
 * à colombages, la roue de charrette, la grue et les tonneaux d'Europe (retour de l'auteur n° 2, 12 déc. 2026). Ici, le
 * même port que le grand, resserré : le quai qui descend dans le bassin (bord +z), la petite jetée et son feu, la maison des
 * pirogues ou l'entrepôt de l'âge, la cargaison, les gens. Antiquité et Médiéval : pirogues et nattes ; Industriel :
 * chaux, tôle et coprah ; Moderne : béton, bois lamellé et conteneurs peints de tapa ; Futuriste : nacre et néon violet
 */
function harborSmall(F: Fr, a: number, o: ModelOpts) {
  const seed = 570 + o.v + a * 7, y0 = 0.02, old = a <= 2;
  const ground = a === 1 ? P0.sand : a === 2 ? PA.grass : a === 3 ? 0xc8c0ae : a === 4 ? P4.concreteD : P5.shellD;
  const wall = a === 1 ? P0.basaltL : a === 2 ? P2.earth : a === 3 ? P3.limeD : a === 4 ? P4.concreteD : P5.shellD;
  // le terre-plein, sa bordure, et devant (+z) le quai de planches ou de dalles sur pieux, au-dessus de l'eau, comme le port commun
  F.box(1.96, 0.02, 1.96, 0, 0, 0, ground);
  for (const s of [-1, 1]) F.box(0.04, 0.2, 1.96, s * 0.96, -0.18, 0, wall);
  F.box(1.96, 0.2, 0.04, 0, -0.18, -0.96, wall);
  if (a === 1) sand(F.sub(0, y0, 0), seed, 6, 0.85, dark(P0.sand, 0.94));
  if (a === 2) sand(F.sub(0, y0, 0.3), seed, 5, 0.8, P2.earth);
  const deck = a === 1 ? P0.post : a === 2 ? PA.plank : a === 3 ? P0.post : a === 4 ? P4.concrete : P5.shell;
  const deckD = a === 4 ? P4.concreteD : a === 5 ? P5.weave : a === 2 ? PA.plankD : P0.postD;
  const pileC = a === 3 ? P3.paintGreen : a === 4 ? P4.concreteD : a === 5 ? P5.shellD : P0.postD;
  F.box(1.96, 0.03, 0.34, 0, -0.01, 1.12, deck);
  for (let k = 0; k < 8; k++) F.box(0.006, 0.032, 0.342, -0.86 + k * 0.245, -0.009, 1.12, deckD);
  for (let x = -0.85; x <= 0.86; x += 0.34) for (const z of [0.98, 1.26]) pile(F, x, z, 0.02, pileC, a === 5 ? 0.012 : 0.018);
  // le bord du quai : margelle de corail, lisse rouge, basalte, béton, nacre ; ses bittes et ses défenses
  const edge = a === 1 ? P1.coral : a === 2 ? PA.red : a === 3 ? P0.basaltL : a === 4 ? P4.concrete : P5.shell;
  F.box(1.98, 0.03, 0.05, 0, y0, 1.27, edge);
  if (old) for (const x of [-0.8, -0.1]) { carvedPost(F.sub(0, y0 + 0.03, 0), x, 1.22, 0.12, 0.014); coil(F.sub(0, y0 + 0.01, 0), x + 0.07, 1.18, 0.8); }
  else for (const x of [-0.8, -0.3, 0.2]) bollard(F, x, 1.2, y0 + 0.01);
  if (a === 5) F.box(1.98, 0.008, 0.01, 0, y0 + 0.022, 1.3, P5.neon, 0, 'neon');
  if (!old) for (const x of [-0.6, 0.0]) F.add(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6), x, -0.06, 1.31, a === 5 ? P5.weave : P0.sennit);
  // la petite jetée, à droite, dans le prolongement du quai ; son feu au bout
  const jx = 0.72, jz0 = 1.29, jz1 = 1.75, jc = (jz0 + jz1) / 2;
  if (a === 1) { for (let z = jz0, k = 0; z < jz1 - 0.01; z += 0.092, k++) F.box(0.3, 0.02, 0.088, jx, y0 - 0.01, z + 0.046, k % 2 ? dark(P0.post, 0.88) : P0.post); for (let z = jz0 + 0.1; z < jz1; z += 0.3) for (const s of [-1, 1]) pile(F, jx + s * 0.13, z, y0); beacon(F.sub(0, y0 + 0.01, 0), jx, jz1 - 0.12, 0.14); }
  else if (a === 2) {
    for (let k = 0; k < 5; k++) F.add(new THREE.CylinderGeometry(0.026, 0.026, jz1 - jz0, 6).rotateX(Math.PI / 2), jx - 0.1 + k * 0.05, y0 + 0.01, jc, k % 2 ? PA.plank : PA.plankD);
    for (let z = jz0 + 0.1; z < jz1; z += 0.3) for (const s of [-1, 1]) pile(F, jx + s * 0.14, z, y0 + 0.01);
    beacon(F.sub(0, y0 + 0.03, 0), jx, jz1 - 0.12, 0.14);
  } else if (a === 5) {
    for (let z = jz0, k = 0; z < jz1; z += 0.08, k++) F.box(0.3, 0.02, 0.074, jx, y0, z + 0.04, k % 2 ? P5.shell : P5.weave);
    for (let z = jz0 + 0.1; z < jz1; z += 0.35) for (const s of [-1, 1]) pile(F, jx + s * 0.13, z, y0, P5.shellD, 0.012);
    for (const s of [-1, 1]) F.box(0.006, 0.006, jz1 - jz0, jx + s * 0.15, y0 + 0.05, jc, P5.neon, 0, 'neon');
    shellLamp(F.sub(0, y0 + 0.02, 0), jx, jz1 - 0.1, 0.3);
  } else {
    for (let z = jz0, k = 0; z < jz1; z += 0.06, k++) F.box(0.32, 0.02, 0.055, jx, y0, z + 0.03, a === 4 ? (k % 4 ? P4.concrete : P4.concreteD) : k % 3 === 1 ? dark(P0.post, 0.88) : P0.post);
    for (let z = jz0 + 0.1; z < jz1; z += 0.32) for (const s of [-1, 1]) pile(F, jx + s * 0.14, z, y0, pileC);
    bollard(F, jx - 0.1, jz0 + 0.2, y0 + 0.02);
    streetLamp(F.sub(0, y0 + 0.02, 0), jx + 0.1, jz1 - 0.06, 0.32);
  }
  const Q = F.sub(0, y0, 0);
  if (old) {
    // la maison des pirogues (fare va'a) au fond, la pirogue double dessous ; une va'a sur ses tréteaux ; le magasin de nattes
    const H = F.sub(-0.38, y0, -0.5);
    for (const [u, w] of stadium(0.66, 0.26, 2)) H.cyl(0.015, 0.017, 0.2, 5, u, 0, w, a === 2 ? PA.red : P0.post);
    fareRoof(H, 0, 0.2, 0, 0.66, 0.33, 0.28, { segs: 3, fringe: false });
    doubleCanoe(Q, -0.38, -0.5, 0, 0.7, { sail: false });
    canoeOnTrestles(Q, 0.5, -0.3, 0, 0.3, a === 2 ? P1.carved : P0.post);
    if (a === 2) pataka(F.sub(0, y0 + 0.02, 0), 0.6, -0.72, 0, 0.9);
    else {
      paepae(Q, 0.6, -0.7, 0.42, 0.34, 0.05, seed, P1.coral);
      const S = F.sub(0.6, y0 + 0.05, -0.72);
      shell(S, 0, 0, 0, 0.16, [[0.1, 0], [0.1, 0.11]], P1.mat, { segs: 4 });
      fareRoof(S, 0, 0.11, 0, 0.16, 0.17, 0.2, { segs: 3, fringe: false, ridge: false });
      S.box(0.07, 0.09, 0.01, 0, 0, 0.1, P1.carvedD);
      tapa(S, 0, 0.08, 0.105, 0.16, 0.018);
    }
    // le quai : les ballots de tapa et de nattes, les noix de coco, les paniers de poissons, le séchoir, le filet
    for (const [x, z] of [[-0.7, 0.62], [-0.56, 0.7]] as number[][]) { bale(Q, x, z, hash2(x * 10, 1, seed), P0.tapa); bale(F.sub(0, y0 + 0.05, 0), x + 0.01, z, 0.3, P1.mat, 0.8); }
    cocos(Q, -0.25, 0.7, 5);
    for (const [x, z] of [[0.05, 0.66], [0.14, 0.72]] as number[][]) { basket(Q, x, z, 1.1); F.sphere(0.014, x, y0 + 0.035, z, 0x6a8a3a); }
    for (let k = 0; k < 3; k++) fish(Q, 0.28 + k * 0.05, 0.004, 0.7, FISH[k], 1.4);
    rolledMats(Q, 0.3, 0.28, 0.3, 3);
    if (a === 1) tapaFrame(Q, -0.8, 0.1, 0.4); else fishNet(Q, -0.75, 0.1, 0.5, 0.24);
    torch(Q, -0.85, 0.82, 0.24);
    // les porteurs, le pêcheur, la tisseuse ; un cocotier, les mouettes
    Q.fig(-0.45, 0.75, cloth(a, 0), Math.PI, false, 'run');
    Q.fig(-0.05, 0.45, cloth(a, 1), 0.5, false, 'run');
    Q.fig(0.4, 0.55, cloth(a, 2), -2.4);
    Q.fig(-0.7, 0.25, cloth(a, 3), 0.8, true);
    if (a === 2) { Q.cyl(0.008, 0.01, 0.32, 4, 0.05, 0, 0.1, P0.postD); Q.box(0.004, 0.09, 0.06, 0.05, 0.22, 0.07, TEAM_FLAG); }
    else { umu(Q, 0.1, 0.05); pig(Q, 0.28, 0.1, 0.8); }
    F.sub(0, y0, 0).palm(-0.85, -0.85, 0.66);
  } else if (a <= 4) {
    // l'entrepôt au fond : chaux et tôle rouillée (Industriel), béton et coque de bois lamellé (Moderne) ; sa frise de tapa
    const E = F.sub(-0.25, y0, -0.55);
    E.box(1.2, 0.03, 0.62, 0, 0, 0, a === 3 ? P0.basaltL : P4.concreteD);
    E.box(1.1, 0.3, 0.5, 0, 0.03, 0, a === 3 ? P3.lime : P4.concrete);
    tapa(E, 0, 0.29, 0.252, 1.08, 0.024);
    if (a === 3) ironRoof(E.sub(0, 0.33, 0), 0.8, 0.3, 0.26, P3.paintRust);
    else hullRoof(E, 0, 0.33, 0, 0.82, 0.3, 0.22, P4.glulam, P4.glulamD);
    for (const x of [-0.32, 0.32]) { E.box(0.24, 0.22, 0.012, x, 0.03, 0.252, a === 3 ? P3.paintGreen : P4.glass, 0, a === 4); E.box(0.006, 0.22, 0.014, x, 0.03, 0.253, dark(a === 3 ? P3.paintGreen : P4.steel, 0.7)); }
    E.box(0.08, 0.09, 0.01, 0, 0.15, 0.252, P3.win, 0, true);
    for (const s of [-1, 1]) E.box(0.01, 0.09, 0.08, s * 0.551, 0.14, 0, P3.win, 0, true);
    if (a === 4) solarSail(E, 0.4, 0.55, -0.1, 0.3, 0.3);
    // le pavillon sur son mât, au coin
    Q.cyl(0.008, 0.01, 0.55, 5, 0.82, 0, -0.82, 0xe8e4dc);
    Q.box(0.004, 0.08, 0.12, 0.82, 0.45, -0.76, TEAM_FLAG);
    if (a === 3) {
      // le coprah : les sacs, les wagonnets sur leurs rails le long du quai, la bascule ; pas de grue, des porteurs
      rails(Q, -0.25, 0.62, 1.4);
      wagon(Q, -0.55, 0.62); wagon(Q, -0.3, 0.62, false);
      sacks(Q, 0.2, 0.3, 5); sacks(Q, 0.38, 0.36, 4, 0.4);
      for (const [x, z] of [[-0.75, 0.25], [-0.62, 0.3]] as number[][]) { Q.box(0.1, 0.08, 0.1, x, 0, z, P0.post); Q.box(0.102, 0.008, 0.102, x, 0.04, z, P0.postD); }
      Q.box(0.08, 0.02, 0.08, 0.0, 0, 0.3, 0x3a3c40); Q.cyl(0.004, 0.004, 0.12, 4, 0.03, 0.02, 0.3, 0x3a3c40);
      bike(Q, 0.6, 0.1, P3.paintRust, 1.2);
    } else {
      // les conteneurs peints d'une frise de tapa, la pirogue de course sur sa remorque, les filets
      for (const [x, z, c, up] of [[-0.62, 0.35, 0xb0442a, 0], [-0.62, 0.35, 0x3f7a6a, 1], [-0.25, 0.4, 0x2f5f9e, 0]] as number[][]) {
        Q.box(0.34, 0.16, 0.16, x, up * 0.16, z, c);
        Q.box(0.342, 0.022, 0.162, x, up * 0.16 + 0.11, z, P0.tapa);
        for (let k = 0; k < 6; k++) Q.box(0.004, 0.15, 0.162, x - 0.15 + k * 0.06, up * 0.16 + 0.005, z, dark(c, 0.8));
      }
      canoeOnTrestles(Q, 0.35, 0.3, 0.2, 0.32, 0xd04a2a);
      fishNet(Q, 0.1, 0.62, 0.3, 0.2);
      bike(Q, 0.62, -0.05, 0x2f5f9e, 1.2);
    }
    for (const x of [-0.8, 0.3]) streetLamp(Q, x, 0.78, 0.28);
    Q.fig(-0.45, 0.75, cloth(a, 0), Math.PI, false, 'run');
    Q.fig(0.0, 0.62, cloth(a, 1), 0.4, false, 'run');
    Q.fig(0.45, 0.68, cloth(a, 2), -2.2);
    Q.fig(-0.05, 0.05, cloth(a, 3), 2.4);
    dog(Q, 0.15, 0.15, 0.6);
    F.sub(0, y0, 0).palm(-0.86, 0.05, 0.6);
  } else {
    // le port-récif en petit : deux entrepôts en coques nacrées sur pilotis, leurs voiles solaires, les capsules, le jardin de coraux
    for (const [x, z, m, R] of [[-0.45, -0.58, 0.42, 0.26], [0.45, -0.6, 0.3, 0.24]] as number[][]) {
      stilts(Q, x, z, m, R * 0.85, 0.06, P5.shellD, 0.012);
      nacreShell(F.sub(0, y0 + 0.06, 0), x, 0, z, m, R, 0.32);
      F.box(0.14, 0.12, 0.01, x, y0 + 0.07, z + R * 0.98, P5.pearlGlass, 0, true);
    }
    solarSail(Q, 0.85, 0.1, -0.25, 0.36, 0.4);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { Q.add(new THREE.CapsuleGeometry(0.045, 0.1, 3, 8).rotateZ(Math.PI / 2), -0.7 + i * 0.2, 0.05 + j * 0.09, 0.5, (i + j) % 2 ? P5.weave : P5.shell); Q.box(0.004, 0.016, 0.06, -0.6 + i * 0.2, 0.04 + j * 0.09, 0.5, P5.neon, 0, 'neon'); }
    coralGarden(Q, 0.25, 0.25, 0.14, seed, 8);
    for (const x of [-0.85, 0.0]) shellLamp(Q, x, 0.8, 0.26);
    Q.fig(-0.2, 0.75, cloth(5, 0), Math.PI, false, 'run');
    Q.fig(0.45, 0.6, cloth(5, 1), -2.2);
    Q.fig(-0.3, 0.1, cloth(5, 2), 0.6);
    kid(Q, 0.0, 0.2, cloth(5, 3), 2.2);
    bush(Q, -0.85, 0.15, 1, 0xf4f0e8);
    F.sub(0, y0, 0).palm(0.86, 0.3, 0.6);
  }
  gull(Q, jx - 0.1, 0.06, jz0 + 0.35, 1); gull(Q, -0.3, 0.8, 1.4, 0.5, true);
}

// ---------- Le feu de la passe (lighthouse) ----------

/** Les âges de chaque sorte de la vague 4 ; une case vide : le modèle européen recoloré (bible, section 8) */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  // (le port resté en 2 × 2 d'une vieille partie : son propre modèle, à tous les âges)
  if (kind !== 'harbor' || size >= 3 || age < 1) return false;
  harborSmall(F, age, o);
  return true;
}

