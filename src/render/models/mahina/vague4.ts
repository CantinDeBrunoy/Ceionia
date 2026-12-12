import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { Parts } from '../../parts';
import { hash2 } from '../../../core/rng';
import { TEAM_FLAG } from '../../teamPaint';
import { Fr, K, LAMP, LEAF, P0, P1, P2, P3, P4, P5, WATER, bush, carvedPost, cloth, cocos, dark, fareRoof, hullRoof, ironRoof, nacreShell, paepae, sand, shell, solarSail, stadium, stilts, tapa, tapaFrame, torch, umu, vaa } from './kit';
import { PA, doubleCanoe, palisade, pataka, terrace, whare } from './pa';
import { bike, canoeOnTrestles, coralGarden, dog, fishNet, fishRack, gourds, hen, kid, pig, rolledMats, shellLamp, stall, streetLamp, waterTank } from './vie';
import { doubleHull, foilCat, outrigger, spar, steamOutrigger } from '../civShips';

/**
 * Vague 4 des Mahina, la mer : le coin de pêche et ses suites (ponton des pirogues, parc à poissons de pierre, port de pêche,
 * port aquacole), le port (mouillage des pirogues, port des pirogues doubles du pā, port de commerce de chaux et de tôle,
 * port-récif), le chantier des va'a et ses suites, le feu de la passe (tour de perches liées, tour de chaux, tour de
 * nacre) et la halle aux poissons. Les navires sont ceux de `civShips.ts`, posés à quai ou sur la cale (`shipAt`).
 * Le port garde le plan du port européen, que le jeu suppose : quai au bord +z (z = 1,45), jetée à droite (x = 1,28) jusqu'à
 * z = 2,85, eau du bassin devant, pas d'eau dessinée (celle du jeu s'y raccorde). Ses paires et ses noms :
 * `src/civ-mahina/vague4.ts`
 */


// ---------- Petites pièces de la mer ----------

/** Un navire de civShips.ts posé dans le repère, tourné de ry et mis à l'échelle s (une coque sur sa cale, un navire à quai) */
export function shipAt(F: Fr, u: number, v: number, w: number, ry: number, s: number, draw: (G: Fr) => void) {
  const tmp = new Parts();
  draw(new Fr(tmp));
  const [x, z] = F.at(u, w);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, F.y + v, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), F.ry + ry), new THREE.Vector3(s, s, s));
  for (const g of tmp.body) { g.applyMatrix4(m); F.p.body.push(g); }
  for (const g of tmp.glow) { g.applyMatrix4(m); F.p.glow.push(g); }
}

/** Un poisson couché (ou pendu, `hang`) : corps aplati, queue, nageoire */
export function fish(F: Fr, u: number, v: number, w: number, c: number, ry = 0, s = 1, hang = false) {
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

/** Pierres en tas d'une digue (parc à poissons, jetée) le long d'un chemin, qui affleurent */
function stoneLine(F: Fr, pts: [number, number][], step: number, r: number, seed: number, y = 0) {
  let n = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(L / step));
    for (let j = 0; j < k; j++, n++) {
      const t = j / k, h = hash2(n, 1, seed);
      F.add(new THREE.IcosahedronGeometry(r * (0.75 + h * 0.5), 0).scale(1.2, 0.6, 1), x0 + (x1 - x0) * t + (h - 0.5) * r * 0.6, y, z0 + (z1 - z0) * t, n % 3 ? P0.basalt : P0.basaltL, h * 3);
    }
  }
}

/** Ballot de tapa ou de nattes, ficelé */
function bale(F: Fr, u: number, w: number, ry = 0, c = P0.tapa, s = 1) {
  F.box(0.08 * s, 0.05 * s, 0.06 * s, u, 0, w, c, ry);
  F.box(0.082 * s, 0.008, 0.062 * s, u, 0.025 * s, w, P0.sennit, ry);
  F.box(0.008, 0.052 * s, 0.062 * s, u, 0, w, P0.sennit, ry);
}

/** Tonneau (Industriel) : fût, cercles */
function barrel(F: Fr, u: number, w: number, c = 0x8a5a3a) {
  F.cyl(0.026, 0.026, 0.07, 7, u, 0, w, c);
  for (const h of [0.012, 0.055]) F.cyl(0.0275, 0.0275, 0.006, 7, u, h, w, 0x3a3230);
}

/** Bitte d'amarrage de fer et son cordage */
export function bollard(F: Fr, u: number, w: number, y = 0) {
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

/** Grue à vapeur de l'Industriel, sur ses rails : socle, cabine de chaux au toit de tôle, chaudière, flèche, filet de coprah */
function steamCrane(F: Fr, u: number, w: number, ry: number, paint = P3.paintRust) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) for (const t of [-1, 1]) G.cyl(0.018, 0.018, 0.016, 6, s * 0.07, 0.012, t * 0.06, 0x2a2c30);
  G.box(0.18, 0.03, 0.16, 0, 0.02, 0, 0x3a3c40);
  G.box(0.14, 0.11, 0.12, -0.02, 0.05, 0, P3.lime);
  G.add(new THREE.CylinderGeometry(0.075, 0.075, 0.15, 8, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.35, 1), -0.02, 0.16, 0, paint);
  G.box(0.004, 0.03, 0.05, 0.051, 0.1, 0, P3.win, 0, true);
  G.cyl(0.012, 0.014, 0.12, 6, -0.07, 0.16, 0.03, 0x2a2826);
  G.smoke(-0.07, 0.29, 0.03, 2);
  spar(G, [0.04, 0.08, 0], [0.42, 0.36, 0], 0.012, paint);
  spar(G, [0.04, 0.08, 0.025], [0.42, 0.36, 0.0], 0.006, dark(paint, 0.8));
  for (let k = 1; k < 5; k++) spar(G, [0.04 + k * 0.076, 0.08 + k * 0.056, 0], [0.04 + k * 0.076, 0.08 + k * 0.056, 0.025], 0.003, dark(paint, 0.8));
  spar(G, [-0.06, 0.2, 0], [0.42, 0.36, 0], 0.002, 0x3a3230, 3);
  spar(G, [0.42, 0.36, 0], [0.42, 0.16, 0], 0.0018, 0x3a3230, 3);
  G.sphere(0.04, 0.42, 0.12, 0, 0x8a7a5a, 0.9);
  for (let k = 0; k < 3; k++) G.add(new THREE.IcosahedronGeometry(0.016, 0).scale(1.3, 0.7, 1), 0.41 + (k - 1) * 0.02, 0.15, (k % 2) * 0.01, P3.copra);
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

/** Grande voile de natte étalée au sol qu'on coud (la pince de crabe à plat), ses lés, deux couturières */
function sailOnGround(F: Fr, u: number, w: number, ry: number, s = 1) {
  const G = F.sub(u, 0.006, w, ry);
  const pts = [[0, -0.2], [0.24, 0.16], [0.06, 0.08], [0, -0.2], [0.06, 0.08], [-0.12, 0.2]].map(([a, b]) => [a * s, 0, b * s]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
  G.add(g, 0, 0, 0, P2.sail);
  for (const t of [0.35, 0.65]) G.add(new THREE.PlaneGeometry(0.004, 0.34 * s).rotateX(-Math.PI / 2), (t - 0.3) * 0.18 * s, 0.002, 0, dark(P2.sail, 0.8), -0.5 + t * 0.9);
  G.fig(0.12 * s, 0.24 * s, cloth(2, 1), Math.PI, true);
  G.fig(-0.16 * s, 0.0, cloth(2, 3), 1.4, true);
}

/** Échafaudage de perches liées le long d'une coque (de z0 à z1, de part et d'autre de x, haut de h) */
function scaffold(F: Fr, x: number, half: number, z0: number, z1: number, h: number, c = P0.bamboo, lash = P2.lashRed) {
  const n = Math.max(2, Math.round((z1 - z0) / 0.3));
  for (const s of [-1, 1]) {
    for (let k = 0; k <= n; k++) F.cyl(0.006, 0.007, h, 4, x + s * half, 0, z0 + (k * (z1 - z0)) / n, c);
    for (const y of [h * 0.45, h * 0.92]) { F.add(new THREE.CylinderGeometry(0.005, 0.005, z1 - z0, 4).rotateX(Math.PI / 2), x + s * half, y, (z0 + z1) / 2, c); F.box(0.03, 0.004, z1 - z0, x + s * (half - 0.012), y + 0.005, (z0 + z1) / 2, P0.post); }
    for (let k = 0; k <= n; k++) F.cyl(0.009, 0.009, 0.008, 4, x + s * half, h * 0.45, z0 + (k * (z1 - z0)) / n, lash);
  }
}

// ---------- Le coin de pêche et ses suites (pier) ----------

/** Préhistoire : la plage, le piège de pierres en pointe dans l'eau, la pirogue tirée au sec, le séchoir, le four de terre */
function pier0(F: Fr, o: ModelOpts) {
  const seed = 410 + o.v;
  K.trampled(F.p, -0.05, -0.1, 0.34, seed);
  sand(F.sub(0, 0, -0.08), seed, 6, 0.34);
  // le piège à poissons de pierres sèches, en pointe vers le large : le poisson entre à marée haute et reste
  stoneLine(F, [[-0.38, 0.46], [-0.02, 0.94], [0.36, 0.48]], 0.05, 0.034, seed);
  stoneLine(F, [[-0.02, 0.94], [-0.02, 0.8]], 0.05, 0.026, seed + 3);
  for (let k = 0; k < 5; k++) fish(F, -0.12 + k * 0.06, -0.01, 0.7 + (k % 2) * 0.06, FISH[k], k * 1.3, 0.9);
  // le pêcheur au harpon dans le piège, celle qui ramène la nasse
  F.fig(0.06, 0.68, cloth(0, 2), Math.PI * 0.9, false, 'run');
  spar(F, [0.08, 0.06, 0.67], [0.14, 0.26, 0.6], 0.003, P0.postD);
  F.fig(-0.2, 0.52, cloth(0, 1), 0.4);
  F.cyl(0.03, 0.04, 0.06, 6, -0.16, 0.03, 0.55, P0.bamboo);
  // la pirogue à balancier tirée sur le sable, sa pagaie, les rouleaux de bois pour la tirer
  vaa(F, -0.22, 0.26, -0.5, 0.38);
  for (const [x, z] of [[-0.05, 0.36], [-0.36, 0.12]]) F.rod(0.012, 0.12, x, 0.012, z, P0.post, 1.1);
  // le séchoir à poissons, le four de terre qui fume, les noix de coco, les calebasses
  fishRack(F, 0.24, -0.3, 0.4);
  fishRack(F, 0.3, -0.06, -0.9);
  umu(F, -0.24, -0.28);
  cocos(F, 0.36, 0.18, 6);
  gourds(F, -0.36, -0.04, 3, seed);
  // la femme qui vide les poissons sur une pierre plate, son panier ; l'enfant qui court ; le filet qui sèche
  F.cyl(0.05, 0.055, 0.02, 7, 0.06, 0, 0.02, P0.basaltL);
  for (let k = 0; k < 3; k++) fish(F, 0.04 + k * 0.025, 0.02, 0.02, FISH[k + 1], 0.4, 0.7);
  F.fig(0.06, -0.08, cloth(0, 3), 0, true);
  basket(F, 0.14, -0.06);
  basket(F, -0.04, 0.16, 0.8);
  kid(F, 0.18, 0.28, cloth(0, 4), 2.4);
  fishNet(F, -0.1, -0.4, 0, 0.24);
  // les coquillages sur la grève, les palmiers, un buisson
  for (let k = 0; k < 9; k++) F.sphere(0.008, -0.4 + hash2(k, 2, seed) * 0.8, 0.003, 0.1 + hash2(k, 3, seed) * 0.3, k % 3 ? 0xf0e6dc : 0xe8b8a8, 0.6);
  F.palm(0.4, -0.4, 0.58);
  F.palm(-0.42, -0.36, 0.5);
  bush(F, 0.42, 0.06, 0.8, 0xf4f0e8);
  // le poste du guetteur : trois perches liées au bord de l'eau, sa petite plate-forme, celui qui guette les bancs de poissons
  const tx = 0.38, tz = 0.34, ty = 0.42;
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.3; spar(F, [tx + Math.cos(a) * 0.09, 0, tz + Math.sin(a) * 0.09], [tx, ty + 0.1, tz], 0.008, P0.post, 5); }
  F.cyl(0.014, 0.014, 0.02, 5, tx, ty + 0.06, tz, P0.sennit);
  F.box(0.1, 0.01, 0.1, tx, ty, tz, P0.bamboo);
  F.fig(tx, tz, cloth(0, 0), Math.PI * 0.75, false, 'idle', ty + 0.01);
  for (let k = 0; k < 3; k++) F.box(0.003, 0.012 - k * 0.003, 0.025, tx, ty + 0.1 - k * 0.004, tz - 0.012 - k * 0.025, k % 2 ? P0.tapa : P0.tapaBrown);
  // les mouettes qui guettent
  gull(F, 0.32, 0.0, 0.58, 1.2);
  gull(F, -0.3, 0.38, 0.8, -0.6, true);
}

/** Antiquité : le ponton des pirogues, plate-forme de basalte et jetée de rondins sur pieux, deux va'a amarrés, abri à pirogues */
function pier1(F: Fr, o: ModelOpts) {
  const seed = 420 + o.v;
  // la plate-forme de basalte au bord de l'eau, sa frise de tapa, l'escalier
  paepae(F, 0, -0.2, 0.8, 0.5, 0.05, seed, P1.coral, false);
  tapa(F, 0, 0.012, 0.052, 0.76, 0.024);
  // la jetée de rondins : cinq troncs couchés sur leurs traverses, les pieux, les ligatures
  const jw = 0.26;
  for (let k = 0; k < 5; k++) F.add(new THREE.CylinderGeometry(0.026, 0.026, 0.82, 6).rotateX(Math.PI / 2), -jw / 2 + 0.026 + k * 0.052, 0.03, 0.46, k % 2 ? P0.post : dark(P0.post, 0.9));
  for (const z of [0.12, 0.42, 0.72]) { F.box(jw + 0.06, 0.02, 0.04, 0, 0.0, z, P0.postD); for (const s of [-1, 1]) { pile(F, s * (jw / 2 + 0.02), z, 0.02); F.cyl(0.02, 0.02, 0.01, 5, s * (jw / 2 + 0.02), 0.015, z, P2.lashRed); } }
  // le poteau sculpté au bout de la jetée, son fanion de tapa, la torche
  carvedPost(F, jw / 2 - 0.02, 0.84, 0.34, 0.016);
  F.box(0.004, 0.04, 0.07, jw / 2 - 0.02, 0.28, 0.8, P0.tapa);
  F.box(0.005, 0.012, 0.07, jw / 2 - 0.02, 0.29, 0.8, P0.tapaBrown);
  torch(F, -jw / 2 + 0.02, 0.1, 0.3);
  // les deux va'a amarrés le long de la jetée, et leur amarre
  vaa(F, -jw / 2 - 0.11, 0.5, Math.PI / 2, 0.42);
  vaa(F, jw / 2 + 0.11, 0.42, -Math.PI / 2, 0.36, P1.carved);
  spar(F, [-jw / 2, 0.04, 0.36], [-jw / 2 - 0.1, 0.05, 0.36], 0.002, P0.sennit, 3);
  // l'abri à pirogues sur la plate-forme : quatre poteaux, son toit de palmes, la pirogue sur ses tréteaux dessous
  const G = F.sub(-0.2, 0.05, -0.24);
  for (const [a, b] of [[-0.16, -0.1], [0.16, -0.1], [-0.16, 0.1], [0.16, 0.1]]) G.cyl(0.01, 0.012, 0.17, 5, a, 0, b, P0.post);
  fareRoof(G, 0, 0.17, 0, 0.26, 0.15, 0.18, { segs: 4 });
  canoeOnTrestles(G, 0, 0, 0, 0.3);
  // la case aux filets, à droite : nattes roulées, filets, nasses, le pêcheur qui ravaude
  rolledMats(F, 0.26, -0.3, 0.3);
  fishNet(F, 0.25, -0.1, 0.2, 0.22);
  for (const [x, z] of [[0.34, 0.0], [0.38, -0.06]]) { F.cyl(0.02, 0.026, 0.04, 6, x, 0.05, z, P0.bamboo); F.cyl(0.008, 0.02, 0.01, 6, x, 0.09, z, dark(P0.bamboo, 0.8)); }
  F.fig(0.18, 0.0, cloth(1, 2), -0.8, true);
  // sur la jetée : le pêcheur assis à la ligne, la femme et son panier, les poissons du jour sur une feuille de bananier
  F.fig(0.04, 0.74, cloth(1, 0), 0, true, 'idle', 0.05);
  spar(F, [0.05, 0.12, 0.78], [0.1, 0.24, 0.98], 0.002, P0.postD, 3);
  spar(F, [0.1, 0.24, 0.98], [0.1, -0.02, 1.0], 0.0008, 0xd8d0c0, 3);
  F.fig(-0.06, 0.3, cloth(1, 3), Math.PI * 0.2, false, 'idle', 0.05);
  basket(F.sub(0, 0.056, 0), -0.02, 0.36);
  F.box(0.12, 0.003, 0.06, 0.06, 0.058, 0.22, LEAF);
  for (let k = 0; k < 4; k++) fish(F, 0.03 + k * 0.022, 0.06, 0.22, FISH[k], 1.5, 0.7);
  // les cocotiers, les hibiscus, le poulet, la mouette sur le poteau
  F.palm(0.42, -0.42, 0.6);
  bush(F, -0.42, 0.06, 0.9);
  hen(F, 0.36, 0.14, 0.4);
  gull(F, jw / 2 - 0.02, 0.4, 0.84, 1);
}

/** Médiéval (pā) : le parc à poissons de pierre dans le lagon, la maison des pêcheurs sur sa terrasse, palissade, pātaka */
function pier2(F: Fr, o: ModelOpts) {
  const seed = 430 + o.v;
  terrace(F, 0, -0.26, 0.86, 0.42, 0.06, seed, false);
  const T = F.sub(0, 0.06, 0);
  whare(T, -0.12, -0.3, { wd: 0.3, d: 0.32, h: 0.12, porch: 0.07 });
  pataka(T, 0.27, -0.32, -0.3, 0.7);
  palisade(T, [[-0.42, -0.46], [0.42, -0.46]], 0.15, 0.05, 6);
  // l'enclos de pierre dans l'eau : deux murets et le fond, l'entrée vers le large, le chemin de dalles dessus
  const walls: [number, number][][] = [[[-0.34, 0.06], [-0.34, 0.86], [-0.06, 0.96]], [[0.34, 0.06], [0.34, 0.86], [0.08, 0.96]]];
  for (const pts of walls) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0);
      F.add(new THREE.BoxGeometry(0.08, 0.1, L + 0.04), (x0 + x1) / 2, -0.06, (z0 + z1) / 2, P0.basalt, a);
      F.add(new THREE.BoxGeometry(0.06, 0.012, L + 0.03), (x0 + x1) / 2, 0.04, (z0 + z1) / 2, P0.basaltL, a);
      const n = Math.round(L / 0.07);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; F.add(new THREE.PlaneGeometry(0.064, 0.008).rotateX(-Math.PI / 2), x0 + (x1 - x0) * t, 0.0465, z0 + (z1 - z0) * t, dark(P0.basaltL, 0.8), a); }
    }
  }
  stoneLine(F, [[-0.32, 0.86], [0.32, 0.86]], 0.07, 0.022, seed, -0.03);
  // l'eau calme de l'enclos, les poissons qui y tournent, la nasse au milieu
  F.box(0.6, 0.004, 0.76, 0, -0.012, 0.48, WATER);
  for (let k = 0; k < 4; k++) fish(F, -0.24 + hash2(k, 1, seed) * 0.48, -0.006, 0.2 + hash2(k, 2, seed) * 0.6, FISH[k % 6], hash2(k, 3, seed) * 6, 0.8);
  F.cyl(0.03, 0.04, 0.05, 6, 0.08, -0.01, 0.56, P0.bamboo);
  // les pêcheurs : deux sur les murets avec leur filet tendu entre eux, un dans l'eau à la nasse
  F.fig(-0.34, 0.5, cloth(2, 1), Math.PI / 2, false, 'idle', 0.046);
  F.fig(0.34, 0.5, cloth(2, 2), -Math.PI / 2, false, 'idle', 0.046);
  F.add(new THREE.PlaneGeometry(0.6, 0.06), 0, 0.06, 0.52, 0x4a4238);
  for (let k = 0; k < 4; k++) F.sphere(0.007, -0.24 + k * 0.16, 0.09, 0.52, 0xece4d2);
  F.fig(0.14, 0.64, cloth(2, 0), Math.PI, false, 'run');
  // la pirogue amarrée à l'entrée, le poteau rouge du parc, les torches
  vaa(F, -0.02, 1.02, 0, 0.36, P1.carved);
  F.cyl(0.014, 0.016, 0.3, 5, -0.34, 0.04, 0.88, PA.red);
  F.sphere(0.02, -0.34, 0.36, 0.88, PA.redD, 1.2);
  torch(F, 0.34, 0.08, 0.26);
  // sur la terrasse : le séchoir, le four de terre, les paniers, le chien
  fishRack(T, 0.1, -0.12, 0.2);
  umu(T, 0.3, -0.06);
  basket(T, -0.34, -0.1);
  dog(T, -0.3, -0.42, 1.2, 0xc8a070, true);
  // la grève entre la terrasse et l'eau : filets, pirogue sur tréteaux, porteuse
  fishNet(F, 0.18, 0.0, 0.1, 0.2);
  canoeOnTrestles(F, -0.16, 0.02, 0, 0.28, P1.carved);
  F.fig(0.0, 0.08, cloth(2, 3), Math.PI * 0.8);
  gull(F, 0.34, 0.05, 0.88, 2);
}

/** Industriel : le port de pêche, wharf de planches peintes, hangar de chaux au toit de tôle, le va'a à quai, les barils */
function pier3(F: Fr, o: ModelOpts) {
  const seed = 440 + o.v, paint = [P3.paintGreen, P3.paintRust, P3.paintBlue][o.v % 3];
  K.trampled(F.p, 0.1, -0.05, 0.3, seed);
  // le wharf de planches sur pieux, qui s'avance, son garde-corps, l'échelle
  const jw = 0.34;
  for (let z = 0.06, k = 0; z < 0.86; z += 0.06, k++) F.box(jw, 0.02, 0.055, 0, 0.0, z, k % 3 === 1 ? dark(P0.post, 0.88) : P0.post);
  for (const z of [0.12, 0.46, 0.8]) for (const s of [-1, 1]) pile(F, s * (jw / 2 - 0.01), z, 0.0, dark(paint, 0.7));
  for (const z of [0.3, 0.6]) for (let k = 0; k < 2; k++) F.box(0.006, 0.08, 0.006, jw / 2 - 0.006, 0.02, z + k * 0.12, P3.lime);
  F.box(0.006, 0.006, 0.42, jw / 2 - 0.006, 0.1, 0.51, P3.lime);
  for (let k = 0; k < 4; k++) F.box(0.05, 0.006, 0.008, -jw / 2 + 0.03, -0.12 + k * 0.04, 0.86, P0.postD);
  for (const z of [0.36, 0.7]) bollard(F, -jw / 2 + 0.02, z, 0.02);
  // la lanterne du bout du wharf, qui luit la nuit
  streetLamp(F.sub(0, 0.02, 0), jw / 2 - 0.03, 0.84, 0.28);
  // le hangar de chaux et son toit de tôle arrondi peint, sa frise de tapa, ses fenêtres, la porte coulissante
  const G = F.sub(0, 0.0, -0.26);
  G.box(0.62, 0.03, 0.36, 0, 0, 0, P0.basaltL);
  G.box(0.56, 0.2, 0.3, 0, 0.03, 0, P3.lime);
  tapa(G, 0, 0.2, 0.152, 0.54, 0.022);
  ironRoof(G.sub(0, 0.23, 0), 0.32, 0.2, 0.2, paint);
  G.box(0.14, 0.15, 0.01, -0.12, 0.03, 0.152, paint);
  G.box(0.004, 0.15, 0.012, -0.12, 0.03, 0.153, dark(paint, 0.7));
  for (const x of [0.1, 0.2]) { G.box(0.06, 0.07, 0.01, x, 0.09, 0.152, P3.win, 0, true); G.box(0.064, 0.008, 0.012, x, 0.088, 0.153, P3.lime); }
  for (const s of [-1, 1]) G.box(0.01, 0.06, 0.06, s * 0.281, 0.1, 0, P3.win, 0, true);
  G.cyl(0.006, 0.006, 0.2, 4, 0.27, 0.03, 0.16, dark(paint, 0.8));
  // l'enseigne au poisson peint au-dessus de la porte
  G.box(0.14, 0.04, 0.008, -0.12, 0.19, 0.156, P0.post);
  fish(G.sub(0, 0, 0.162), -0.12, 0.196, 0, 0x6a8ab8, 0, 0.9, false);
  // le va'a de pêche amarré à quai, sa voile ; le canot à l'échelle
  shipAt(F, -jw / 2 - 0.12, 0.0, 0.56, 0, 0.62, (S) => outrigger(S, 'fish'));
  // sur le wharf : barils de saumure, caisses de poissons, filet sur le garde-corps, le mareyeur, le pêcheur qui débarque
  barrel(F, 0.08, 0.2); barrel(F, 0.12, 0.25, 0x6a4a3a);
  for (const [x, z, n] of [[-0.06, 0.5, 2], [0.04, 0.54, 1]] as number[][]) { F.box(0.1, 0.04, 0.07, x, 0.02, z, P0.post); for (let k = 0; k < n; k++) fish(F, x - 0.025 + k * 0.025, 0.06, z, FISH[k + 1], 1.5, 0.7); }
  F.fig(-0.02, 0.38, cloth(3, 1), Math.PI * 0.2, false, 'idle', 0.02);
  F.fig(0.06, 0.7, cloth(3, 2), Math.PI, false, 'run', 0.02);
  // derrière : la citerne, le séchoir, le vélo du mareyeur, le linge ; le cocotier
  waterTank(F, 0.36, -0.36, paint, 0.9);
  F.palm(-0.42, -0.42, 0.56);
}

/** Futuriste : le port aquacole, pavillon de nacre sur pilotis, cages à poissons flottantes cerclées de néon, jardins d'algues */
function pier5(F: Fr, o: ModelOpts) {
  const seed = 450 + o.v;
  // la passerelle de lattes de nacre sur ses pilotis, ses rambardes lumineuses
  for (let z = 0.0, k = 0; z < 0.86; z += 0.07, k++) F.box(0.2, 0.014, 0.064, 0, 0.0, z + 0.035, k % 2 ? P5.shell : P5.shellD);
  for (const z of [0.1, 0.45, 0.8]) for (const s of [-1, 1]) pile(F, s * 0.09, z, 0.0, P5.shellD, 0.012);
  for (const s of [-1, 1]) F.box(0.006, 0.006, 0.84, s * 0.1, 0.06, 0.42, P5.neon, 0, 'neon');
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) F.cyl(0.003, 0.003, 0.06, 4, s * 0.1, 0.0, 0.04 + k * 0.2, P5.shellD);
  // les cages : anneaux flottants, filets, poissons qui luisent, le liseré violet
  for (const [x, z, r] of [[-0.3, 0.5, 0.15], [0.3, 0.58, 0.14], [-0.22, 0.86, 0.11], [0.26, 0.9, 0.1]] as number[][]) {
    F.add(new THREE.TorusGeometry(r, 0.014, 4, 10).rotateX(Math.PI / 2), x, 0.01, z, P5.shell);
    F.add(new THREE.TorusGeometry(r, 0.004, 3, 10).rotateX(Math.PI / 2), x, 0.026, z, P5.neon, 0, 'neon');
    F.add(new THREE.CylinderGeometry(r * 0.96, r * 0.8, 0.12, 10, 1, true), x, -0.05, z, 0x4a5a5a);
    for (let k = 0; k < 3; k++) { const a = k * 1.7 + x * 10; fish(F, x + Math.cos(a) * r * 0.5, -0.002, z + Math.sin(a) * r * 0.5, FISH[k], a + 1.5, 0.7); }
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; F.cyl(0.004, 0.004, 0.05, 4, x + Math.cos(a) * r, 0.01, z + Math.sin(a) * r, P5.shellD); }
  }
  // le pavillon de nacre sur pilotis, au fond : coque tressée, verre perle, voile solaire ; le jardin d'algues dessous
  stilts(F, 0, -0.26, 0.2, 0.14, 0.12, P5.shellD, 0.008);
  F.box(0.5, 0.02, 0.32, 0, 0.12, -0.26, P5.shellD);
  nacreShell(F, 0, 0.14, -0.26, 0.22, 0.14, 0.18);
  solarSail(F, 0.2, 0.32, -0.3, 0.3, 0.6);
  F.box(0.08, 0.1, 0.006, 0, 0.14, -0.1, P5.pearlGlass, 0, true);
  for (let k = 0; k < 7; k++) F.cyl(0.004, 0.004, 0.08 + hash2(k, 1, seed) * 0.04, 3, -0.3 + k * 0.1, 0, -0.36 + (k % 2) * 0.04, P5.algae);
  for (let k = 0; k < 5; k++) F.sphere(0.016, -0.28 + k * 0.14, 0.09, -0.34, k % 2 ? P5.algae : dark(P5.algae, 0.8), 0.7);
  // le jardin de coraux au pied, les lanternes en coquille, le drone qui nourrit les poissons
  coralGarden(F, -0.32, 0.12, 0.1, seed, 7);
  coralGarden(F, 0.34, 0.16, 0.08, seed + 1, 6);
  shellLamp(F, 0.1, 0.02, 0.26); shellLamp(F, -0.1, 0.62, 0.22);
  F.box(0.05, 0.01, 0.05, 0.3, 0.32, 0.58, P5.shellD);
  for (const s of [-1, 1]) for (const t of [-1, 1]) F.cyl(0.012, 0.012, 0.003, 8, 0.3 + s * 0.03, 0.33, 0.58 + t * 0.03, P5.neon, 'neon');
  // les aquaculteurs : sur la passerelle, au filet ; la visiteuse ; les mouettes
  F.fig(0.04, 0.5, cloth(5, 1), -1.4, false, 'idle', 0.014);
  F.fig(-0.04, 0.2, cloth(5, 0), Math.PI * 0.9, false, 'idle', 0.014);
  F.fig(0.28, -0.08, cloth(5, 2), 0.4);
  gull(F, 0.3, 0.04, 0.44, 0.7); gull(F, -0.2, 0.5, 0.72, 2, true);
}

// ---------- Le port (harbor) ----------

/** Le terre-plein du port : dalle, murs de quai et de soutènement qui descendent dans le bassin, faces des assises */
export function quayGround(F: Fr, ground: number, wall: number, course: number, seed: number, joints = true) {
  F.box(2.96, 0.02, 2.96, 0, 0, 0, ground);
  F.box(2.96, 1.3, 0.1, 0, -1.28, 1.45, wall);
  for (const s of [-1, 1]) F.box(0.08, 1.3, 2.96, s * 1.44, -1.28, 0, wall);
  F.box(2.96, 1.3, 0.08, 0, -1.28, -1.44, wall);
  // les assises du mur de quai, en blocs de deux tons
  for (let r = 0; r < 4; r++) for (let k = 0; k < 12; k++) {
    const h = hash2(k, r, seed), x = -1.36 + k * 0.248 + (r % 2 ? 0.12 : 0);
    if (x > 1.42) continue;
    F.add(new THREE.PlaneGeometry(0.236, 0.1), x, -0.06 - r * 0.115, 1.5015, h > 0.5 ? course : dark(course, 0.86));
  }
  if (joints) for (let k = 1; k < 10; k++) F.add(new THREE.PlaneGeometry(2.9, 0.008).rotateX(-Math.PI / 2), 0, 0.0205, -1.48 + k * 0.296, dark(ground, 0.88));
}

/** Antiquité : le mouillage des pirogues, quai de basalte, jetée et son feu, maisons des pirogues, la vie du rivage */
function harbor1(F: Fr, o: ModelOpts) {
  const seed = 510 + o.v, y0 = 0.02;
  quayGround(F, P0.sand, P0.basaltL, 0x86807a, seed, false);
  sand(F.sub(0, y0, 0), seed, 9, 1.3, dark(P0.sand, 0.94));
  for (let k = 0; k < 6; k++) F.add(new THREE.CircleGeometry(0.16 + hash2(k, 1, seed) * 0.12, 7).rotateX(-Math.PI / 2), -1.2 + hash2(k, 2, seed) * 2.4, y0 + 0.004, -1.3 + hash2(k, 3, seed) * 0.5, LEAF);
  // la margelle de corail le long du quai, les poteaux d'amarrage sculptés et leurs cordes, l'escalier d'eau
  F.box(2.98, 0.04, 0.16, 0, y0, 1.42, P1.coral);
  for (let x = -1.4; x <= 1.41; x += 0.2) F.box(0.006, 0.041, 0.162, x, y0, 1.42, P1.coralD);
  for (let x = -1.2; x <= 0.8; x += 1.0) { carvedPost(F.sub(0, y0 + 0.04, 0), x, 1.38, 0.12, 0.014); coil(F.sub(0, y0 + 0.04, 0), x + 0.07, 1.38, 0.8); }
  for (let k = 0; k < 6; k++) F.box(0.28, 0.06, 0.07, -0.25, -0.04 - k * 0.07, 1.39 + k * 0.025, dark(P0.basaltL, 0.95 - k * 0.03));
  // la jetée de basalte, son dallage de corail, ses bittes de pierre, et au bout le feu sur son cairn
  const jx = 1.28, jz0 = 1.5, jz1 = 2.85;
  F.box(0.32, 1.32, jz1 - jz0, jx, -1.3, (jz0 + jz1) / 2, P0.basalt);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) F.add(new THREE.PlaneGeometry(0.21, 0.1).rotateY(-Math.PI / 2), jx - 0.1615, -0.06 - r * 0.115, jz0 + 0.12 + k * 0.22 + (r % 2 ? 0.1 : 0), hash2(k, r, seed) > 0.5 ? P0.basaltL : dark(P0.basaltL, 0.86));
  F.box(0.34, 0.035, jz1 - jz0, jx, y0, (jz0 + jz1) / 2, P1.coral);
  for (let z = jz0 + 0.2; z < jz1 - 0.3; z += 0.36) F.cyl(0.022, 0.028, 0.06, 6, jx - 0.13, y0 + 0.035, z, P0.basaltL);
  coil(F.sub(0, y0 + 0.035, 0), jx - 0.06, jz0 + 0.2, 0.7);
  beacon(F.sub(0, y0 + 0.035, 0), jx, jz1 - 0.15, 0.16);
  carvedPost(F.sub(0, y0 + 0.035, 0), jx + 0.1, jz1 - 0.34, 0.3, 0.016);
  F.box(0.004, 0.05, 0.09, jx + 0.1, y0 + 0.26, jz1 - 0.39, P0.tapa);
  // la maison des pirogues (fare va'a) : long toit de palmes sur poteaux, la pirogue double dessous ; à côté, deux va'a sur leurs tréteaux, à l'ombre d'un auvent de nattes
  const H = F.sub(-0.75, y0, -0.75);
  for (const [a, b] of stadium(0.9, 0.3, 2)) H.cyl(0.016, 0.018, 0.22, 5, a, 0, b, P0.post);
  fareRoof(H, 0, 0.22, 0, 0.9, 0.38, 0.32, { segs: 3, fringe: false });
  doubleCanoe(F.sub(0, y0, 0), -0.75, -0.75, 0, 0.9, { sail: false });
  canoeOnTrestles(F.sub(0, y0, 0), 0.45, -0.88, 0, 0.36);
  canoeOnTrestles(F.sub(0, y0, 0), 0.45, -1.04, 0, 0.32, P1.carved);
  for (const [a, b] of [[0.2, -1.2], [0.7, -1.2], [0.2, -0.72], [0.7, -0.72]]) F.cyl(0.01, 0.012, 0.2, 4, a, y0, b, P0.postD);
  F.box(0.56, 0.008, 0.54, 0.45, y0 + 0.2, -0.96, P1.mat, 0, false, 0.08);
  // le magasin sur paepae, à droite : fare de nattes, tapa, poteaux sculptés
  paepae(F.sub(0, y0, 0), 1.0, -0.3, 0.6, 0.44, 0.06, seed, P1.coral);
  const S = F.sub(1.0, y0 + 0.06, -0.32);
  shell(S, 0, 0, 0, 0.24, [[0.12, 0], [0.12, 0.13]], P1.mat, { segs: 4 });
  fareRoof(S, 0, 0.13, 0, 0.24, 0.2, 0.24, { segs: 3, fringe: false, ridge: false });
  S.box(0.08, 0.11, 0.01, 0, 0, 0.12, P1.carvedD);
  tapa(S, 0, 0.1, 0.125, 0.2, 0.02);
  carvedPost(S, 0.24, 0.18, 0.2, 0.012);
  // le quai : la double pirogue qui décharge (voir le navire du port), les marchandises, les porteurs
  for (const [x, z] of [[-0.9, 1.0], [-0.72, 1.12], [0.2, 0.95]] as number[][]) { bale(F.sub(0, y0, 0), x, z, hash2(x * 10, 1, seed), P0.tapa); bale(F.sub(0, y0 + 0.05, 0), x + 0.01, z, 0.3, P1.mat, 0.8); }
  cocos(F.sub(0, y0, 0), -0.4, 1.1, 5);
  cocos(F.sub(0, y0, 0), 0.52, 1.0, 4);
  for (const [x, z] of [[-0.2, 1.05], [-0.12, 1.12], [0.0, 1.06], [0.65, 0.4]] as number[][]) { basket(F.sub(0, y0, 0), x, z, 1.1); F.sphere(0.014, x, y0 + 0.035, z, 0x6a8a3a); }
  rolledMats(F.sub(0, y0, 0), 0.4, 1.18, 0.2, 3);
  const Q = F.sub(0, y0, 0);
  Q.fig(-0.55, 1.15, cloth(1, 0), Math.PI, false, 'run');
  Q.fig(-0.3, 0.8, cloth(1, 1), 0.4, false, 'run');
  Q.fig(0.1, 1.2, cloth(1, 2), -2.6);
  Q.fig(0.62, 0.85, cloth(1, 3), Math.PI * 0.7);
  Q.fig(-1.15, 0.2, cloth(1, 4), 0.8, true);
  Q.fig(-1.0, 0.28, cloth(1, 0), -2.2, true);
  // le tambour qui annonce l'arrivée, son joueur ; les nattes de voile qu'on tresse ; le séchoir de tapa ; les torches
  for (const x of [-0.05, 0.08]) { Q.cyl(0.035, 0.028, 0.12, 7, x, 0, 0.55, P1.carved); Q.cyl(0.038, 0.038, 0.008, 7, x, 0.12, 0.55, P0.tapa); }
  Q.fig(0.02, 0.44, cloth(1, 2), 0);
  sailOnGround(Q, -1.05, 0.55, 0.4);
  tapaFrame(Q, 0.95, 0.3, 0.3);
  tapaFrame(Q, 1.2, 0.36, -0.2);
  for (const x of [-1.3, -0.5, 0.4, 1.05]) torch(Q, x, 1.3, 0.26);
  // le four de terre, les cochons, les cocotiers aux coins, un arbre à pain
  umu(Q, -0.2, 0.1);
  pig(Q, -0.38, 0.2, 0.8);
  F.sub(0, y0, 0).palm(-1.3, -1.3, 0.8);
  F.sub(0, y0, 0).palm(1.3, -1.3, 0.7);
  gull(Q, jx - 0.13, 0.1, jz0 + 0.56, 1); gull(Q, -0.6, 0.7, 1.9, 0.5, true); gull(Q, 0.3, 0.8, 2.3, 2.1, true);
}

/** Médiéval (pā) : le port des pirogues doubles, quai de pieux, terrasses, grande maison des pirogues, pātaka, porte sculptée */
function harbor2(F: Fr, o: ModelOpts) {
  const seed = 520 + o.v, y0 = 0.02;
  quayGround(F, PA.grass, P2.earth, P0.basaltL, seed, false);
  sand(F.sub(0, y0, 0.6), seed, 8, 1.2, P2.earth);
  // le quai : un rang de gros pieux devant le mur de terre, leur lisse, la plate-forme de planches
  for (let x = -1.44, k = 0; x <= 1.0; x += 0.1, k++) F.cyl(0.03, 0.034, 1.34, 5, x, -1.3, 1.52, k % 2 ? PA.plank : PA.plankD);
  F.box(2.6, 0.02, 0.04, -0.2, y0 + 0.02, 1.54, PA.plankD);
  F.box(2.96, 0.03, 0.22, 0, y0, 1.38, PA.plank);
  for (let x = -1.4; x <= 1.41; x += 0.2) F.box(0.006, 0.031, 0.222, x, y0, 1.38, PA.plankD);
  for (let x = -1.2; x <= 0.8; x += 0.4) { F.cyl(0.022, 0.026, 0.14, 5, x, y0, 1.46, PA.red); F.sphere(0.024, x, y0 + 0.15, 1.46, PA.redD, 1.1); }
  // la jetée de rondins sur pieux, et au bout la tour de guet de perches et son feu
  const jx = 1.28, jz0 = 1.5, jz1 = 2.85;
  for (let k = 0; k < 6; k++) F.add(new THREE.CylinderGeometry(0.026, 0.026, jz1 - jz0, 6).rotateX(Math.PI / 2), jx - 0.13 + k * 0.052, y0 + 0.01, (jz0 + jz1) / 2, k % 2 ? PA.plank : PA.plankD);
  for (let z = jz0 + 0.1; z < jz1; z += 0.32) for (const s of [-1, 1]) { pile(F, jx + s * 0.16, z, y0 + 0.01); F.cyl(0.02, 0.02, 0.01, 5, jx + s * 0.16, y0 + 0.02, z, P2.lashBlack); }
  const W = F.sub(jx, y0 + 0.03, jz1 - 0.16);
  for (const [a, b] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]]) spar(W, [a * 1.6, 0, b * 1.6], [a * 0.8, 0.42, b * 0.8], 0.008, P0.post);
  for (const y of [0.15, 0.3]) for (const [a, b, c2, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const k = 0.06 * (1.6 - y * 1.9); spar(W, [a * k, y, b * k], [c2 * k, y, d * k], 0.004, P2.lashRed); }
  W.box(0.14, 0.012, 0.14, 0, 0.42, 0, PA.plankD);
  W.cyl(0.035, 0.03, 0.03, 6, 0, 0.432, 0, P0.basalt);
  W.flame(0, 0.47, 0, 0.9);
  W.smoke(0, 0.56, 0, 1);
  W.fig(0.04, 0.03, cloth(2, 1), 0.4, false, 'idle', 0.43);
  // les terrasses du fond, la palissade et ses têtes rouges, la porte sculptée qui mène au quai
  terrace(F.sub(0, y0, 0), -0.55, -0.85, 1.5, 0.9, 0.08, seed, true);
  terrace(F.sub(0, y0, 0), 0.9, -0.9, 0.9, 0.8, 0.1, seed + 1, true);
  palisade(F.sub(0, y0, 0), [[-1.4, 0.0], [-1.4, -1.4], [1.4, -1.4], [1.4, -0.4]], 0.2, 0.14, 4);
  const gate = F.sub(-0.55, y0, -0.32);
  for (const s of [-1, 1]) { gate.box(0.04, 0.3, 0.03, s * 0.14, 0, 0, PA.red); for (let k = 1; k < 4; k++) gate.add(new THREE.CircleGeometry(0.006, 5), s * 0.14, k * 0.07, 0.016, P1.nacre); }
  gate.box(0.36, 0.05, 0.03, 0, 0.3, 0, PA.red);
  gate.sphere(0.024, 0, 0.37, 0, PA.redD, 1.1);
  // la grande maison des pirogues (whare waka), ouverte, la pirogue double dessous ; la seconde, plus petite
  const A = F.sub(0, y0 + 0.08, 0);
  whare(A, -0.6, -0.9, { wd: 1.05, d: 0.7, h: 0.2, open: true, ry: Math.PI / 2 });
  doubleCanoe(A, -0.6, -0.9, 0, 0.86, { sail: false });
  const B = F.sub(0, y0 + 0.1, 0);
  pataka(B, 0.75, -1.0, 0, 1.2);
  // le quai : la pirogue double qui décharge (le navire du port), les kūmara, les poissons, la voile qu'on coud, les gens
  const Q = F.sub(0, y0, 0);
  for (const [x, z] of [[-0.95, 1.08], [-0.8, 1.15], [-0.65, 1.05]] as number[][]) { basket(Q, x, z, 1.2); for (let k = 0; k < 2; k++) Q.sphere(0.012, x + k * 0.01, 0.04, z, P2.earth); }
  for (const [x, z] of [[0.2, 1.1], [0.32, 1.02]] as number[][]) bale(Q, x, z, 0.4, P1.mat);
  rolledMats(Q, 0.55, 1.2, 0, 3);
  for (let k = 0; k < 3; k++) fish(Q, -0.2 + k * 0.05, 0.004, 1.15, FISH[k], 1.4);
  sailOnGround(Q, 0.0, 0.5, -0.3, 1.2);
  fishNet(Q, 0.9, 0.36, -0.3, 0.26);
  Q.fig(-0.85, 1.25, cloth(2, 0), Math.PI, false, 'run');
  Q.fig(-0.45, 0.9, cloth(2, 1), 0.6, false, 'run');
  Q.fig(0.3, 1.25, cloth(2, 2), -2.2);
  Q.fig(-0.55, -0.15, cloth(2, 3), 0);
  Q.fig(-0.3, 0.3, cloth(2, 4), 1.2);
  Q.fig(0.7, 0.7, cloth(2, 1), -0.7, true);
  // la conque d'appel sur son poteau, les bannières aux couleurs, les torches, le four, le chien, les cochons
  for (const x of [-0.85, 0.55]) { Q.cyl(0.008, 0.01, 0.36, 4, x, 0, 0.75, P0.postD); Q.box(0.004, 0.1, 0.06, x, 0.24, 0.72, TEAM_FLAG); }
  for (const x of [-1.3, 0.9]) torch(Q, x, 1.3, 0.28);
  umu(Q, 0.35, 0.7);
  pig(Q, 1.1, 0.75, 1.0);
  F.sub(0, y0, 0).palm(1.3, 0.2, 0.7);
  F.sub(0, y0, 0).palm(-1.25, 0.6, 0.66);
  gull(Q, jx - 0.1, 0.06, jz0 + 0.5, 1);
}

/** Industriel : le port de commerce, quai de chaux de corail, entrepôts au toit de tôle, grue à vapeur, rails et coprah */
function harbor3(F: Fr, o: ModelOpts) {
  const seed = 530 + o.v, y0 = 0.02;
  quayGround(F, 0xc8c0ae, P3.limeD, P3.lime, seed);
  // la margelle de basalte, les bittes de fer, les défenses de corde, l'échelle
  F.box(2.98, 0.04, 0.14, 0, y0, 1.43, P0.basaltL);
  for (let x = -1.25; x <= 0.9; x += 0.45) bollard(F, x, 1.4, y0 + 0.04);
  for (let x = -1.0; x <= 0.8; x += 0.6) F.add(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6), x, -0.06, 1.52, P0.sennit);
  for (let k = 0; k < 6; k++) F.box(0.06, 0.006, 0.01, 0.25, -0.2 + k * 0.04, 1.505, 0x2a2c30);
  // le wharf de planches sur pieux peints, sa lanterne au bout
  const jx = 1.28, jz0 = 1.5, jz1 = 2.85;
  for (let z = jz0, k = 0; z < jz1; z += 0.06, k++) F.box(0.34, 0.02, 0.055, jx, y0, z + 0.03, k % 3 === 1 ? dark(P0.post, 0.88) : P0.post);
  for (let z = jz0 + 0.1; z < jz1; z += 0.34) for (const s of [-1, 1]) pile(F, jx + s * 0.15, z, y0, P3.paintGreen);
  for (let z = jz0 + 0.3; z < jz1 - 0.2; z += 0.5) bollard(F, jx - 0.12, z, y0 + 0.02);
  F.box(0.006, 0.006, jz1 - jz0, jx + 0.165, y0 + 0.1, (jz0 + jz1) / 2, P3.lime);
  for (let z = jz0 + 0.05; z < jz1; z += 0.2) F.box(0.006, 0.08, 0.006, jx + 0.165, y0 + 0.02, z, P3.lime);
  streetLamp(F.sub(0, y0 + 0.02, 0), jx + 0.1, jz1 - 0.06, 0.34);
  F.cyl(0.03, 0.03, 0.06, 6, jx, y0 + 0.02, jz1 - 0.12, P3.paintRust);
  // le grand entrepôt de chaux, son toit de tôle arrondi, ses portes peintes, sa frise de tapa, ses fenêtres
  const E = F.sub(-0.45, y0, -0.92);
  E.box(1.6, 0.03, 0.6, 0, 0, 0, P0.basaltL);
  E.box(1.5, 0.34, 0.5, 0, 0.03, 0, P3.lime);
  tapa(E, 0, 0.32, 0.252, 1.48, 0.026);
  ironRoof(E.sub(0, 0.37, 0), 1.1, 0.32, 0.3, P3.paintRust);
  for (const x of [-0.5, 0, 0.5]) { E.box(0.24, 0.24, 0.012, x, 0.03, 0.252, P3.paintGreen); E.box(0.006, 0.24, 0.014, x, 0.03, 0.253, dark(P3.paintGreen, 0.7)); for (const s of [-1, 1]) E.box(0.24, 0.008, 0.014, x, 0.1 + s * 0.06, 0.253, dark(P3.paintGreen, 0.8), 0, false, s * 0.6); }
  for (const x of [-0.25, 0.25]) E.box(0.08, 0.1, 0.01, x, 0.17, 0.252, P3.win, 0, true);
  for (const s of [-1, 1]) for (const z of [-0.12, 0.12]) E.box(0.01, 0.1, 0.08, s * 0.751, 0.16, z, P3.win, 0, true);
  E.box(0.5, 0.06, 0.01, 0, 0.3, 0.256, P3.paintBlue);
  // le hangar à coprah, à droite, et sa véranda ; la douane et son mât au pavillon
  const H = F.sub(0.92, y0, -0.85);
  H.box(0.7, 0.03, 0.7, 0, 0, 0, P0.basaltL);
  H.box(0.6, 0.26, 0.4, 0, 0.03, -0.08, P3.lime);
  ironRoof(H.sub(0, 0.29, -0.08), 0.38, 0.24, 0.24, P3.paintGreen);
  H.box(0.64, 0.012, 0.16, 0, 0.03, 0.2, P0.post);
  for (const x of [-0.27, -0.09, 0.09, 0.27]) carvedPost(H, x, 0.27, 0.22, 0.01, false);
  H.add(new THREE.BoxGeometry(0.66, 0.01, 0.2).translate(0, 0, 0.1), 0, 0.25, 0.12, P3.paintGreen, 0, false, 0, 0.3);
  for (const x of [-0.18, 0.18]) H.box(0.08, 0.1, 0.01, x, 0.1, 0.121, P3.win, 0, true);
  H.box(0.1, 0.17, 0.012, 0, 0.03, 0.121, P1.carvedD);
  H.cyl(0.008, 0.01, 0.6, 5, 0.38, 0.03, 0.3, 0xe8e4dc);
  H.box(0.004, 0.08, 0.13, 0.38, 0.5, 0.235, TEAM_FLAG);
  sacks(H, -0.2, 0.25, 5); sacks(H, 0.18, 0.3, 4, 0.3);
  // les rails le long du quai, la grue à vapeur et son filet de coprah, les wagonnets
  rails(F.sub(0, y0, 0), -0.1, 1.05, 2.7);
  steamCrane(F.sub(0, y0, 0), -0.3, 1.05, Math.PI * 0.35);
  wagon(F.sub(0, y0, 0), 0.5, 1.05); wagon(F.sub(0, y0, 0), 0.72, 1.05, false);
  // les sacs, les tonneaux, le tas de charbon, les caisses, la bascule ; les dockers, le commis, les passants
  const Q = F.sub(0, y0, 0);
  sacks(Q, -0.95, 0.55, 5); sacks(Q, -0.75, 0.62, 5, 0.4); sacks(Q, 0.2, 0.55, 4, -0.3);
  for (const [x, z] of [[-1.2, 0.85], [-1.15, 0.95], [-1.27, 0.95], [1.1, 0.4]] as number[][]) barrel(Q, x, z);
  for (let k = 0; k < 10; k++) Q.sphere(0.03 + (k % 3) * 0.01, 0.55 + (k % 4) * 0.05, 0.01 + Math.floor(k / 4) * 0.03, 0.4 + (k % 3) * 0.04, 0x2a2826, 0.8);
  for (const [x, z] of [[-0.3, 0.45], [-0.2, 0.5]] as number[][]) { Q.box(0.1, 0.08, 0.1, x, 0, z, P0.post); Q.box(0.102, 0.008, 0.102, x, 0.04, z, P0.postD); }
  Q.box(0.08, 0.02, 0.08, 0.0, 0, 0.3, 0x3a3c40); Q.cyl(0.004, 0.004, 0.12, 4, 0.03, 0.02, 0.3, 0x3a3c40);
  Q.fig(-0.9, 1.25, cloth(3, 0), Math.PI, false, 'run');
  Q.fig(-0.55, 1.2, cloth(3, 1), 0.3, false, 'run');
  Q.fig(0.05, 0.4, cloth(3, 2), 2.4);
  Q.fig(0.4, 1.25, cloth(3, 3), -0.7);
  Q.fig(0.85, -0.3, cloth(3, 4), 0.2);
  Q.fig(-0.2, -0.3, cloth(3, 1), Math.PI * 0.8);
  bike(Q, 1.25, -0.2, P3.paintRust, 1.2);
  // les réverbères, la citerne, les cocotiers, le banc des anciens
  for (const x of [-1.1, -0.1, 0.9]) streetLamp(Q, x, 0.78, 0.3);
  waterTank(Q, -1.28, -0.35, P3.paintGreen, 1.1);
  F.sub(0, y0, 0).palm(-1.32, 0.2, 0.62);
  F.sub(0, y0, 0).palm(1.34, 0.25, 0.7);
  Q.box(0.2, 0.02, 0.05, -1.05, 0.06, 0.2, P0.post); for (const s of [-1, 1]) Q.box(0.02, 0.06, 0.05, -1.05 + s * 0.08, 0, 0.2, P0.postD);
  Q.fig(-1.1, 0.24, cloth(3, 2), Math.PI, true, 'idle', 0.0);
  gull(Q, jx - 0.12, 0.08, jz0 + 0.3, 1.1); gull(Q, 0.3, 0.9, 2.0, 0.4, true);
}

/** Futuriste : le port-récif, quai de nacre, entrepôts en coques tressées, portique de côtes, capsules, compas d'étoiles */
function harbor5(F: Fr, o: ModelOpts) {
  const seed = 550 + o.v, y0 = 0.02;
  quayGround(F, P5.shellD, P5.shellD, P5.shell, seed);
  // le bord du quai : bandeau de nacre, liseré violet, défenses tressées
  F.box(2.98, 0.04, 0.14, 0, y0, 1.43, P5.shell);
  F.box(2.98, 0.008, 0.01, 0, y0 + 0.032, 1.505, P5.neon, 0, 'neon');
  for (let x = -1.2; x <= 0.9; x += 0.42) { F.add(new THREE.CapsuleGeometry(0.02, 0.06, 2, 6), x, -0.06, 1.52, P5.weave); F.cyl(0.014, 0.02, 0.05, 6, x, y0 + 0.04, 1.4, P5.shellD); }
  // la jetée flottante de lattes de nacre, et au bout le compas d'étoiles : piliers et anneau de néon
  const jx = 1.28, jz0 = 1.5, jz1 = 2.85;
  for (let z = jz0, k = 0; z < jz1; z += 0.08, k++) F.box(0.32, 0.02, 0.074, jx, y0, z + 0.04, k % 2 ? P5.shell : P5.weave);
  for (let z = jz0 + 0.1; z < jz1; z += 0.4) for (const s of [-1, 1]) pile(F, jx + s * 0.14, z, y0, P5.shellD, 0.012);
  for (const s of [-1, 1]) F.box(0.006, 0.006, jz1 - jz0, jx + s * 0.16, y0 + 0.05, (jz0 + jz1) / 2, P5.neon, 0, 'neon');
  const C = F.sub(jx, y0 + 0.02, jz1 - 0.16);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; C.cyl(0.008, 0.01, 0.16 + (k % 2) * 0.06, 5, Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12, P5.shell); }
  C.add(new THREE.TorusGeometry(0.12, 0.005, 3, 18).rotateX(Math.PI / 2), 0, 0.17, 0, P5.neon, 0, 'neon');
  C.add(new THREE.TorusGeometry(0.06, 0.004, 3, 12).rotateX(Math.PI / 2), 0, 0.26, 0, P5.neon2, 0, 'neon');
  C.cyl(0.01, 0.014, 0.3, 5, 0, 0, 0, P5.shellD);
  C.sphere(0.02, 0, 0.32, 0, P5.neon2, 1, 'neon');
  // les trois entrepôts en coques tressées sur pilotis courts, leurs voiles solaires, le jardin d'algues en gradins
  for (const [x, z, m, R] of [[-0.85, -0.95, 0.5, 0.3], [0.05, -1.0, 0.4, 0.26], [0.85, -0.9, 0.36, 0.28]] as number[][]) {
    stilts(F.sub(0, y0, 0), x, z, m, R * 0.85, 0.06, P5.shellD, 0.012);
    nacreShell(F.sub(0, y0 + 0.06, 0), x, 0, z, m, R, 0.36);
    F.box(0.16, 0.14, 0.01, x, y0 + 0.07, z + R * 0.98, P5.pearlGlass, 0, true);
    solarSail(F.sub(0, y0, 0), x + m / 2 + 0.1, 0.1, z - 0.1, 0.42, 0.4);
  }
  for (let r = 0; r < 3; r++) { F.box(0.9 - r * 0.2, 0.03, 0.16, -0.3, y0 + r * 0.03, -0.42 - r * 0.06, P5.shellD); for (let k = 0; k < 7 - r * 2; k++) F.sphere(0.022, -0.7 + r * 0.1 + k * 0.13, y0 + 0.04 + r * 0.03, -0.42 - r * 0.06, k % 2 ? P5.algae : dark(P5.algae, 0.8), 0.7); }
  // le portique de côtes tressées au-dessus du quai, la nacelle qui glisse, la capsule qui pend
  const G = F.sub(-0.4, y0, 1.05);
  for (const s of [-1, 1]) for (const t of [-1, 1]) spar(G, [s * 0.55, 0, t * 0.22], [s * 0.45, 0.56, t * 0.06], 0.018, P5.shell, 6);
  for (const s of [-1, 1]) spar(G, [-0.5, 0.56, s * 0.06], [0.5, 0.56, s * 0.06], 0.016, P5.shell, 6);
  for (const s of [-1, 1]) G.box(1.0, 0.006, 0.006, 0, 0.58, s * 0.07, P5.neon, 0, 'neon');
  for (let k = 0; k < 5; k++) G.add(new THREE.TorusGeometry(0.03, 0.004, 3, 8).rotateY(Math.PI / 2), -0.4 + k * 0.2, 0.56, 0, P5.shellD);
  G.box(0.1, 0.04, 0.16, 0.1, 0.5, 0, P5.shellD);
  spar(G, [0.1, 0.5, 0], [0.1, 0.24, 0], 0.003, 0x3a3e48, 3);
  G.add(new THREE.CapsuleGeometry(0.05, 0.12, 3, 8).rotateZ(Math.PI / 2), 0.1, 0.19, 0, P5.weave);
  G.box(0.004, 0.02, 0.1, 0.18, 0.18, 0, P5.neon, 0, 'neon');
  // les capsules de la cargaison en rangs, tressées et nacrées
  const Q = F.sub(0, y0, 0);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { Q.add(new THREE.CapsuleGeometry(0.045, 0.1, 3, 8).rotateZ(Math.PI / 2), 0.35 + i * 0.2, 0.05 + j * 0.09, 0.45, (i + j) % 2 ? P5.weave : P5.shell); Q.box(0.004, 0.016, 0.06, 0.35 + i * 0.2 + 0.1, 0.04 + j * 0.09, 0.45, P5.neon, 0, 'neon'); }
  for (let i = 0; i < 3; i++) Q.add(new THREE.CapsuleGeometry(0.045, 0.1, 3, 8).rotateZ(Math.PI / 2), -1.1 + i * 0.2, 0.05, 0.55, i % 2 ? P5.weave : P5.shell);
  // les jardins de coraux, les lanternes en coquille, le drone, les gens
  coralGarden(Q, -0.2, 0.2, 0.16, seed, 9);
  coralGarden(Q, 1.1, 0.0, 0.12, seed + 2, 7);
  for (const x of [-1.25, -0.4, 0.5, 1.2]) shellLamp(Q, x, 1.26, 0.28);
  for (const x of [-1.25, 0.0, 1.25]) shellLamp(Q, x, -0.2, 0.24);
  Q.box(0.06, 0.012, 0.06, 0.6, 0.62, 0.8, P5.shellD);
  for (const s of [-1, 1]) for (const t of [-1, 1]) Q.cyl(0.016, 0.016, 0.003, 8, 0.6 + s * 0.04, 0.63, 0.8 + t * 0.04, P5.neon, 'neon');
  Q.fig(-0.6, 1.2, cloth(5, 0), Math.PI, false, 'run');
  Q.fig(-0.1, 0.8, cloth(5, 1), 0.4);
  Q.fig(0.7, 0.75, cloth(5, 2), -2.4);
  Q.fig(-1.0, 0.2, cloth(5, 3), 0.8);
  Q.fig(0.3, -0.3, cloth(5, 4), Math.PI * 0.6);
  kid(Q, -0.9, 0.35, cloth(5, 1), 2.2);
  bush(Q, 1.3, 0.9, 1, 0xf4f0e8); bush(Q, -1.32, -0.3, 1.1);
  F.sub(0, y0, 0).palm(-1.3, -1.32, 0.7);
  F.sub(0, y0, 0).palm(1.32, -0.3, 0.66);
  gull(Q, jx - 0.1, 0.05, jz0 + 0.4, 1); gull(Q, -0.2, 0.9, 2.2, 0.6, true);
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

// ---------- Le chantier des va'a (shipyard) ----------

/** Le sol du chantier et sa cale qui descend vers l'eau (bord +z) : traverses (rouleaux de bois, rails de fer, dock de nacre) */
function slipway(F: Fr, X: number, ground: number, quay: number, skid: number, n = 14) {
  F.box(2.9, 0.012, 2.9, 0, 0, 0, ground);
  F.box(2.9, 0.014, 0.36, 0, 0.012, 1.27, quay);
  for (let i = 0; i < n; i++) F.add(new THREE.CylinderGeometry(0.018, 0.018, 0.8, 6).rotateZ(Math.PI / 2), X, 0.03, -1.1 + i * (2.4 / n), skid);
  for (const s of [-1, 1]) F.box(0.06, 0.02, 2.5, X + s * 0.32, 0.012, 0.05, dark(skid, 0.8));
}

/** Médiéval (pā) : le chantier des va'a, une pirogue double sur sa cale de rouleaux, échafaudages, grande maison ouverte */
function shipyard2(F: Fr, o: ModelOpts) {
  const seed = 610 + o.v, X = -0.5;
  K.workGround(F.p, seed, [[X, 0, 0.6], [0.6, -0.6, 0.5]], { half: 1.4, patches: 9, chips: 40, pebbles: 6 });
  slipway(F, X, P2.earth, PA.plankD, P0.post);
  // la pirogue double qu'on achève, sur ses rouleaux, sans voiles ; l'échafaudage lié autour, les charpentiers dessus
  shipAt(F, X, 0.05, 0.0, 0, 1.6, (S) => doubleHull(S, 'build'));
  scaffold(F, X, 0.36, -0.7, 0.7, 0.26);
  F.fig(X + 0.36, 0.3, cloth(2, 1), -Math.PI / 2, false, 'run', 0.25);
  F.fig(X - 0.36, -0.2, cloth(2, 2), Math.PI / 2, false, 'run', 0.25);
  F.fig(X + 0.1, 0.0, cloth(2, 3), Math.PI, false, 'idle', 0.12);
  // la grande maison ouverte du chantier (whare), et sous elle le tronc qu'on creuse, les herminettes
  const T = F.sub(0, 0, 0);
  terrace(T, 0.72, -0.62, 1.1, 0.9, 0.06, seed, true);
  const A = F.sub(0, 0.06, 0);
  whare(A, 0.72, -0.62, { wd: 0.9, d: 0.7, h: 0.2, open: true, ry: Math.PI / 2 });
  A.add(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 7).rotateZ(Math.PI / 2).scale(1, 0.8, 1), 0.72, 0.06, -0.62, 0x9a7452);
  A.box(0.6, 0.006, 0.07, 0.72, 0.105, -0.62, 0x4a3828);
  for (const s of [-1, 1]) A.box(0.04, 0.04, 0.16, 0.72 + s * 0.26, 0, -0.62, P0.postD);
  A.fig(0.6, -0.48, cloth(2, 0), Math.PI, false, 'run');
  A.fig(0.86, -0.78, cloth(2, 4), 0, false, 'run');
  // la palissade du fond, ses têtes rouges ; le pātaka des outils ; les étraves sculptées qui attendent
  palisade(T, [[-1.4, -1.4], [1.4, -1.4], [1.4, 0.4]], 0.2, 0.1, 5);
  pataka(T, 1.2, -1.15, -0.4, 1);
  for (const [x, z, r] of [[1.25, 0.1, 0.3], [1.18, 0.22, 0.1]] as number[][]) { T.add(new THREE.BoxGeometry(0.05, 0.3, 0.02).translate(0, 0.15, 0), x, 0, z, PA.red, r, false, 0.3); T.sphere(0.028, x - 0.04, 0.28, z, PA.redD, 1.2); }
  // les troncs empilés, les planches, la scie de pierre, la fosse où l'on chauffe les bordés, sa fumée
  for (let k = 0; k < 5; k++) T.rod(0.04, 0.6, 0.3, 0.04 + (k > 2 ? 0.07 : 0), 0.15 + (k % 3) * 0.085, k % 2 ? 0x9a7452 : 0x8a6a48, 0.1);
  for (let k = 0; k < 4; k++) T.box(0.5, 0.012, 0.06, 0.3, k * 0.013, 0.5, PA.plank, 0.15);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; T.sphere(0.03, 0.9 + Math.cos(a) * 0.08, 0.01, 0.5 + Math.sin(a) * 0.08, P0.basalt, 0.7); }
  T.flame(0.9, 0.02, 0.5, 0.9); T.smoke(0.9, 0.12, 0.5, 1);
  spar(T, [0.8, 0.02, 0.45], [1.0, 0.1, 0.55], 0.008, PA.plank);
  // la voile qu'on coud sur l'herbe, la corde de fibre qu'on tresse (deux femmes, la corde tendue), les rouleaux de corde
  sailOnGround(T, 0.2, 1.0, 0.5, 1.2);
  T.fig(-1.05, -0.9, cloth(2, 1), 0.3, true); T.fig(-1.15, -0.55, cloth(2, 3), Math.PI, true);
  spar(T, [-1.05, 0.04, -0.86], [-1.15, 0.04, -0.6], 0.003, P0.sennit, 3);
  coil(T, -1.25, -0.9, 1.2);
  // les herminettes sur leur billot, les calebasses d'eau, le chef de chantier, l'enfant
  T.cyl(0.04, 0.045, 0.06, 7, -0.05, 0, 0.45, P0.postD);
  for (let k = 0; k < 3; k++) { T.box(0.006, 0.006, 0.08, -0.06 + k * 0.012, 0.06, 0.45, P0.post, 0.3); T.box(0.016, 0.02, 0.008, -0.06 + k * 0.012, 0.06, 0.49, P0.basalt, 0.3); }
  T.fig(0.05, 0.3, cloth(2, 2), -1.8);
  kid(T, -1.0, 0.6, cloth(2, 4), 2.2);
  // le bord de l'eau : la pirogue finie qui attend, le poteau rouge, les torches
  vaa(T, 0.6, 1.25, 0, 0.42, P1.carved);
  T.cyl(0.016, 0.018, 0.36, 5, -0.05, 0.02, 1.3, PA.red); T.sphere(0.024, -0.05, 0.4, 1.3, PA.redD, 1.2);
  for (const x of [-1.2, 1.1]) torch(T, x, 1.2, 0.28);
  F.palm(-1.3, 0.2, 0.7);
  bush(T, 1.3, 0.9, 1, 0xd8484a);
}

/** Industriel : la cale de fer, le vapeur à balancier en chantier, l'atelier de chaux et sa cheminée de corail, la grue */
function shipyard3(F: Fr, o: ModelOpts) {
  const seed = 620 + o.v, X = -0.5;
  K.workGround(F.p, seed, [[X, 0, 0.5], [0.6, -0.7, 0.5]], { half: 1.4, patches: 7, chips: 24, pebbles: 4, tint: 0xa8a49c });
  slipway(F, X, 0xa8a49c, 0x7a746c, 0x5d5852, 16);
  for (const s of [-1, 1]) F.box(0.02, 0.016, 2.5, X + s * 0.32, 0.032, 0.05, 0x3a3c40);
  // le vapeur à balancier sur ses tins, presque fini ; les couples qui restent à border devant ; l'échafaudage
  shipAt(F, X, 0.14, -0.1, 0, 1.7, (S) => steamOutrigger(S, 'build'));
  for (let i = 0; i < 7; i++) F.box(0.16, 0.12, 0.08, X, 0.04, -0.75 + i * 0.22, P0.postD);
  scaffold(F, X, 0.4, -0.8, 0.6, 0.34, P0.post, P3.iron);
  F.fig(X + 0.4, 0.2, cloth(3, 1), -Math.PI / 2, false, 'run', 0.32);
  F.fig(X - 0.4, -0.4, cloth(3, 2), Math.PI / 2, false, 'run', 0.32);
  // l'atelier de chaux au toit de tôle, ses grandes portes, ses fenêtres ; la haute cheminée de corail et sa fumée
  const A = F.sub(0.75, 0, -0.65);
  A.box(1.0, 0.03, 0.8, 0, 0, 0, P0.basaltL);
  A.box(0.9, 0.34, 0.7, 0, 0.03, 0, P3.lime);
  tapa(A, 0, 0.32, 0.352, 0.88, 0.024);
  ironRoof(A.sub(0, 0.37, 0), 0.52, 0.42, 0.32, P3.paintRust);
  for (const x of [-0.2, 0.2]) { A.box(0.22, 0.26, 0.012, x, 0.03, 0.352, P3.paintGreen); A.box(0.006, 0.26, 0.014, x, 0.03, 0.353, dark(P3.paintGreen, 0.7)); }
  for (const s of [-1, 1]) for (const z of [-0.2, 0.1]) A.box(0.01, 0.1, 0.1, s * 0.451, 0.17, z, P3.win, 0, true);
  A.cyl(0.07, 0.09, 0.95, 8, 0.35, 0.03, -0.25, P1.coral);
  for (const h of [0.3, 0.6, 0.9]) A.cyl(0.075, 0.075, 0.03, 8, 0.35, h, -0.25, P1.coralD);
  A.smoke(0.35, 1.02, -0.25, 2);
  // la fosse de la scie de long, ses deux scieurs ; les planches en piles ; les troncs
  const T = F.sub(0, 0, 0);
  T.box(0.5, 0.01, 0.16, 0.45, 0, 0.2, 0x5a4a3a);
  for (const s of [-1, 1]) T.box(0.04, 0.12, 0.04, 0.45 + s * 0.22, 0, 0.2, P0.postD);
  T.rod(0.035, 0.5, 0.45, 0.14, 0.2, 0x9a7452);
  T.box(0.004, 0.2, 0.05, 0.5, 0.05, 0.2, 0x8a8f94);
  T.fig(0.5, 0.08, cloth(3, 0), 0); T.fig(0.5, 0.32, cloth(3, 3), Math.PI);
  for (let k = 0; k < 5; k++) T.box(0.6, 0.014, 0.08, 1.0, k * 0.015, 0.35, k % 2 ? 0xb89868 : 0xa8865a, 0.1);
  for (let k = 0; k < 4; k++) T.rod(0.045, 0.62, 0.95, 0.045 + (k > 2 ? 0.08 : 0), 0.6 + (k % 3) * 0.095, k % 2 ? 0x9a7452 : 0x8a6a48);
  // la grue à vapeur sur ses rails, qui lève une tôle ; les wagons ; le charbon ; les barils de poix
  rails(T, 0.25, 1.0, 1.6);
  steamCrane(T, 0.05, 1.0, Math.PI * 0.85, P3.paintBlue);
  wagon(T, 0.6, 1.0, false);
  for (let k = 0; k < 9; k++) T.sphere(0.03 + (k % 3) * 0.008, 1.1 + (k % 3) * 0.05, 0.01 + Math.floor(k / 3) * 0.03, 0.85 + (k % 2) * 0.04, 0x2a2826, 0.8);
  for (const [x, z] of [[-1.15, 0.6], [-1.25, 0.68], [-1.2, 0.78]] as number[][]) barrel(T, x, z, 0x3a2a22);
  // les tôles empilées, les lampes, la citerne, le contremaître, le vélo, la cloche
  for (let k = 0; k < 5; k++) T.box(0.3, 0.008, 0.2, -1.1, k * 0.009, -0.6, dark(P3.iron, 0.9 + (k % 2) * 0.1));
  for (const [x, z] of [[-1.1, 1.1], [0.2, 0.55], [1.25, 0.1]] as number[][]) streetLamp(T, x, z, 0.32);
  waterTank(T, -1.2, -1.1, P3.paintGreen, 1.2);
  T.fig(-0.9, -0.2, cloth(3, 4), 0.6);
  bike(T, -1.0, 0.2, P3.paintBlue, 0.4);
  T.cyl(0.008, 0.01, 0.3, 4, 0.1, 0, -0.2, P0.postD); T.box(0.12, 0.01, 0.01, 0.13, 0.3, -0.2, P0.postD); T.cyl(0.018, 0.022, 0.03, 6, 0.18, 0.26, -0.2, 0xc8a040);
  F.palm(-1.3, -0.3, 0.66); F.palm(1.32, 1.15, 0.6);
}

/** Futuriste : le dock de nacre, le catamaran à foils sur sa cale, les bras articulés, les arches de côtes tressées */
function shipyard5(F: Fr, o: ModelOpts) {
  const seed = 650 + o.v, X = -0.5;
  slipway(F, X, P5.shellD, P5.shell, P5.shellD, 10);
  for (let i = 0; i < 9; i++) F.box(2.9, 0.003, 0.012, 0, 0.026, 1.12 + i * 0.035, P5.neon, 0, 'neon');
  for (const s of [-1, 1]) F.box(0.012, 0.004, 2.5, X + s * 0.42, 0.014, 0.05, P5.neon, 0, 'neon');
  // le catamaran à foils qu'on achève, posé sur ses berceaux ; les arches de côtes tressées au-dessus
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) F.box(0.06, 0.08, 0.06, X + s * 0.24, 0.02, -0.6 + i * 0.4, P5.weave);
  shipAt(F, X, 0.2, 0.0, 0, 1.6, (S) => foilCat(S, 'build'));
  for (let i = 0; i < 4; i++) {
    const z = -0.9 + i * 0.6;
    for (const s of [-1, 1]) spar(F, [X + s * 0.55, 0.01, z], [X + s * 0.32, 0.78, z], 0.016, P5.shell, 6);
    spar(F, [X - 0.33, 0.78, z], [X + 0.33, 0.78, z], 0.016, P5.shell, 6);
    F.add(new THREE.TorusGeometry(0.5, 0.004, 3, 16, Math.PI), X, 0.3, z, P5.neon, 0, 'neon');
  }
  for (const s of [-1, 1]) spar(F, [X + s * 0.32, 0.78, -0.9], [X + s * 0.32, 0.78, 0.9], 0.012, P5.shellD, 6);
  // les bras articulés de part et d'autre, leurs têtes qui soudent (néon), les drones
  for (const [x, z, s] of [[X + 0.62, -0.3, -1], [X + 0.62, 0.4, -1], [X - 0.62, 0.0, 1]] as number[][]) {
    F.cyl(0.04, 0.05, 0.06, 8, x, 0.01, z, P5.shellD);
    spar(F, [x, 0.07, z], [x + s * 0.08, 0.34, z], 0.014, P5.shell, 6);
    F.sphere(0.022, x + s * 0.08, 0.34, z, P5.shellD);
    spar(F, [x + s * 0.08, 0.34, z], [x + s * 0.24, 0.24, z], 0.01, P5.shell, 6);
    F.sphere(0.012, x + s * 0.25, 0.235, z, P5.neon, 1);
    F.box(0.01, 0.01, 0.01, x + s * 0.26, 0.22, z, P5.neon2, 0, 'neon');
  }
  // l'atelier en coque nacrée, son verre perle, ses voiles solaires ; le stock de côtes tressées
  const A = F.sub(0.72, 0.012, -0.7);
  stilts(A, 0, 0, 0.6, 0.34, 0.06, P5.shellD, 0.012);
  nacreShell(A, 0, 0.06, 0, 0.6, 0.4, 0.42);
  A.box(0.3, 0.18, 0.01, 0, 0.08, 0.39, P5.pearlGlass, 0, true);
  solarSail(A, 0.5, 0.1, 0.2, 0.5, 0.5); solarSail(A, -0.5, 0.1, 0.25, 0.4, -0.4);
  for (let k = 0; k < 6; k++) spar(F, [0.4 + k * 0.08, 0.012, 0.35], [0.5 + k * 0.08, 0.06, 0.6], 0.008, P5.weave, 5);
  // les capsules de pièces, le compas d'étoiles de la proue (néon), les lanternes, les ouvriers, l'enfant
  for (let i = 0; i < 3; i++) F.add(new THREE.CapsuleGeometry(0.04, 0.08, 3, 8).rotateZ(Math.PI / 2), 0.6 + i * 0.18, 0.05, 0.95, i % 2 ? P5.weave : P5.shell);
  const C = F.sub(1.1, 0.012, 0.2);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; C.cyl(0.006, 0.008, 0.12 + (k % 2) * 0.05, 5, Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1, P5.shell); }
  C.add(new THREE.TorusGeometry(0.1, 0.004, 3, 16).rotateX(Math.PI / 2), 0, 0.13, 0, P5.neon, 0, 'neon');
  for (const [x, z] of [[-1.2, 1.15], [0.3, 1.15], [1.2, -0.2], [-1.2, -0.6]] as number[][]) shellLamp(F, x, z, 0.3);
  F.fig(X + 0.62, 0.1, cloth(5, 0), -Math.PI / 2);
  F.fig(0.3, 0.3, cloth(5, 1), 2.2);
  F.fig(-1.0, 0.5, cloth(5, 2), 0.4);
  F.fig(0.9, 0.7, cloth(5, 3), Math.PI);
  kid(F, -1.1, 0.0, cloth(5, 4), 1.2);
  coralGarden(F, -1.15, -1.1, 0.18, seed, 9);
  for (let k = 0; k < 6; k++) F.sphere(0.025, 1.0 + (k % 3) * 0.12, 0.03, -1.2 + Math.floor(k / 3) * 0.1, k % 2 ? P5.algae : dark(P5.algae, 0.8), 0.7);
  bush(F, 1.3, -1.3, 1.1, 0xf4f0e8);
  F.palm(-1.32, 0.4, 0.66);
}

// ---------- Le feu de la passe (lighthouse) ----------

/** Le rocher du phare : la grève de galets à gauche, les blocs sous la tour, les rochers épars */
export function headland(F: Fr, X: number, Z: number, ground: number, seed: number) {
  K.sink(0.012);
  F.box(0.5, 0.02, 1.9, -0.7, 0, 0, ground);
  for (let i = 0; i < 9; i++) F.sphere(0.04 + (i % 3) * 0.012, -0.44 + ((i * 37) % 7) * 0.012, 0, -0.9 + i * 0.22, i % 2 ? P0.basaltL : P0.basalt, 0.5);
  for (const [x, z, r] of [[X, Z, 0.46], [X + 0.3, Z + 0.22, 0.26], [X - 0.32, Z + 0.1, 0.22], [X + 0.05, Z - 0.42, 0.24], [X + 0.4, Z - 0.2, 0.2], [-0.62, -0.62, 0.12]])
    F.sphere(r, x, 0, z, dark(P0.basalt, 0.9 + hash2(x * 10, z * 10, seed) * 0.15), 0.5);
}

/** Médiéval (pā) : le feu de la passe, tour de perches liées sur un cairn de basalte, son feu tout en haut, la maison des guetteurs */
function lighthouse2(F: Fr, o: ModelOpts) {
  const seed = 710 + o.v, X = -0.2, Z = -0.15;
  headland(F, X, Z, 0xb8ab8a, seed);
  // le cairn en gradins de basalte sous la tour
  for (const [r, h, y] of [[0.3, 0.1, 0.1], [0.24, 0.1, 0.2], [0.18, 0.08, 0.3]]) { F.cyl(r, r + 0.02, h, 8, X, y - 0.02, Z, P0.basalt); F.cyl(r + 0.005, r + 0.005, 0.012, 8, X, y + h - 0.03, Z, P0.basaltL); }
  // la tour : quatre grandes perches qui se rejoignent, liées de noir et de rouge, leurs entretoises en croix, l'échelle
  const y0 = 0.36, H = 1.16, top = y0 + H;
  const legs: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [a, b] of legs) spar(F, [X + a * 0.13, y0, Z + b * 0.13], [X + a * 0.09, top, Z + b * 0.09], 0.02, P0.post, 6);
  const at = (t: number) => 0.13 - t * 0.04;
  // trois ceintures de perches liées, et une seule croix de bas en haut sur la face du large
  for (const t1 of [0.3, 0.6, 0.88]) {
    for (let i = 0; i < 4; i++) {
      const [a, b] = legs[i], [c, d] = legs[(i + 1) % 4];
      spar(F, [X + a * at(t1) * 1.15, y0 + H * t1, Z + b * at(t1) * 1.15], [X + c * at(t1) * 1.15, y0 + H * t1, Z + d * at(t1) * 1.15], 0.008, P0.bamboo, 5);
      for (const y of [-0.012, 0.012]) F.cyl(0.024, 0.024, 0.014, 6, X + a * at(t1), y0 + H * t1 + y - 0.007, Z + b * at(t1), y < 0 ? P2.lashBlack : P2.lashRed);
    }
  }
  for (const s of [-1, 1]) spar(F, [X + s * 0.13, y0, Z - 0.13], [X - s * at(0.3), y0 + H * 0.3, Z - at(0.3)], 0.007, P0.postD, 4);
  // les bottes de palmes sèches liées aux pieds de la tour, réserve du feu
  for (const [a, b] of legs) F.add(new THREE.ConeGeometry(0.035, 0.22, 5).translate(0, 0.11, 0), X + a * 0.17, y0 - 0.02, Z + b * 0.17, P0.thatch, 0, false, a * b * 0.18);
  spar(F, [X + 0.02, y0, Z + 0.2], [X + 0.02, top - 0.05, Z + 0.12], 0.006, P0.post);
  spar(F, [X + 0.08, y0, Z + 0.2], [X + 0.08, top - 0.05, Z + 0.12], 0.006, P0.post);
  for (let k = 1; k < 10; k++) { const t = k / 10; spar(F, [X + 0.02, y0 + t * (H - 0.05), Z + 0.2 - t * 0.08], [X + 0.08, y0 + t * (H - 0.05), Z + 0.2 - t * 0.08], 0.003, P0.postD, 3); }
  // la plate-forme du feu, son garde-corps, la corbeille de pierres et le grand feu, le toit de palmes qui protège le bois
  F.box(0.26, 0.016, 0.26, X, top, Z, PA.plankD);
  for (const [a, b] of legs) F.cyl(0.006, 0.006, 0.08, 4, X + a * 0.12, top, Z + b * 0.12, P0.postD);
  for (let i = 0; i < 4; i++) { const [a, b] = legs[i], [c, d] = legs[(i + 1) % 4]; spar(F, [X + a * 0.12, top + 0.08, Z + b * 0.12], [X + c * 0.12, top + 0.08, Z + d * 0.12], 0.004, PA.red, 4); }
  F.cyl(0.07, 0.05, 0.05, 7, X, top + 0.016, Z, P0.basalt);
  F.flame(X, top + 0.07, Z, 1.6);
  F.flame(X + 0.03, top + 0.06, Z - 0.02, 1.0);
  F.smoke(X, top + 0.22, Z, 1);
  for (let k = 0; k < 4; k++) F.rod(0.012, 0.12, X - 0.08, top + 0.03 + (k > 1 ? 0.022 : 0), Z + 0.07 + (k % 2) * 0.025, 0x8a6a48, 0.3);
  // le petit toit de palmes en appentis qui garde le bois au sec
  for (const s of [-1, 1]) F.cyl(0.004, 0.004, 0.12, 4, X - 0.11, top + 0.016, Z + 0.08 + s * 0.06, P0.postD);
  F.add(new THREE.BoxGeometry(0.1, 0.012, 0.18).rotateZ(-0.45), X - 0.09, top + 0.13, Z + 0.08, P0.thatch);
  F.add(new THREE.BoxGeometry(0.104, 0.006, 0.184).rotateZ(-0.45), X - 0.09, top + 0.122, Z + 0.08, dark(P0.thatch, 0.8));
  K.beam?.(X, top + 0.09, Z, 0xffc070, 0.07);
  // les fanions de tapa qui disent le vent, le guetteur en haut
  F.cyl(0.004, 0.004, 0.2, 4, X + 0.12, top, Z - 0.12, P0.postD);
  for (let k = 0; k < 3; k++) F.box(0.003, 0.014 - k * 0.003, 0.03, X + 0.12, top + 0.18 - k * 0.004, Z - 0.14 - k * 0.03, k % 2 ? P0.tapa : PA.red, 0, false, -0.08 * k);
  F.fig(X + 0.08, Z - 0.06, cloth(2, 1), Math.PI * 0.8, false, 'idle', top + 0.016);
  // la maison des guetteurs sur sa terrasse, la palissade, la porte rouge
  terrace(F, 0.5, 0.45, 0.8, 0.8, 0.06, seed, true);
  const T = F.sub(0, 0.06, 0);
  whare(T, 0.5, 0.35, { wd: 0.4, d: 0.44, h: 0.15, porch: 0.09 });
  palisade(T, [[0.12, 0.1], [0.12, 0.84], [0.88, 0.84], [0.88, 0.1]], 0.16, 0.1, 5);
  // le bois du feu en tas, les porteurs, la conque, les gourdes ; le pātaka ; la pirogue sur la grève
  for (let k = 0; k < 7; k++) F.rod(0.015, 0.22, 0.3 + (k % 3) * 0.02, 0.015 + Math.floor(k / 3) * 0.028, -0.55 + (k % 3) * 0.03, k % 2 ? 0x8a6a48 : 0x9a7452, 0.4);
  F.fig(0.2, -0.3, cloth(2, 2), -1.2, false, 'run');
  F.fig(0.05, 0.25, cloth(2, 3), 0.3);
  F.add(new THREE.ConeGeometry(0.015, 0.05, 5).rotateZ(Math.PI / 2), 0.12, 0.1, 0.25, 0xf0e0d0);
  pataka(F, 0.7, -0.55, -0.4, 0.9);
  vaa(F, -0.72, 0.5, Math.PI / 2, 0.36, P1.carved);
  torch(T, 0.2, 0.8, 0.26);
  gull(F, -0.62, 0.03, -0.62, 1); gull(F, 0.3, 1.1, -0.6, 0.8, true);
  bush(F, 0.85, -0.85, 1, 0xd8484a);
}

/** Industriel : la tour de chaux de corail à bandes bleu de nuit, sa galerie, sa lanterne et sa coupole verte, le logis */
function lighthouse3(F: Fr, o: ModelOpts) {
  const seed = 720 + o.v, X = -0.2, Z = -0.15;
  headland(F, X, Z, 0xc9bd9c, seed);
  // le socle de basalte, la tour à huit pans qui s'affine, ses bandes bleu de nuit et ses frises de tapa peintes
  F.cyl(0.28, 0.31, 0.2, 8, X, 0, Z, P0.basalt);
  F.cyl(0.29, 0.29, 0.02, 8, X, 0.18, Z, P0.basaltL);
  const base = 0.2, h = 1.5, r0 = 0.2, r1 = 0.11, n = 8;
  for (let i = 0; i < n; i++) {
    const ya = base + (i * (h - base)) / n, yb = base + ((i + 1) * (h - base)) / n, ra = r0 + (r1 - r0) * (i / n), rb = r0 + (r1 - r0) * ((i + 1) / n);
    F.add(new THREE.CylinderGeometry(rb, ra, yb - ya, 8).translate(0, (yb - ya) / 2, 0), X, ya, Z, i === 2 || i === 5 ? P1.nightBlue : dark(P3.lime, 0.97 + (i % 2) * 0.03));
    if (i === 2 || i === 5) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, rr = (ra + rb) / 2 + 0.003; F.add(new THREE.CircleGeometry(0.012, 3).rotateZ(k % 2 ? Math.PI / 2 : -Math.PI / 2).rotateY(a), X + Math.sin(a) * rr, ya + (yb - ya) * 0.5, Z + Math.cos(a) * rr, k % 2 ? P0.tapa : P0.tapaBrown); }
  }
  // les fenêtres en hauteur, la porte et son perron, la plaque
  for (const [y, a] of [[0.55, 0.3], [0.9, -0.4], [1.2, 0.2]]) { const rr = r0 + (r1 - r0) * ((y - base) / (h - base)); F.box(0.03, 0.05, 0.01, X + Math.sin(a) * rr, y, Z + Math.cos(a) * rr, P3.win, a, true); }
  F.box(0.08, 0.13, 0.02, X, 0.2, Z + r0 - 0.005, P3.paintGreen);
  F.box(0.12, 0.03, 0.1, X, 0.17, Z + r0 + 0.04, P0.basaltL);
  // la galerie de fonte, sa rambarde à balustres, la lanterne vitrée et ses montants, la coupole verte et sa girouette
  const top = h;
  F.cyl(0.17, 0.12, 0.04, 10, X, top, Z, P3.iron);
  F.cyl(0.17, 0.17, 0.012, 10, X, top + 0.04, Z, dark(P3.iron, 0.8));
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; F.box(0.005, 0.07, 0.005, X + Math.sin(a) * 0.16, top + 0.052, Z + Math.cos(a) * 0.16, 0x2a2c30); }
  F.add(new THREE.TorusGeometry(0.16, 0.005, 3, 14).rotateX(Math.PI / 2), X, top + 0.12, Z, 0x2a2c30);
  F.cyl(0.095, 0.095, 0.03, 10, X, top + 0.052, Z, P3.paintGreen);
  F.cyl(0.085, 0.085, 0.14, 10, X, top + 0.082, Z, P3.win, true);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; F.box(0.008, 0.14, 0.008, X + Math.sin(a) * 0.087, top + 0.082, Z + Math.cos(a) * 0.087, 0x2a2c30); }
  F.cyl(0.035, 0.035, 0.08, 8, X, top + 0.11, Z, 0xfff0c8, true);
  F.add(new THREE.SphereGeometry(0.1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), X, top + 0.222, Z, P3.paintGreen);
  F.cyl(0.004, 0.004, 0.14, 4, X, top + 0.32, Z, 0x2a2c30);
  F.box(0.07, 0.006, 0.004, X, top + 0.4, Z, P3.paintRust);
  K.beam?.(X, top + 0.15, Z, 0xfff0c8, 0.085);
  // le logis du gardien : chaux, toit de tôle rouille, véranda à poteaux sculptés, citerne, jardin et clôture chaulée
  const G = F.sub(0.5, 0, 0.42);
  G.box(0.6, 0.04, 0.5, 0, 0, 0, P0.basaltL);
  G.box(0.5, 0.2, 0.3, 0, 0.04, -0.05, P3.lime);
  tapa(G, 0, 0.21, 0.102, 0.48, 0.02);
  ironRoof(G.sub(0, 0.24, -0.05), 0.28, 0.2, 0.2, P3.paintRust);
  G.box(0.54, 0.01, 0.12, 0, 0.04, 0.16, P0.post);
  for (const x of [-0.24, -0.08, 0.08, 0.24]) carvedPost(G, x, 0.21, 0.18, 0.008, false);
  G.add(new THREE.BoxGeometry(0.56, 0.01, 0.14).translate(0, 0, 0.07), 0, 0.22, 0.1, P3.paintRust, 0, false, 0, 0.3);
  for (const x of [-0.15, 0.15]) G.box(0.07, 0.08, 0.01, x, 0.1, 0.101, P3.win, 0, true);
  G.box(0.07, 0.14, 0.012, 0, 0.04, 0.101, P1.carvedD);
  G.box(0.02, 0.03, 0.02, 0.2, 0.15, 0.2, LAMP, 0, true);
  waterTank(F, 0.85, 0.1, P3.paintGreen, 0.9);
  for (let i = 0; i < 9; i++) F.box(0.014, 0.07, 0.01, 0.12 + i * 0.095, 0, 0.82, P3.lime);
  F.box(0.8, 0.01, 0.008, 0.5, 0.05, 0.82, P3.lime);
  bush(F, 0.3, 0.75, 1); bush(F, 0.7, 0.75, 1, 0xf4f0e8);
  // le gardien et sa femme, la chèvre de bois du canot, les poules, le cocotier
  F.fig(0.25, -0.05, cloth(3, 1), -0.8);
  F.fig(0.6, 0.72, cloth(3, 2), Math.PI, true);
  canoeOnTrestles(F, -0.65, 0.55, Math.PI / 2, 0.34, P3.paintBlue);
  hen(F, 0.85, 0.5, 0.3); hen(F, 0.9, 0.58, 2.1, 0xe8e0d0);
  F.palm(0.85, -0.8, 0.66);
  streetLamp(F, 0.15, 0.25, 0.28);
  gull(F, -0.62, 0.03, -0.62, 1); gull(F, 0.2, 1.3, -0.5, 0.8, true);
  // le chemin de dalles de la tour au logis, le muret de pierres sèches au bord du cap
  for (let k = 0; k < 7; k++) F.add(new THREE.PlaneGeometry(0.07, 0.05).rotateX(-Math.PI / 2), X + 0.06 + k * 0.08, 0.021, Z + 0.3 + k * 0.012, k % 2 ? P0.basaltL : dark(P0.basaltL, 0.9), 0.2 * (k % 3));
  stoneLine(F, [[-0.52, 0.9], [-0.52, 0.3]], 0.06, 0.024, seed, 0.02);
  // le jardin du gardien : rangs de taro et de patates douces, la bêche plantée
  for (let r = 0; r < 3; r++) { F.box(0.42, 0.012, 0.05, 0.4, 0.016, -0.74 + r * 0.1, P2.earth); for (let k = 0; k < 6; k++) F.sphere(0.018 + (k % 2) * 0.004, 0.22 + k * 0.07, 0.04, -0.74 + r * 0.1, r === 1 ? 0x4a7a3a : LEAF, 0.8); }
  F.cyl(0.003, 0.003, 0.1, 3, 0.66, 0.02, -0.64, P0.postD); F.box(0.02, 0.03, 0.004, 0.66, 0.0, -0.64, P3.iron);
  // le mât de signaux et ses pavillons de code, la cloche de brume sur son portique
  F.cyl(0.006, 0.008, 0.5, 4, 0.75, 0.02, -0.3, P3.lime);
  F.box(0.16, 0.006, 0.006, 0.75, 0.42, -0.3, P3.lime);
  for (let k = 0; k < 4; k++) F.box(0.004, 0.03, 0.04, 0.69 + (k % 2) * 0.12, 0.38 - Math.floor(k / 2) * 0.05, -0.32, [P1.nightBlue, 0xd8484a, 0xe0b04a, 0xf4f0e8][k]);
  for (const s of [-1, 1]) F.cyl(0.004, 0.004, 0.16, 4, 0.2 + s * 0.05, 0.02, -0.36, 0x2a2c30);
  F.box(0.12, 0.006, 0.006, 0.2, 0.18, -0.36, 0x2a2c30);
  F.add(new THREE.ConeGeometry(0.026, 0.04, 8, 1, true), 0.2, 0.15, -0.36, 0xb8903a);
  // le linge qui sèche entre deux perches
  for (const x of [0.6, 0.98]) F.cyl(0.003, 0.003, 0.16, 3, x, 0.02, -0.12, P0.postD);
  F.box(0.38, 0.002, 0.002, 0.79, 0.17, -0.12, 0xd8d0c0);
  for (let k = 0; k < 4; k++) F.box(0.05, 0.05 + (k % 2) * 0.02, 0.003, 0.66 + k * 0.085, 0.13 - (k % 2) * 0.02, -0.12, [P0.tapa, P1.nightBlue, 0xe8e0d0, 0xd8484a][k]);
  hen(F, 0.8, 0.62, 1.2, 0x6a4a2a);
}

/** Futuriste : la tour de nacre, coques tressées empilées, nervures en spirale, compas d'étoiles et sa lanterne de perle */
function lighthouse5(F: Fr, o: ModelOpts) {
  const seed = 750 + o.v, X = -0.2, Z = -0.15;
  headland(F, X, Z, 0xdfe0e6, seed);
  // le pavillon de base sur pilotis, puis les coques empilées qui s'affinent
  stilts(F, X, Z, 0, 0.26, 0.12, P5.shellD, 0.014, 4);
  F.cyl(0.3, 0.3, 0.02, 12, X, 0.12, Z, P5.shellD);
  let y = 0.14;
  for (let k = 0; k < 5; k++) {
    const R = 0.22 - k * 0.025, H = 0.26 - k * 0.02;
    nacreShell(F, X, y, Z, 0, R, H, P5.shell, { neon: k % 2 === 0 });
    y += H * 0.92;
  }
  // les nervures tressées qui montent en spirale
  for (let s = 0; s < 4; s++) for (let k = 0; k < 6; k++) {
    const a0 = s * (Math.PI / 2) + k * 0.4, a1 = a0 + 0.4, y0 = 0.14 + k * 0.22, y1 = y0 + 0.22, r0 = 0.23 - k * 0.022, r1 = 0.23 - (k + 1) * 0.022;
    spar(F, [X + Math.cos(a0) * r0, y0, Z + Math.sin(a0) * r0], [X + Math.cos(a1) * r1, y1, Z + Math.sin(a1) * r1], 0.008, P5.weave, 4);
  }
  // la lanterne de verre perle, le compas d'étoiles (couronne de piliers et anneaux de néon), la pointe
  const top = y;
  F.cyl(0.1, 0.1, 0.02, 10, X, top, Z, P5.shellD);
  F.cyl(0.07, 0.07, 0.14, 10, X, top + 0.02, Z, P5.pearlGlass, true);
  F.cyl(0.03, 0.03, 0.1, 8, X, top + 0.04, Z, P5.neon2, 'neon');
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; F.cyl(0.005, 0.006, 0.18 + (k % 2) * 0.06, 4, X + Math.cos(a) * 0.14, top, Z + Math.sin(a) * 0.14, P5.shell); F.sphere(0.008, X + Math.cos(a) * 0.14, top + 0.19 + (k % 2) * 0.06, Z + Math.sin(a) * 0.14, P5.neon2, 1); }
  F.add(new THREE.TorusGeometry(0.14, 0.005, 3, 18).rotateX(Math.PI / 2), X, top + 0.16, Z, P5.neon, 0, 'neon');
  F.add(new THREE.TorusGeometry(0.1, 0.004, 3, 14).rotateX(Math.PI / 2 - 0.3), X, top + 0.2, Z, P5.neon, 0, 'neon');
  F.add(new THREE.SphereGeometry(0.075, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), X, top + 0.16, Z, P5.shell);
  F.cyl(0.003, 0.008, 0.18, 5, X, top + 0.23, Z, P5.shellD);
  K.beam?.(X, top + 0.1, Z, 0xfff0d8, 0.1);
  // les voiles solaires en éventail au pied, le jardin de coraux, les lanternes, les gens, le drone de veille
  solarSail(F, X + 0.32, 0.12, Z - 0.05, 0.4, 0.7); solarSail(F, X - 0.3, 0.12, Z + 0.2, 0.36, -0.8);
  const G = F.sub(0.5, 0, 0.45);
  stilts(G, 0, 0, 0.3, 0.2, 0.06, P5.shellD, 0.01);
  nacreShell(G, 0, 0.06, 0, 0.3, 0.22, 0.26);
  G.box(0.14, 0.1, 0.01, 0, 0.08, 0.215, P5.pearlGlass, 0, true);
  coralGarden(F, 0.55, -0.45, 0.16, seed, 9);
  for (let k = 0; k < 6; k++) F.sphere(0.024, 0.2 + (k % 3) * 0.1, 0.03, 0.85 + Math.floor(k / 3) * 0.08, k % 2 ? P5.algae : dark(P5.algae, 0.8), 0.7);
  for (const [x, z] of [[0.15, 0.05], [0.85, 0.05], [0.85, 0.85]] as number[][]) shellLamp(F, x, z, 0.26);
  F.fig(0.2, 0.25, cloth(5, 1), -0.6);
  F.fig(0.7, 0.85, cloth(5, 2), Math.PI);
  kid(F, 0.4, -0.1, cloth(5, 3), 1.8);
  F.box(0.05, 0.01, 0.05, 0.3, 0.9, -0.5, P5.shellD);
  for (const s of [-1, 1]) for (const t of [-1, 1]) F.cyl(0.012, 0.012, 0.003, 8, 0.3 + s * 0.03, 0.91, -0.5 + t * 0.03, P5.neon, 'neon');
  F.palm(0.85, -0.85, 0.62);
  gull(F, -0.62, 0.03, -0.62, 1); gull(F, 0.3, 1.4, 0.3, 0.8, true);
  // le compas d'étoiles au sol, où la navigatrice montre aux enfants les maisons des étoiles
  F.add(new THREE.TorusGeometry(0.13, 0.006, 3, 18).rotateX(Math.PI / 2), 0.12, 0.024, 0.62, P5.neon, 0, 'neon');
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; F.cyl(0.008, 0.01, 0.04 + (k % 2) * 0.03, 5, 0.12 + Math.cos(a) * 0.13, 0.02, 0.62 + Math.sin(a) * 0.13, P5.shell); F.sphere(0.008, 0.12 + Math.cos(a) * 0.13, 0.07 + (k % 2) * 0.03, 0.62 + Math.sin(a) * 0.13, P5.neon2, 1); }
  F.fig(0.12, 0.62, cloth(5, 4), 0.6);
  kid(F, 0.04, 0.5, cloth(5, 0), 0.4, 'idle'); kid(F, 0.22, 0.52, cloth(5, 2), -0.5, 'cheer');
  // les bancs de nacre, les séchoirs d'algues, la passerelle lumineuse qui descend du cap
  for (const [x, z, r] of [[0.35, 0.2, 0.3]] as number[][]) { F.box(0.16, 0.012, 0.05, x, 0.05, z, P5.shell, r); for (const s of [-1, 1]) F.box(0.012, 0.05, 0.04, x + Math.cos(r) * s * 0.06, 0, z - Math.sin(r) * s * 0.06, P5.shellD, r); }
  for (const x of [0.62, 0.86]) { for (const s of [-1, 1]) F.cyl(0.004, 0.004, 0.18, 4, x + s * 0.08, 0.02, 0.0, P5.shellD); F.box(0.17, 0.004, 0.004, x, 0.19, 0.0, P5.shellD); for (let k = 0; k < 5; k++) F.box(0.012, 0.09 + (k % 2) * 0.03, 0.004, x - 0.06 + k * 0.03, 0.1 - (k % 2) * 0.03, 0.0, k % 2 ? P5.algae : dark(P5.algae, 0.8)); }
  for (let k = 0; k < 6; k++) F.box(0.12, 0.012, 0.07, -0.58, 0.03, 0.2 + k * 0.12, k % 2 ? P5.shell : P5.shellD);
  for (const s of [-1, 1]) F.box(0.004, 0.004, 0.7, -0.58 + s * 0.06, 0.07, 0.5, P5.neon, 0, 'neon');
}

// ---------- La halle aux poissons (fishmarket) ----------

/** Médiéval (pā) : la halle aux poissons, grande maison ouverte sur sa terrasse, poissons sur les nattes, fumoir, pirogues */
function fishmarket2(F: Fr, o: ModelOpts) {
  const seed = 810 + o.v;
  K.trampled(F.p, 0, 0.3, 0.7, seed);
  sand(F.sub(0, 0, 0.45), seed, 6, 0.7, P0.sand);
  terrace(F, 0, -0.42, 1.6, 0.9, 0.06, seed, true);
  const T = F.sub(0, 0.06, 0);
  // la halle : un grand abri à pignon ouvert, ses poteaux rouges ; les nattes et les poissons rangés dessous, les pendus
  for (const x of [-0.6, -0.15, 0.3]) for (const z of [-0.72, -0.18]) T.cyl(0.012, 0.014, 0.2, 5, x, 0, z, PA.red);
  for (const z of [-0.72, -0.18]) T.rod(0.012, 0.96, -0.15, 0.2, z, PA.plankD);
  T.add(new THREE.BoxGeometry(1.0, 0.012, 0.62).rotateX(0.08), -0.15, 0.215, -0.45, P1.mat);
  for (let k = 0; k < 6; k++) T.add(new THREE.BoxGeometry(0.012, 0.006, 0.62).rotateX(0.08), -0.6 + k * 0.18, 0.224, -0.45, dark(P1.mat, 0.78));
  for (const [x, z] of [[-0.45, -0.55], [-0.15, -0.55], [0.15, -0.55], [-0.45, -0.32], [-0.15, -0.32], [0.15, -0.32]] as number[][]) {
    T.box(0.22, 0.004, 0.14, x, 0.002, z, P1.mat);
    for (let k = 0; k < 2; k++) fish(T, x - 0.04 + k * 0.08, 0.006, z + (k % 2 ? 0.03 : -0.03), FISH[(k + Math.round(x * 10) + 6) % 6], 1.5, 0.85);
  }
  T.rod(0.004, 0.8, -0.15, 0.19, -0.66, P0.postD);
  for (let k = 0; k < 6; k++) fish(T, -0.48 + k * 0.13, 0.17, -0.66, FISH[k % 6], 0, 0.9, true);
  T.fig(-0.3, -0.42, cloth(2, 0), 0.3, true); T.fig(0.05, -0.44, cloth(2, 2), -0.6, true);
  // le fumoir : petit abri de palmes, les poissons sur les claies, la fumée ; le four de terre
  const S = T.sub(0.55, 0, -0.5);
  for (const [a, b] of [[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.1], [0.12, 0.1]]) S.cyl(0.008, 0.01, 0.16, 4, a, 0, b, P0.post);
  fareRoof(S, 0, 0.16, 0, 0.14, 0.15, 0.14, { segs: 3, ridge: false });
  S.box(0.2, 0.006, 0.16, 0, 0.08, 0, P0.bamboo);
  for (let k = 0; k < 3; k++) fish(S, -0.06 + k * 0.06, 0.086, 0, 0xa07a4a, 1.5, 0.8);
  S.flame(0, 0.0, 0, 0.6); S.smoke(0, 0.22, 0, 1);
  umu(T, 0.6, -0.15);
  // le whata : plate-forme haute sur quatre poteaux sculptés, à l'abri des chiens, où sèche le poisson sous un petit toit de roseaux
  const H = T.sub(-0.66, 0, -0.68, 0.3), hy = 0.42;
  for (const [a, b] of [[-0.09, -0.08], [0.09, -0.08], [-0.09, 0.08], [0.09, 0.08]]) { H.cyl(0.014, 0.017, hy, 5, a, 0, b, P1.carved); H.cyl(0.022, 0.022, 0.012, 5, a, hy * 0.45, b, PA.red); }
  H.box(0.24, 0.016, 0.22, 0, hy, 0, PA.plankD);
  for (const s of [-1, 1]) H.add(new THREE.BoxGeometry(0.16, 0.01, 0.26).rotateZ(s * 0.62), s * 0.06, hy + 0.13, 0, PA.reed);
  H.add(new THREE.BoxGeometry(0.016, 0.24, 0.02).rotateZ(0.4), 0.15, hy / 2, 0.1, P0.post);
  for (let k = 0; k < 4; k++) fish(H, -0.07 + k * 0.045, hy - 0.04, 0, FISH[(k + 2) % 6], 0, 0.85, true);
  for (let k = 0; k < 3; k++) fish(H, -0.05 + k * 0.05, hy + 0.02, 0.04, 0xa07a4a, 1.5, 0.8);
  // devant, sur le sable : les pirogues qui débarquent, les paniers, la file des porteurs, les marchandes et leurs clients
  vaa(F, -0.4, 0.82, 0.1, 0.42, P1.carved);
  vaa(F, 0.35, 0.86, -0.15, 0.38);
  for (const [x, z] of [[-0.25, 0.62], [0.2, 0.62], [0.5, 0.4]] as number[][]) basket(F, x, z, 1.2);
  F.fig(-0.32, 0.66, cloth(2, 1), Math.PI, false, 'run');
  F.fig(0.0, 0.45, cloth(2, 3), Math.PI * 0.9, false, 'run');
  F.fig(0.28, 0.7, cloth(2, 4), Math.PI);
  F.fig(-0.55, 0.15, cloth(2, 2), 0.6);
  F.fig(0.55, 0.2, cloth(2, 0), -0.8);
  for (const [x, z] of [[-0.45, 0.05], [0.4, 0.06]] as number[][]) { F.box(0.18, 0.004, 0.1, x, 0.002, z, LEAF); for (let k = 0; k < 3; k++) fish(F, x - 0.05 + k * 0.05, 0.006, z, FISH[k + 2], 1.5, 0.8); }
  fishRack(F, 0.72, 0.45, -1.2);
  fishNet(F, 0.05, 0.2, 0, 0.26);
  dog(F, 0.15, 0.2, 2.4, 0xc8a070);
  gourds(F, -0.78, -0.05, 3, seed);
  pig(F, -0.72, 0.75, 0.6);
  // les mouettes qui tournent, les torches, le cocotier
  gull(F, 0.1, 0.0, 0.8, 0.4); gull(F, -0.2, 0.0, 0.92, 2.2); gull(F, 0.3, 0.6, 0.3, 1.1, true); gull(F, -0.4, 0.75, 0.5, 2.8, true);
  for (const x of [-0.8, 0.8]) torch(F, x, 0.15, 0.28);
  F.palm(0.88, 0.9, 0.6);
}

/** Industriel : la criée, halle de chaux au toit de tôle arrondi sur poteaux sculptés, tables, bascule, étals, réverbères */
function fishmarket3(F: Fr, o: ModelOpts) {
  const seed = 820 + o.v;
  F.box(1.9, 0.02, 1.9, 0, 0, 0, 0xc8c0ae);
  for (let k = 1; k < 8; k++) F.add(new THREE.PlaneGeometry(1.88, 0.006).rotateX(-Math.PI / 2), 0, 0.0205, -0.95 + k * 0.237, dark(0xc8c0ae, 0.88));
  // la halle : pignons de chaux à frise de tapa, poteaux sculptés le long, grand toit de tôle arrondi peint
  const H = F.sub(0, 0.02, -0.3);
  for (const s of [-1, 1]) { H.box(0.06, 0.3, 0.7, s * 0.6, 0, 0, P3.lime); tapa(H.sub(s * 0.633, 0, 0), 0, 0.27, 0, 0.66, 0.022, Math.PI / 2); H.box(0.004, 0.1, 0.24, s * 0.632, 0.12, 0, P3.win, 0, true); }
  for (let k = 0; k < 5; k++) for (const t of [-1, 1]) carvedPost(H, -0.48 + k * 0.24, t * 0.33, 0.3, 0.012, false);
  H.box(1.24, 0.03, 0.04, 0, 0.3, 0.33, P3.lime); H.box(1.24, 0.03, 0.04, 0, 0.3, -0.33, P3.lime);
  ironRoof(H.sub(0, 0.33, 0), 0.9, 0.42, 0.3, P3.paintBlue);
  // l'horloge du pignon, l'enseigne au poisson
  H.cyl(0.05, 0.05, 0.012, 10, 0, 0.5, 0.36, P3.lime); H.add(new THREE.CylinderGeometry(0.04, 0.04, 0.004, 10).rotateX(Math.PI / 2), 0, 0.55, 0.37, 0xf4f0e8);
  H.box(0.003, 0.03, 0.003, 0, 0.56, 0.373, 0x2a2826); H.box(0.02, 0.003, 0.003, 0.008, 0.55, 0.373, 0x2a2826);
  // sous la halle : les tables carrelées et leur glace, les poissons, la bascule, les mareyeurs et les acheteurs
  for (const z of [-0.15, 0.15]) for (const x of [-0.36, 0.0, 0.36]) {
    H.box(0.26, 0.08, 0.14, x, 0, z, P3.limeD);
    H.box(0.26, 0.008, 0.14, x, 0.08, z, 0xe8f0f4);
    for (let k = 0; k < 4; k++) fish(H, x - 0.09 + k * 0.06, 0.088, z, FISH[(k + Math.round(x * 10) + Math.round(z * 10)) % 6], 1.5, 0.85);
  }
  H.box(0.06, 0.12, 0.05, 0.52, 0, 0.0, 0x3a3c40); H.box(0.1, 0.006, 0.08, 0.52, 0.12, 0.0, 0xc8a040); H.cyl(0.003, 0.003, 0.08, 4, 0.52, 0.126, 0.0, 0x3a3c40);
  for (const [x, z, r] of [[-0.36, 0.0, 0], [0.18, -0.02, Math.PI], [0.36, 0.28, 0.4], [-0.2, 0.3, 2.6], [0.05, 0.27, -0.4]] as number[][]) H.fig(x, z, cloth(3, Math.round((x + z) * 10)), r);
  // devant : les étals sous auvent (bananes, coquillages), les caisses, les barils de saumure, le vélo, la charrette
  stall(F, -0.55, 0.45, 0, 0xe0b04a, P3.paintRust, cloth(3, 1));
  stall(F, 0.55, 0.45, 0, 0xf0e6dc, P3.paintGreen, cloth(3, 2));
  for (const [x, z] of [[-0.15, 0.55], [-0.05, 0.6], [0.1, 0.55]] as number[][]) { F.box(0.1, 0.05, 0.07, x, 0.02, z, P0.post); for (let k = 0; k < 2; k++) fish(F, x - 0.02 + k * 0.04, 0.07, z, FISH[k + 3], 1.5, 0.7); }
  for (const [x, z] of [[0.75, -0.1], [0.82, -0.02], [0.78, 0.07]] as number[][]) barrel(F.sub(0, 0.02, 0), x, z);
  bike(F, -0.8, 0.2, P3.paintBlue, 1.1);
  const C = F.sub(0.2, 0.02, 0.82);
  for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 2), s * 0.08, 0.04, 0, 0x5a4a3a);
  C.box(0.15, 0.04, 0.12, 0, 0.05, 0, P0.post); C.box(0.004, 0.004, 0.2, 0, 0.06, 0.15, P0.postD);
  for (let k = 0; k < 3; k++) basket(C.sub(0, 0.09, 0), -0.04 + k * 0.04, 0, 0.7);
  // les réverbères, les mouettes, le chat, le cocotier, le banc
  for (const [x, z] of [[-0.85, 0.85], [0.85, 0.85], [-0.85, -0.85]] as number[][]) streetLamp(F.sub(0, 0.02, 0), x, z, 0.32);
  gull(F, 0.3, 0.6, 0.0, 0.4, true); gull(F, -0.4, 0.68, 0.3, 2.2, true); gull(F, 0.62, 0.36, -0.62, 1.2);
  F.sphere(0.014, -0.7, 0.03, -0.05, 0x3a3230, 0.8); F.sphere(0.009, -0.69, 0.05, -0.04, 0x3a3230);
  F.palm(0.88, -0.88, 0.62);
  F.fig(-0.4, 0.75, cloth(3, 3), 0.4); F.fig(0.6, 0.7, cloth(3, 4), -2.8);
  void seed;
}

/** Futuriste : le marché aquacole, grande coque de nacre ouverte sur pilotis, bassins de verre perle qui luisent, voiles solaires */
function fishmarket5(F: Fr, o: ModelOpts) {
  const seed = 850 + o.v;
  F.box(1.9, 0.02, 1.9, 0, 0, 0, P5.shellD);
  for (let k = 1; k < 8; k++) F.add(new THREE.PlaneGeometry(1.88, 0.006).rotateX(-Math.PI / 2), 0, 0.0205, -0.95 + k * 0.237, dark(P5.shellD, 0.9));
  // la grande coque ouverte (voûte tressée) sur ses pilotis, son verre perle en bandeau, son liseré violet
  const H = F.sub(0, 0.02, -0.3);
  stilts(H, 0, 0, 0.8, 0.4, 0.22, P5.shellD, 0.014, 3);
  shell(H, 0, 0.22, 0, 0.8, [[0.44, 0], [0.42, 0.08], [0.32, 0.18], [0.14, 0.24], [0, 0.25]], P5.shell, { segs: 6 });
  shell(H, 0, 0.21, 0, 0.8, [[0.445, 0], [0.445, 0.012]], P5.neon, { segs: 6, glow: 'neon' });
  for (const f of [0.08, 0.17]) shell(H, 0, 0.22 + f, 0, 0.8, [[f < 0.1 ? 0.425 : 0.33, 0], [f < 0.1 ? 0.42 : 0.32, 0.008]], dark(P5.shell, 0.86), { segs: 6 });
  // sous la coque : les bassins de verre perle qui luisent, les poissons dedans, les coraux, les vendeurs
  for (const [x, z] of [[-0.45, -0.1], [-0.15, 0.1], [0.15, -0.1], [0.45, 0.1]] as number[][]) {
    H.cyl(0.1, 0.1, 0.1, 12, x, 0, z, P5.pearlGlass, true);
    H.cyl(0.104, 0.104, 0.012, 12, x, 0.1, z, P5.shellD);
    H.add(new THREE.TorusGeometry(0.104, 0.003, 3, 12).rotateX(Math.PI / 2), x, 0.112, z, P5.neon, 0, 'neon');
    for (let k = 0; k < 3; k++) fish(H, x + Math.cos(k * 2.1) * 0.05, 0.08, z + Math.sin(k * 2.1) * 0.05, FISH[(k + Math.round(x * 10)) % 6], k * 2.1 + 1.5, 0.7);
    coralGarden(H.sub(0, 0.02, 0), x, z, 0.05, seed + Math.round(x * 10), 3);
  }
  for (const [x, z, r] of [[-0.3, -0.3, 0.4], [0.3, 0.3, -2.6], [0.0, -0.32, 0], [0.55, -0.3, -0.6]] as number[][]) H.fig(x, z, cloth(5, Math.round((x - z) * 10)), r);
  // devant : les étals tressés (algues, coquillages, poissons sur la nacre), les clients, les bacs d'algues
  for (const x of [-0.5, 0.0, 0.5]) {
    F.box(0.24, 0.07, 0.12, x, 0.02, 0.42, P5.weave);
    F.box(0.24, 0.006, 0.12, x, 0.09, 0.42, P5.shell);
    F.box(0.004, 0.012, 0.12, x + 0.12, 0.08, 0.42, P5.neon, 0, 'neon');
    for (let k = 0; k < 3; k++) fish(F, x - 0.07 + k * 0.07, 0.096, 0.42, FISH[(k + 2) % 6], 1.5, 0.75);
    F.fig(x, 0.32, cloth(5, Math.round(x * 10) + 3), 0);
  }
  F.fig(-0.3, 0.7, cloth(5, 0), Math.PI, false, 'run'); F.fig(0.25, 0.68, cloth(5, 2), -2.8); kid(F, 0.65, 0.75, cloth(5, 4), 2.4);
  for (let k = 0; k < 5; k++) { F.box(0.16, 0.06, 0.06, -0.8, 0.02, -0.7 + k * 0.12, P5.shellD); for (let i = 0; i < 4; i++) F.cyl(0.004, 0.004, 0.06 + hash2(i, k, seed) * 0.05, 3, -0.86 + i * 0.04, 0.08, -0.7 + k * 0.12, P5.algae); }
  // les voiles solaires, les lanternes en coquille, le drone livreur, le compas d'étoiles au sol
  solarSail(F, 0.82, 0.02, -0.7, 0.5, 0.5); solarSail(F, 0.85, 0.02, -0.2, 0.4, -0.4);
  for (const [x, z] of [[-0.85, 0.85], [0.85, 0.85], [0.85, 0.3]] as number[][]) shellLamp(F, x, z, 0.3);
  F.box(0.06, 0.012, 0.06, -0.2, 0.62, 0.7, P5.shellD);
  for (const s of [-1, 1]) for (const t of [-1, 1]) F.cyl(0.016, 0.016, 0.003, 8, -0.2 + s * 0.04, 0.632, 0.7 + t * 0.04, P5.neon, 'neon');
  F.add(new THREE.CapsuleGeometry(0.02, 0.04, 2, 6).rotateZ(Math.PI / 2), -0.2, 0.58, 0.7, P5.weave);
  F.add(new THREE.TorusGeometry(0.16, 0.006, 3, 18).rotateX(Math.PI / 2), 0, 0.024, 0.75, P5.neon, 0, 'neon');
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; F.add(new THREE.CircleGeometry(0.02, 3).rotateX(-Math.PI / 2), Math.cos(a) * 0.12, 0.024, 0.75 + Math.sin(a) * 0.12, P1.nacre, -a); }
  gull(F, 0.3, 0.6, 0.0, 0.4, true); gull(F, -0.5, 0.7, -0.2, 2.2, true);
  bush(F, -0.88, 0.88, 1, 0xf4f0e8);
  // les auvents de nacre des étals, sur leurs deux perches, la bascule, les poissons pendus
  for (const x of [-0.5, 0.0, 0.5]) {
    for (const s of [-1, 1]) F.cyl(0.005, 0.005, 0.26, 4, x + s * 0.11, 0.02, 0.36, P5.shellD);
    shell(F.sub(x, 0.28, 0.42), 0, 0, 0, 0.2, [[0.08, -0.02], [0.05, 0.02], [0, 0.03]], P5.shell, { segs: 3, ry: Math.PI / 2 });
    F.box(0.22, 0.004, 0.004, x, 0.26, 0.36, P5.neon, 0, 'neon');
    for (let k = 0; k < 3; k++) fish(F, x - 0.06 + k * 0.06, 0.2, 0.36, FISH[(k + 4) % 6], 0, 0.8, true);
  }
  F.cyl(0.04, 0.04, 0.006, 10, 0.72, 0.1, 0.5, P5.shell); F.cyl(0.006, 0.008, 0.08, 5, 0.72, 0.02, 0.5, P5.shellD); F.box(0.06, 0.02, 0.004, 0.72, 0.06, 0.505, P5.pearlGlass, 0, true);
  // les clients, les paniers d'algues et de coquillages qu'on emporte, l'enfant et le chien
  F.fig(-0.6, 0.62, cloth(5, 1), 0.4); F.fig(0.45, 0.62, cloth(5, 3), -2.2, false, 'run');
  for (const [x, z] of [[-0.68, 0.62], [0.36, 0.6], [-0.1, 0.6]] as number[][]) { F.cyl(0.024, 0.018, 0.03, 6, x, 0.02, z, P5.weave); for (let k = 0; k < 3; k++) F.sphere(0.009, x - 0.01 + k * 0.01, 0.055, z, k % 2 ? P5.algae : 0xe8d8c8); }
  dog(F, -0.45, 0.82, 2.0, 0xd8c8a8);
}

/** Les âges de chaque sorte de la vague 4 ; une case vide : le modèle européen recoloré (bible, section 8) */
const DRAW: Partial<Record<KindId, ((F: Fr, o: ModelOpts) => void)[]>> = {
  pier: [pier0, pier1, pier2, pier3, undefined!, pier5],
  harbor: [undefined!, harbor1, harbor2, harbor3, undefined!, harbor5],
  shipyard: [undefined!, undefined!, shipyard2, shipyard3, undefined!, shipyard5],
  lighthouse: [undefined!, undefined!, lighthouse2, lighthouse3, undefined!, lighthouse5],
  fishmarket: [undefined!, undefined!, fishmarket2, fishmarket3, undefined!, fishmarket5],
};

export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  const d = DRAW[kind]?.[age];
  // (le port resté en 2 × 2 d'une vieille partie : son propre modèle, à tous les âges)
  if (kind === 'harbor' && size < 3) { if (age < 1) return false; harborSmall(F, age, o); return true; }
  if (!d) return false;
  d(F, o);
  return true;
}

