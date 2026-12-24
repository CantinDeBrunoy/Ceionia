import * as THREE from 'three';
import type { KindId } from '../../../build/catalog';
import type { ModelOpts } from '../../models';
import { hash2 } from '../../../core/rng';
import { TEAM_FLAG } from '../../teamPaint';
import { Fr, K, LAMP, P0, P1, P2, P3, P4, P5, WATER, bush, carvedPost, cloth, dark, drum, fareBody, hullRoof, ironRoof, nacreShell, paepae, shell, stilts, tapa, torch } from './kit';
import { doubleCanoe as paCanoe } from './pa';
import { bike, canoeOnTrestles, coralGarden, dog, flowerBed, kid, shellLamp, surfboards } from './vie';

/**
 * Vague 3 des Mahina : la résidence du grand chef qu'on garde à travers les âges (palais du roi, puis musée des
 * voyages). Le lieu de soins, l'école et le moulin, à la norme de détail, sont dans `maquette/`. En 2 × 2 : origine au centre
 * du lot, façade vers +z, le lot va de -1 à 1. Paires et noms : `src/civ-mahina/vague3.ts`
 */

const OIL = 0xd8b04a;

// ---------- Petites pièces de la vague ----------

/** Cordyline (ti), la plante des jardins de remèdes : tige fine, touffe de feuilles pourpres ou vertes */
function ti(F: Fr, u: number, w: number, h = 0.14, red = true) {
  F.cyl(0.004, 0.005, h, 3, u, 0, w, P0.postD);
  const c = red ? 0x6e2c3a : 0x4f8a3e;
  F.add(new THREE.ConeGeometry(0.03, 0.06, 5), u, h - 0.01, w, c);
  F.add(new THREE.ConeGeometry(0.024, 0.04, 5).rotateX(Math.PI), u, h - 0.012, w, dark(c, 0.8));
}

/** Réverbère de l'âge de la vapeur : fût noir, lanterne qui luit la nuit, chapeau */
function gasLamp(F: Fr, u: number, w: number, h = 0.34) {
  F.cyl(0.006, 0.01, h, 4, u, 0, w, P2.lashBlack);
  F.box(0.034, 0.045, 0.034, u, h, w, LAMP, 0, true);
  F.add(new THREE.ConeGeometry(0.03, 0.025, 4), u, h + 0.058, w, P2.lashBlack, Math.PI / 4);
}

/** Lampadaire du Moderne : mât d'acier, tête plate */
function modernLamp(F: Fr, u: number, w: number, h = 0.36) {
  F.cyl(0.006, 0.008, h, 4, u, 0, w, P4.steel);
  F.box(0.05, 0.014, 0.05, u, h, w, LAMP, 0, true);
}

/** Les côtes de bois lamellé qui enjambent un toit en coque (`hullRoof` du kit, même profil), à chaque x de `xs` */
function hullRibs(G: Fr, u: number, v: number, w: number, xs: number[], R: number, H: number, c = P4.glulamD) {
  const prof = [[R, 0], [R * 0.9, H * 0.32], [R * 0.58, H * 0.73], [R * 0.2, H * 0.95], [0, H]];
  for (const x of xs) for (const t of [-1, 1]) for (let k = 0; k + 1 < prof.length; k++) {
    const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], dz = t * (r1 - r0), dy = y1 - y0, L = Math.hypot(dz, dy);
    G.add(new THREE.BoxGeometry(0.016, 0.012, L).translate(0, 0.008, L / 2), u + x, v + y0, w + t * (r0 + 0.004), c, 0, false, 0, Math.atan2(-dy, dz));
  }
}

/** Mât et drapeau de l'île (à partir de la vapeur) */
function flag(F: Fr, u: number, w: number, h = 0.8, pole = P3.lime) {
  F.cyl(0.008, 0.011, h, 4, u, 0, w, pole);
  F.sphere(0.014, u, h, w, OIL);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.02, z], [0, 1, 0], 0.5, 0.7);
  sw.box(0.18, 0.11, 0.004, 0.09, -0.11, 0, TEAM_FLAG);
}

/** Banc de bois peint ou de lattes, son dossier */
function bench(F: Fr, u: number, w: number, ry: number, c: number) {
  const G = F.sub(u, 0, w, ry);
  G.box(0.2, 0.012, 0.05, 0, 0.035, 0, c);
  G.box(0.2, 0.04, 0.008, 0, 0.05, -0.024, c);
  for (const s of [-1, 1]) G.box(0.012, 0.035, 0.04, s * 0.085, 0, 0, dark(c, 0.7));
}

// ---------- Le lieu de soins ----------

// ---------- L'école ----------

// ---------- La résidence du grand chef, qu'on garde à travers les âges ----------

/** Les trois gradins de basalte de la résidence, l'escalier ; rend la hauteur du dessus */
function chiefBase(F: Fr, seed: number, top = P1.coralD, tiers = 3): number {
  const T: [number, number, number, number][] = [[1.84, 1.36, -0.22, 0.07], [1.44, 1.0, -0.36, 0.07], [1.04, 0.7, -0.46, 0.07]];
  let y = 0;
  for (let i = 0; i < tiers; i++) {
    const [wd, d, w, h] = T[i];
    paepae(F.sub(0, y, 0), 0, w, wd, d, h, seed + i, i === tiers - 1 ? top : P0.basaltL, false);
    F.box(wd + 0.008, 0.012, d + 0.008, 0, y + h - 0.012, w, i % 2 ? P1.coral : P1.coralD);
    F.box(0.26 - i * 0.02, 0.07, 0.07, 0, y, w + d / 2 + 0.035, P0.basaltL);
    y += h;
  }
  return y;
}

/** Les deux grands poteaux gardiens au pied de l'escalier : sobres, gardés à tous les âges */
function guardians(F: Fr, h = 0.46) {
  for (const s of [-1, 1]) carvedPost(F, s * 0.24, 0.6, h, 0.026);
}

/** Plumes rouges et jaunes des grands chefs, corail blanc de la cour du marae */
const FEATHER_R = 0xb8302a, FEATHER_Y = 0xf0c040, CORAL_W = 0xece6d6;

/** Kāhili : l'étendard de plumes des chefs, un haut cylindre de plumes rouges et jaunes au bout de sa perche */
function kahili(F: Fr, u: number, w: number, h: number) {
  F.cyl(0.006, 0.008, h, 4, u, 0, w, P1.carvedD);
  F.cyl(0.03, 0.026, h * 0.22, 7, u, h * 0.8, w, FEATHER_R);
  F.cyl(0.032, 0.032, 0.014, 7, u, h * 0.86, w, FEATHER_Y);
  F.sphere(0.024, u, h * 1.02, w, FEATHER_R, 0.8);
}

/** La flamme de plumes : une perche sculptée et sa longue bande rouge à liserés jaunes qui flotte au vent */
function featherStreamer(F: Fr, u: number, w: number, h: number) {
  F.cyl(0.008, 0.01, h, 4, u, 0, w, P1.carvedD);
  F.sphere(0.016, u, h, w, FEATHER_Y);
  const [x, z] = F.at(u, w), sw = K.sway([x, F.y + h - 0.03, z], [0, 1, 0], 0.4, 0.8);
  sw.box(0.012, 0.32, 0.05, 0.01, -0.33, 0.03, FEATHER_R);
  for (const y of [-0.33, -0.18, -0.03]) sw.box(0.014, 0.014, 0.052, 0.01, y, 0.03, FEATHER_Y);
}

/** Un tiki de pierre : le corps trapu, la grosse tête, les yeux de nacre */
function stoneTiki(F: Fr, u: number, w: number, h: number) {
  F.cyl(0.03, 0.034, h * 0.55, 6, u, 0, w, P0.basaltL);
  F.box(0.07, h * 0.42, 0.06, u, h * 0.55, w, P0.basaltL);
  F.box(0.074, 0.012, 0.064, u, h * 0.95, w, P0.basalt);
  for (const s of [-1, 1]) F.box(0.022, 0.016, 0.004, u + s * 0.018, h * 0.8, w + 0.031, P1.nacre);
  F.box(0.04, 0.012, 0.006, u, h * 0.66, w + 0.031, P0.basalt);
}

/** Un garde du chef, debout, sa cape de plumes rouges bordée de jaune sur le dos et sa lance */
function capedGuard(F: Fr, u: number, w: number, ry: number, up = 0) {
  F.fig(u, w, cloth(2, 3), ry, false, 'idle', up);
  const G = F.sub(u, up, w, ry);
  G.box(0.07, 0.09, 0.014, 0, 0.1, -0.03, FEATHER_R);
  G.box(0.074, 0.014, 0.016, 0, 0.1, -0.03, FEATHER_Y);
  G.cyl(0.004, 0.004, 0.3, 4, 0.04, 0, 0.02, P1.carvedD);
}

/**
 * Le marae du grand chef (Médiéval), sur le modèle de Mahaiatea (refait le 12 déc. 2026, l'auteur : « on dirait une
 * maison sur une colline ») : une large pyramide de six gradins bas de basalte, chaque marche coiffée de corail taillé,
 * l'escalier du milieu et ses tiki, la grande maison du chef au toit de palmes très haut, la cour de corail blanc
 */
function landmark2(F: Fr) {
  const seed = 3200, h = 0.065, w0 = -0.22;
  F.box(1.96, 0.01, 1.96, 0, 0, 0, CORAL_W);
  // les six gradins : le bloc de basalte, la marche de corail taillé qui le coiffe, les joints des pierres sur la face
  let y = 0.01;
  for (let i = 0; i < 6; i++) {
    const wd = 1.8 - i * 0.2, d = 1.38 - i * 0.16, front = w0 + d / 2;
    F.box(wd, h, d, 0, y, w0, i % 2 ? P0.basalt : dark(P0.basalt, 1.12));
    F.box(wd + 0.008, 0.012, d + 0.008, 0, y + h - 0.012, w0, i % 2 ? P1.coral : P1.coralD);
    const n = Math.round(wd / 0.26);
    for (let k = 1; k < n; k++) {
      const x = -wd / 2 + (k * wd) / n + (hash2(k, i, seed) - 0.5) * 0.04;
      if (Math.abs(x) < 0.14) continue;
      F.box(0.006, h - 0.016, 0.004, x, y + 0.004, front + 0.001, dark(P0.basalt, 0.7));
    }
    for (const s of [-1, 1]) F.box(0.004, h - 0.016, d * 0.5, s * (wd / 2 + 0.001), y + 0.004, w0 + (hash2(s, i, seed) - 0.5) * d * 0.3, dark(P0.basalt, 0.7));
    // l'escalier du milieu : une demi-marche de corail devant chaque gradin, ses deux rampes de basalte
    F.box(0.2, h * 0.5, 0.04, 0, y, front + 0.02, P1.coral);
    for (const s of [-1, 1]) F.box(0.03, h + 0.02, 0.08, s * 0.115, y, front + 0.01, P0.basaltL);
    y += h;
  }
  const top = y, wt = w0, front0 = w0 + 0.69;
  // les deux tiki de pierre au pied de l'escalier, les deux kāhili qui l'encadrent en haut
  for (const s of [-1, 1]) stoneTiki(F, s * 0.17, front0 + 0.08, 0.2);
  for (const s of [-1, 1]) kahili(F.sub(0, top, 0), s * 0.32, wt + 0.24, 0.42);
  // au sommet, la grande maison du chef : murs bas de bambou, poteaux sculptés, l'immense toit de palmes à deux pans
  // très raide, ses débords profonds, le faîtage lié de rouge et de noir ; la véranda devant, la frise de tapa
  const H = F.sub(0, top, wt - 0.06);
  H.box(0.62, 0.008, 0.46, 0, 0, 0.04, P1.mat);
  fareBody(H, 0.5, 0.11, 0.14, P0.bamboo, 0x2a2220, { roof: P0.thatch, R: 0.2, H: 0.6, lash: [P2.lashRed, P2.lashBlack], posts: P1.carved });
  for (const x of [-0.3, -0.1, 0.1, 0.3]) carvedPost(H, x, 0.2, 0.15, 0.012, false);
  tapa(H, 0, 0.12, 0.206, 0.7, 0.024);
  for (const s of [-1, 1]) { H.box(0.03, 0.06, 0.02, s * 0.3, 0.6, 0, P1.carvedD); H.sphere(0.018, s * 0.3, 0.65, 0, FEATHER_R); }
  // le chef sous la véranda, sa cape de plumes ; l'orateur à côté
  capedGuard(H, 0.02, 0.2, 0);
  H.fig(-0.16, 0.22, cloth(2, 1), 0.3, false, 'cheer');
  // sur les marches : deux gardes en cape de plumes, deux porteurs d'offrandes qui montent, les musiciens au pied
  for (const s of [-1, 1]) capedGuard(F, s * 0.2, w0 + 0.43, 0, 0.01 + h * 3);
  for (const [z, k] of [[front0 - 0.06, 1], [front0 - 0.22, 3]] as [number, number][]) {
    const up = 0.01 + h * k;
    F.fig(0.02, z, cloth(2, 2 + k), Math.PI, false, 'idle', up);
    F.box(0.06, 0.03, 0.05, 0.02, up + 0.24, z, P0.bamboo);
    F.sphere(0.022, 0.02, up + 0.28, z, 0xe0a040);
  }
  for (const s of [-1, 1]) { drum(F, s * 0.34, front0 + 0.12, 0.1); F.fig(s * 0.42, front0 + 0.14, cloth(2, 4 + s), -s * 1.2, true); }
  // la cour : les pierres dressées (unu) en rang, les flammes de plumes, les torches, les deux pirogues de cérémonie
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const x = s * (0.42 + i * 0.13), hh = 0.12 + hash2(i, s, seed) * 0.06;
    F.box(0.05, hh, 0.022, x, 0, front0 + 0.05, i % 2 ? P0.basaltL : P1.coral, (hash2(i, s + 3, seed) - 0.5) * 0.2);
  }
  for (const s of [-1, 1]) { featherStreamer(F, s * 0.92, front0 + 0.04, 0.62); featherStreamer(F, s * 0.92, w0 - 0.4, 0.55); }
  for (const s of [-1, 1]) { torch(F, s * 0.26, front0 + 0.22, 0.28); torch(F, s * 0.6, 0.86, 0.26); }
  for (const s of [-1, 1]) {
    canoeOnTrestles(F, s * 0.6, front0 + 0.3, 0, 0.6, P1.carved);
    // la haute proue et la poupe sculptées, relevées, et leur bande blanche de corail
    for (const e of [-1, 1]) F.box(0.016, 0.1, 0.03, s * 0.6 + e * 0.27, 0.07, front0 + 0.3, P1.carvedD, 0, false, -e * 0.35);
    F.box(0.4, 0.008, 0.044, s * 0.6, 0.08, front0 + 0.3, P1.nacre);
  }
  F.box(0.24, 0.004, 1 - front0, 0, 0.01, (front0 + 1) / 2, P1.coralD);
  // les palmiers aux angles de la cour
  for (const s of [-1, 1]) F.palm(s * 0.88, 0.86, 0.7);
}

function landmark3(F: Fr, v: number) {
  const seed = 3200, roof = [P3.paintRust, P3.paintGreen, P3.paintBlue][v % 3];
  // la cour du palais, sur les mêmes gradins de basalte que la résidence du grand chef
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  const y = chiefBase(F, seed, P1.coral);
  // le palais : deux étages de chaux et de bois peint, galeries sur tout le tour, toit de tôle arrondi aux deux bouts
  const G = F.sub(0, y, -0.5);
  G.box(0.86, 0.2, 0.3, 0, 0, 0, P3.lime);
  G.box(0.8, 0.18, 0.26, 0, 0.2, 0, P3.lime);
  G.box(0.98, 0.014, 0.5, 0, 0.2, 0.02, P0.post);
  for (const yy of [0, 0.2]) for (const x of [-0.27, -0.09, 0.09, 0.27]) {
    G.box(0.06, 0.11, 0.008, x, yy + 0.04, 0.152 - yy * 0.1, P3.win, 0, true);
    for (const t of [-1, 1]) G.box(0.026, 0.11, 0.006, x + t * 0.046, yy + 0.04, 0.154 - yy * 0.1, P3.paintGreen);
  }
  // les galeries : poteaux fins, balustrade, et la frise de tapa peinte sous l'égout
  for (let k = 0; k < 8; k++) { const x = -0.46 + k * 0.1314; G.box(0.014, 0.2, 0.014, x, 0, 0.26, P3.lime); G.box(0.012, 0.18, 0.012, x, 0.214, 0.26, P3.lime); }
  G.box(0.94, 0.04, 0.008, 0, 0.234, 0.264, P3.limeD);
  for (let k = 0; k < 18; k++) G.box(0.006, 0.04, 0.006, -0.44 + k * 0.052, 0.214, 0.264, P3.lime);
  G.add(new THREE.BoxGeometry(1.0, 0.01, 0.14).translate(0, 0, 0.07), 0, 0.2, 0.2, roof, 0, false, 0, 0.25);
  tapa(G, 0, 0.36, 0.133, 0.78, 0.026);
  ironRoof(G.sub(0, 0.38, 0), 0.62, 0.32, 0.26, roof);
  // le pavillon d'entrée, plus haut, et son petit toit arrondi ; la porte, l'escalier
  G.box(0.2, 0.46, 0.08, 0, 0, 0.17, P3.lime);
  G.box(0.21, 0.02, 0.09, 0, 0.44, 0.17, P3.limeD);
  ironRoof(G.sub(0, 0.46, 0.17), 0.06, 0.12, 0.14, roof);
  G.box(0.08, 0.15, 0.01, 0, 0, 0.212, P1.carvedD);
  G.box(0.06, 0.08, 0.008, 0, 0.26, 0.212, P3.win, 0, true);
  // le drapeau de l'île au sommet du pavillon
  flag(G, 0, 0.17, 0.32 + 0.6, P3.lime);
  // la cour : les poteaux gardiens d'autrefois, les gardes à la porte, la grille de chaux et de fer, les réverbères,
  // les massifs, l'allée et les palmiers en rang
  guardians(F, 0.42);
  for (const s of [-1, 1]) F.fig(s * 0.12, 0.7, cloth(3, 1), 0);
  F.box(0.24, 0.004, 0.34, 0, 0.012, 0.8, P1.coralD);
  for (let i = 0; i < 16; i++) { const x = -0.92 + i * 0.123; if (Math.abs(x) < 0.16) continue; F.box(i % 4 === 0 ? 0.04 : 0.012, i % 4 === 0 ? 0.14 : 0.1, i % 4 === 0 ? 0.04 : 0.012, x, 0, 0.94, i % 4 === 0 ? P3.lime : P2.lashBlack); }
  F.box(0.76, 0.01, 0.01, -0.55, 0.08, 0.94, P2.lashBlack); F.box(0.76, 0.01, 0.01, 0.55, 0.08, 0.94, P2.lashBlack);
  for (const s of [-1, 1]) { F.box(0.06, 0.2, 0.06, s * 0.16, 0, 0.94, P3.lime); gasLamp(F, s * 0.16, 0.94, 0.3); }
  for (const s of [-1, 1]) { bush(F, s * 0.5, 0.74, 1.2); bush(F, s * 0.72, 0.62, 1, 0xf4f0e8); bush(F, s * 0.32, 0.8, 0.9, 0xe0a040); }
  for (const [x, z, h] of [[-0.92, -0.6, 0.82], [0.92, -0.6, 0.82], [-0.92, 0.2, 0.74], [0.92, 0.2, 0.74]] as [number, number, number][]) F.palm(x, z, h);
  F.fig(-0.6, 0.86, cloth(3, 3), 2.4); F.fig(0.46, 0.86, cloth(3, 4), -0.6);
  F.fig(0.3, -0.06 + 0.0, cloth(3, 2), 0.3, false, 'idle', y);
  // (passe de vie) le massif de fleurs sur le gradin du bas, le vélo du messager, le chien du palais, les enfants
  flowerBed(F.sub(0, 0.07, 0), -0.58, 0.32, 0.24, 0.1, 3200);
  bike(F, 0.62, 0.8, roof, 0.4);
  dog(F, 0.24, 0.5, -0.6);
  kid(F, -0.36, 0.6, cloth(3, 2), 0.6, 'run'); kid(F, -0.26, 0.64, cloth(3, 4), -2.4, 'cheer');
}

/** La grande pirogue double sous sa verrière : l'objet que le musée garde */
function museumHall(F: Fr, glass: number, roofC: number, edge: number) {
  const G = F.sub(0, 0, 0);
  G.box(1.1, 0.3, 0.44, 0, 0, 0, glass, 0, true);
  for (let k = 0; k < 9; k++) G.box(0.016, 0.3, 0.46, -0.54 + k * 0.135, 0, 0, edge);
  G.box(1.12, 0.03, 0.46, 0, 0, 0, edge);
  paCanoe(G.sub(0, 0.03, 0), 0, 0.04, 0, 0.62);
  hullRoof(G, 0, 0.3, 0, 0.66, 0.34, 0.22, roofC, edge);
}

function landmark4(F: Fr) {
  const seed = 3200;
  F.box(1.96, 0.012, 1.96, 0, 0, 0, 0x8ab86a);
  // les gradins de basalte d'autrefois, devenus le parvis du musée
  const y = chiefBase(F, seed, P4.concreteD, 2);
  // le musée des voyages : la grande verrière sous son toit en coque de bois lamellé, la pirogue double dedans
  const G = F.sub(-0.12, y, -0.48);
  museumHall(G, P4.glass, P4.glulam, P4.glulamD);
  hullRibs(G, 0, 0.3, 0, [-0.22, 0, 0.22], 0.34, 0.22);
  // la grande frise de tapa sur l'aile pleine, à gauche
  G.box(0.2, 0.3, 0.4, -0.64, 0, 0, P4.concrete);
  const T = G.sub(-0.64, 0, 0.201);
  T.box(0.18, 0.24, 0.004, 0, 0.03, 0, P0.tapa);
  for (let k = 0; k < 3; k++) for (const [yy, up] of [[0.09, true], [0.16, false], [0.23, true]] as [number, boolean][]) T.add(new THREE.CircleGeometry(0.026, 3), -0.055 + k * 0.055, yy, 0.004, up ? P0.tapaBrown : P0.tapaBlack, 0, false, up ? Math.PI / 2 : -Math.PI / 2);
  // le bouquet de côtes de bois dressées, à droite, comme une case du Centre Tjibaou
  const R = F.sub(0.72, y, -0.56);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * (0.06 + (i / 7) * 0.88), x = Math.cos(a) * 0.16, z = -Math.sin(a) * 0.14, h = 1.1 + Math.sin(a) * 0.5 - (i % 2) * 0.1;
    R.box(0.024, h, 0.018, x, 0, z, P4.glulam, -a + Math.PI / 2);
  }
  R.cyl(0.13, 0.13, 0.26, 8, 0, 0, -0.04, P4.concrete);
  shell(R, 0, 0.26, -0.04, 0, [[0.15, 0], [0.1, 0.05], [0, 0.07]], P4.glulam, { segs: 4 });
  // le parvis : les poteaux gardiens gardés, le guichet, les visiteurs, la pirogue à balancier exposée dehors
  guardians(F, 0.42);
  F.box(0.16, 0.14, 0.1, 0.62, 0, 0.62, P4.concrete);
  F.box(0.18, 0.016, 0.12, 0.62, 0.14, 0.62, P4.glulamD);
  F.box(0.1, 0.05, 0.008, 0.62, 0.07, 0.674, P4.glass, 0, true);
  for (const [x, z, r] of [[-0.3, 0.74, 0], [0.18, 0.82, Math.PI], [0.42, 0.7, 2.2], [-0.62, 0.62, 0.8], [0.0, 0.3, 0], [0.12, 0.2, 0.5]] as [number, number, number][]) F.fig(x, z, cloth(4, x * 11), r, false, 'idle', z < 0.4 ? y : 0);
  // la grande pirogue double, voile hissée, sur ses chevalets de béton devant le musée
  paCanoe(F.sub(0, 0.05, 0), -0.5, 0.8, 0.15, 0.6);
  for (const s of [-1, 1]) F.box(0.05, 0.05, 0.24, -0.5 + s * 0.16, 0, 0.8 - s * 0.024, P4.concreteD, 0.15);
  F.box(0.12, 0.06, 0.012, -0.12, 0, 0.92, P4.glulamD);
  // le petit car des visiteurs, les bancs, les lampadaires, les palmiers en jardinières
  const C = F.sub(0.6, 0, 0.86, 0);
  C.box(0.42, 0.13, 0.16, 0, 0.03, 0, P3.paintBlue);
  C.box(0.42, 0.05, 0.162, 0, 0.1, 0, P4.glass, 0, true);
  C.box(0.42, 0.012, 0.164, 0, 0.06, 0, P4.concrete);
  for (const x of [-0.13, 0.13]) for (const s of [-1, 1]) C.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8).rotateX(Math.PI / 2), x, 0.03, s * 0.08, P2.lashBlack);
  for (const s of [-1, 1]) { bench(F, s * 0.36, 0.48, 0, P4.glulam); modernLamp(F, s * 0.16, 0.9); }
  for (const [x, z, h] of [[-0.92, -0.86, 0.8], [0.92, -0.9, 0.74], [-0.92, 0.3, 0.7]] as [number, number, number][]) { F.cyl(0.06, 0.05, 0.05, 7, x, 0, z, P4.concreteD); F.palm(x, z, h); }
  bush(F, -0.88, 0.66, 1.1); bush(F, 0.36, 0.92, 1, 0xf4f0e8);
  // (seconde passe) les cordylines au bord du gradin, les drapeaux aux couleurs de l'île, l'affiche de l'exposition
  for (let i = 0; i < 6; i++) ti(F, -0.86 + i * 0.1, 0.5, 0.12, i % 2 === 0);
  for (const x of [0.34, 0.5]) flag(F, x, 0.5, 0.6, P4.steel);
  F.box(0.12, 0.16, 0.01, 0.82, 0.03, 0.56, P0.tapa);
  for (let k = 0; k < 3; k++) F.add(new THREE.CircleGeometry(0.02, 3), 0.78 + k * 0.04, 0.12, 0.566, k % 2 ? P0.tapaBrown : P0.tapaBlack, 0, false, Math.PI / 2);
  F.box(0.012, 0.03, 0.012, 0.82, 0, 0.56, P4.steel);
  // (passe de vie) la pirogue exposée sur ses tréteaux, le vélo d'un visiteur, le chien, les enfants
  canoeOnTrestles(F.sub(0, 0.07, 0), 0.5, 0.3, 0, 0.3, P1.carved);
  bike(F, -0.8, 0.88, cloth(4, 1), 0.3);
  dog(F, -0.12, 0.62, 0.8);
  kid(F, 0.0, 0.66, cloth(4, 2), 0.4, 'run'); kid(F, 0.1, 0.7, cloth(4, 4), -2.2, 'cheer');
}

/**
 * Voile en pince de crabe, celle des grandes pirogues : deux vergues qui s'ouvrent du pied vers le ciel, la toile
 * creusée entre elles, l'échancrure en haut. Tissée en bandes (bleu nuit, tressage, verre perle), les vergues de
 * nacre bordées de néon. Dessinée des deux côtés, pour être vue de partout
 */
function crabSail(F: Fr, u: number, v: number, w: number, h: number, wd: number, ry: number) {
  const G = F.sub(u, v, w, ry), NS = 5, NT = 6;
  const Lb = (t: number): [number, number] => [-wd * 0.32 * t - wd * 0.07 * Math.sin(Math.PI * t), h * t];
  const Rb = (t: number): [number, number] => [wd * 0.68 * t + wd * 0.1 * Math.sin(Math.PI * t), h * 0.84 * t];
  const P = (si: number, ti: number): number[] => {
    const s = si / NS, t = ti / NT, l = Lb(t), r = Rb(t);
    return [l[0] + (r[0] - l[0]) * s, l[1] + (r[1] - l[1]) * s - h * 0.22 * t * t * t * Math.sin(Math.PI * s), 0.07 * wd * Math.sin(Math.PI * s) * Math.sin(Math.PI * t)];
  };
  for (let ti = 0; ti < NT; ti++) {
    const pos: number[] = [];
    for (let si = 0; si < NS; si++) {
      const a = P(si, ti), b = P(si + 1, ti), c = P(si + 1, ti + 1), d = P(si, ti + 1);
      pos.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.add(g, 0, 0, 0, ti === 1 ? P5.pearlGlass : ti === 3 || ti === 5 ? P1.nightBlue : ti % 2 ? P5.weave : P5.shell, 0, ti === 1);
  }
  // les deux vergues de nacre, en quatre tronçons courbes, leur bout de néon
  for (const E of [Lb, Rb]) for (let k = 0; k < 4; k++) {
    const [x0, y0] = E(k / 4), [x1, y1] = E((k + 1) / 4);
    pole(G, [x0, y0, 0], [x1, y1, 0], 0.012, k === 3 ? P5.neon : P5.shellD);
  }
}

/**
 * Le Musée des voyages, monument des Cités-Récifs : une immense pirogue double de nacre posée au-dessus d'un bassin,
 * dont les deux coques abritent les galeries, sous deux voiles géantes en pince de crabe qu'on voit de toute l'île.
 * Devant, le compas d'étoiles et la vraie pirogue d'origine. Pas une tour : la tour-récif, c'est la maison
 */
function landmark5(F: Fr) {
  const seed = 3200;
  F.box(1.96, 0.02, 1.96, 0, 0, 0, P5.shellD);
  // le premier gradin de basalte, gardé comme une relique, et le bassin de lagon sur lequel la pirogue semble flotter
  const y0 = chiefBase(F.sub(0, 0.02, 0), seed, P5.shellD, 1) + 0.02;
  F.box(1.62, 0.02, 0.86, 0, y0, -0.24, P5.shell);
  F.box(1.54, 0.006, 0.78, 0, y0 + 0.02, -0.24, WATER);
  // les deux coques : longues, galbées, leurs bandes de galeries en verre perle, leurs proues relevées et sculptées
  const yH = y0 + 0.2, zc = -0.24, gap = 0.22, Lh = 1.0;
  for (const sz of [-1, 1]) {
    const z = zc + sz * gap;
    shell(F, 0, yH, z, Lh, [[0.04, 0], [0.1, 0.06], [0.115, 0.14], [0.11, 0.18]], P5.shell, { segs: 4 });
    shell(F, 0, yH + 0.09, z, Lh, [[0.112, 0], [0.114, 0.035]], P5.pearlGlass, { segs: 4, glow: true });
    shell(F, 0, yH + 0.06, z, Lh, [[0.104, 0], [0.108, 0.008]], P5.neon, { segs: 4, glow: 'neon' });
    for (const sx of [-1, 1]) {
      // la proue et la poupe qui se relèvent en manu, leur tête sculptée, l'œil de nacre
      const x = sx * (Lh / 2 + 0.1);
      pole(F, [sx * (Lh / 2 + 0.02), yH + 0.12, z], [x, yH + 0.38, z], 0.035, P5.shellD);
      F.sphere(0.04, x + sx * 0.01, yH + 0.4, z, P5.weave, 1.3);
      F.sphere(0.012, x + sx * 0.03, yH + 0.41, z + 0.03 * sz, P1.nacre);
    }
    // les pylônes qui la portent au-dessus de l'eau
    for (const x of [-0.36, 0, 0.36]) F.cyl(0.016, 0.024, 0.2, 5, x, y0 + 0.02, z, P5.shellD);
  }
  // le pont entre les coques, ses lisses de néon, la petite case de pont (le fale du navigateur), ses lanternes
  F.box(0.92, 0.018, gap * 2 + 0.06, 0, yH + 0.18, zc, P5.weave);
  for (let k = 0; k < 7; k++) F.box(0.006, 0.02, gap * 2 + 0.06, -0.42 + k * 0.14, yH + 0.18, zc, P5.shellD);
  for (const sz of [-1, 1]) F.box(0.92, 0.004, 0.004, 0, yH + 0.24, zc + sz * (gap + 0.03), P5.neon, 0, 'neon');
  nacreShell(F, 0.06, yH + 0.198, zc, 0.12, 0.1, 0.12, P5.weave, { neon: false });
  for (const x of [-0.38, 0.4]) { F.cyl(0.004, 0.004, 0.08, 3, x, yH + 0.2, zc + 0.24, P5.shellD); F.sphere(0.014, x, yH + 0.29, zc + 0.24, P5.neon2, 1, 'neon'); }
  // les deux voiles géantes, la grande à l'arrière ; leurs mâts, les haubans de lumière, la flamme du blason au sommet
  const deck = yH + 0.2;
  for (const [x, h, wd, ry] of [[-0.22, 1.08, 0.62, 0.35], [0.26, 1.32, 0.72, 0.25]] as [number, number, number, number][]) {
    crabSail(F, x, deck, zc, h, wd, ry);
    F.cyl(0.012, 0.016, h * 0.5, 5, x, deck, zc, P5.shellD);
    for (const sz of [-1, 1]) pole(F, [x, deck + h * 0.48, zc], [x + 0.05, deck, zc + sz * (gap + 0.02)], 0.003, P5.neon2);
  }
  {
    const tip = F.sub(0.26, deck, zc, 0.25), tx = -0.72 * 0.32 - 0.0, ty = 1.32;
    tip.box(0.004, 0.1, 0.004, tx, ty, 0, P5.shellD);
    tip.box(0.1, 0.05, 0.004, tx + 0.05, ty + 0.05, 0, TEAM_FLAG);
  }
  // le parvis : le compas d'étoiles de pierres et de néon, la pirogue d'origine sur son socle au centre
  const cz = 0.62;
  F.add(new THREE.CircleGeometry(0.32, 16).rotateX(-Math.PI / 2), 0, 0.022, cz, P5.shell);
  F.add(new THREE.TorusGeometry(0.3, 0.006, 3, 20).rotateX(Math.PI / 2), 0, 0.026, cz, P5.neon, 0, 'neon');
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; F.box(0.026, i % 2 ? 0.03 : 0.06, 0.026, Math.cos(a) * 0.27, 0.022, cz + Math.sin(a) * 0.27, i % 2 ? P5.shellD : P0.basalt); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; F.box(0.005, 0.004, i % 2 ? 0.1 : 0.2, Math.cos(a) * 0.12, 0.026, cz + Math.sin(a) * 0.12, P5.neon2, Math.PI / 2 - a, 'neon'); }
  F.box(0.36, 0.04, 0.14, 0, 0.022, cz, P5.shellD);
  F.box(0.34, 0.004, 0.12, 0, 0.062, cz, P5.pearlGlass, 0, true);
  paCanoe(F.sub(0, 0.064, 0), 0, cz, 0, 0.3, { sail: false });
  // les poteaux gardiens d'autrefois de part et d'autre de l'escalier, les visiteurs, les enfants
  for (const s of [-1, 1]) carvedPost(F.sub(0, 0.02, 0), s * 0.22, 0.32, 0.42, 0.026);
  for (const [x, z, r] of [[-0.36, 0.66, 0.6], [0.36, 0.7, -0.6], [0.12, 0.92, Math.PI], [-0.62, 0.3, 1.0], [0.6, 0.36, -1.2], [-0.2, 0.86, 2.4]] as [number, number, number][]) F.fig(x, z, cloth(5, x * 13), r, false, 'idle', 0.02);
  F.fig(-0.1, -0.24, cloth(5, 3), 1.2, false, 'cheer', yH + 0.2);
  F.fig(0.36, -0.2, cloth(5, 1), -2.0, false, 'idle', yH + 0.2);
  kid(F.sub(0, 0.02, 0), -0.46, 0.62, cloth(5, 2), 0.4, 'run'); kid(F.sub(0, 0.02, 0), 0.46, 0.58, cloth(5, 4), -2.2, 'cheer');
  // les bassins des côtés et leurs coraux, les palmiers sur leurs bacs, les lanternes de nacre, la nacelle de la boutique
  for (const s of [-1, 1]) { F.box(0.3, 0.03, 0.36, s * 0.78, 0.02, 0.66, P5.shell); F.box(0.26, 0.004, 0.32, s * 0.78, 0.05, 0.66, WATER); coralGarden(F.sub(0, 0.05, 0), s * 0.78, 0.66, 0.09, 3220 + s, 5); }
  for (const [x, z] of [[-0.9, 0.2], [0.88, -0.86]] as [number, number][]) { F.cyl(0.07, 0.06, 0.06, 7, x, 0.02, z, P5.shell); F.palm(x, z, 0.66); }
  for (const [x, z] of [[-0.5, 0.36], [0.5, 0.36], [-0.5, 0.9], [0.5, 0.9]] as [number, number][]) shellLamp(F.sub(0, 0.02, 0), x, z, 0.26);
  stilts(F, 0.66, 0.24, 0.06, 0.1, 0.14, P5.shellD, 0.009);
  nacreShell(F, 0.66, 0.15, 0.24, 0.06, 0.11, 0.12, P5.weave, { ry: -0.5 });
  surfboards(F.sub(0, 0.02, 0), -0.7, 0.92, 0, 3);
}

// ---------- La râperie de coco et l'huilerie de coprah ----------

/** Une perche droite d'un point à un autre (repère local), pour les trépieds et les pilons penchés */
function pole(F: Fr, a: [number, number, number], b: [number, number, number], r: number, c: number) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, 4).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  F.add(g, a[0], a[1], a[2], c);
}

/** Dessine la paire si elle est de cette vague */
export function draw(F: Fr, kind: KindId, age: number, o: ModelOpts, size: number): boolean {
  if (size < 2) return false;
  switch (kind) {
    case 'landmark':
      if (age < 2) return false;
      [landmark2, (G: Fr) => landmark3(G, o.v), landmark4, landmark5][age - 2](F);
      return true;
  }
  return false;
}


