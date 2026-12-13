import * as THREE from 'three';
import type { Parts } from '../parts';
import { mulberry32, hash2 } from '../../core/rng';
import type { KindId } from '../../build/catalog';
import type { TownKind } from '../../world/rivalTown';
import { recolorOf } from './civ-polynesiens';
import {
  Fr, P0, P1, P2, P3, P4, P5, dark, shell, stadium, paepae, tapa, carvedPost, vaa, cocos, bush, sand, ironRoof, hullRoof,
  nacreShell, stilts, solarSail, LAMP, TARO, WATER,
} from './mahina/kit';
import { EMBLEM_PATH } from '../../sim/blason';

/**
 * Le village des Septi, le peuple ami de l'île des pirates (`docs/histoire-pirates-mahina.md`, section 3) : les modèles des
 * Mahina à leurs couleurs, posés sur le plan des villes (`world/rivalTown.ts`). Les grands bâtiments, un de chaque par ville
 * (marae, plateforme des chefs, place des danses, port, repères des âges récents), sont ceux des Mahina, recolorés
 * (`kinModel` de `models.ts`, la table `SEPTI_TINT`). Les petits lots, qui reviennent des dizaines de fois (maisons, ateliers,
 * tours, murs, jardins, champs), sont dessinés ici avec les formes du kit des Mahina, plus légers que leurs modèles du
 * village du joueur. Leur blason : le soleil des îles (un disque et seize rayons en dents de tapa), en curcuma sur ocre.
 * Mêmes conventions que `models.ts` : origine au centre du lot, façade vers +z, 1 = une case. Rien ici n'appelle le kit
 * prêté par `models.ts` (personnages, fumées, flammes) : le village se dessine sans lui
 */

/** Les couleurs des Septi : le jaune curcuma et l'ocre rouge, le blanc de corail, le vert d'algue (ni turquoise, ni rouge laqué, ni le bleu de nuit des Mahina) */
export const S = {
  turmeric: 0xe0a42c, turmericL: 0xf0c45a, turmericD: 0xb07c1c,
  ochre: 0xa8532e, ochreD: 0x7a3a22, coral: 0xf2e8d4, algae: 0x355e44, gold: 0xffbf48,
};

/**
 * Les couleurs des Mahina et leur remplaçante chez les Septi : la tapa blanchit, ses dents passent au curcuma et à l'ocre, les
 * ligatures aussi ; les voiles et la nacre tirent vers l'or ; le bleu de nuit devient vert d'algue ; les toits de palmes
 * dorent ; la chaux, le béton et les coques prennent un lavis ocre ; les toits peints passent au curcuma et à l'ocre ; le
 * néon violet devient l'or du soleil
 */
const MAP: [number, number][] = [
  [P0.tapa, S.coral], [P0.tapaBrown, S.turmeric], [P0.tapaBlack, S.ochreD], [P2.lashBlack, S.ochreD], [P2.lashRed, S.turmeric],
  [P1.ochre, S.turmeric], [P1.nightBlue, S.algae], [P2.sail, S.turmericL], [P1.mat, 0xd4ae62], [P0.sennit, 0xd8a85a],
  [P0.thatch, 0xc9a050], [P0.thatchD, 0x94703a], [P0.thatchL, 0xe0c27a],
  [P1.coral, 0xeadcbc], [P1.coralD, 0xcfbb94],
  [P3.lime, 0xf4e2c0], [P3.limeD, 0xdcc49e], [P3.paintBlue, S.turmeric], [P3.paintRust, S.ochre], [P3.paintGreen, 0x5f7a3a], [P3.win, 0xb4c4a4],
  [P4.concrete, 0xefe0c6], [P4.concreteD, 0xcfbb98], [P4.glass, 0x8fb8a4],
  [P5.shell, 0xf6ead0], [P5.shellD, 0xdcc8a4], [P5.weave, 0xe8cf9c], [P5.pearlGlass, 0xeadcae], [P5.neon, S.gold],
];
const RECOLOR = recolorOf(new Map(MAP));
/** Leurs couleurs à eux (`S`) restent telles quelles : l'ocre, trop proche de l'ocre des Mahina, tournerait sinon au curcuma */
const OWN = new Set<number>(Object.values(S));
/**
 * La recoloration des Septi (voir `setKinTint` de `parts.ts`) : la table et ses nuances ; les sentinelles du blason (le
 * blason du joueur) prennent leurs couleurs à eux, le curcuma pour la couleur principale et les drapeaux, l'ocre pour la
 * seconde, à la même nuance
 */
export const SEPTI_TINT = {
  get(c: number): number | undefined {
    if (c < 0) {
      const code = Math.floor(-c / 1000), sh = (-c % 1000) / 100;
      return dark(code === 2 ? S.ochre : S.turmeric, sh > 0 ? sh : 1);
    }
    return OWN.has(c) ? undefined : RECOLOR.get(c);
  },
};

// ---------- Le soleil des îles ----------

/**
 * Les pièces d'un tracé de blason (`EMBLEM_PATH`, dans un carré de 100 de côté) : ses contours fermés, en lignes droites et en
 * demi-cercles (M, L, A, Z, tels que les écrivent `poly` et `circle` de `sim/blason.ts`)
 */
function pathShapes(d: string): THREE.Shape[] {
  const out: THREE.Shape[] = [], tok = d.match(/[MLAZ]|-?[\d.]+/g) ?? [];
  let sh: THREE.Shape | null = null, x = 0, y = 0, i = 0;
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    const t = tok[i++];
    if (t === 'M') { x = num(); y = num(); sh = new THREE.Shape(); sh.moveTo(x, y); out.push(sh); }
    else if (t === 'L') { x = num(); y = num(); sh!.lineTo(x, y); }
    else if (t === 'A') {
      // (un demi-cercle : le centre est au milieu de la corde)
      const r = num(); num(); num(); num(); const sweep = num(), nx = num(), ny = num();
      const cx = (x + nx) / 2, cy = (y + ny) / 2, a0 = Math.atan2(y - cy, x - cx);
      sh!.absarc(cx, cy, r, a0, a0 + (sweep ? Math.PI : -Math.PI), !sweep);
      x = nx; y = ny;
    }
  }
  return out;
}
let raGeo: THREE.BufferGeometry | null = null;
/** Le soleil des îles du blason (`ra`), à plat dans le plan x-y, centré, d'un rayon 1 (le bout des grands rayons) */
function raShape() {
  if (!raGeo) {
    raGeo = new THREE.ShapeGeometry(pathShapes(EMBLEM_PATH.ra), 4);
    // (le tracé descend en y : on le retourne, puis on le centre)
    raGeo.translate(-50, -50, 0).scale(1 / 46, -1 / 46, 1);
    // (le retournement inverse les faces : on rend leur ordre aux triangles)
    const pos = raGeo.toNonIndexed().attributes.position;
    for (let k = 0; k < pos.count; k += 3) { const ax = pos.getX(k), ay = pos.getY(k); pos.setXY(k, pos.getX(k + 1), pos.getY(k + 1)); pos.setXY(k + 1, ax, ay); }
    raGeo = new THREE.BufferGeometry().setAttribute('position', pos);
  }
  return raGeo;
}

/**
 * Le soleil des îles, l'emblème des Septi (`ra` du blason, `sim/blason.ts`) : un disque et seize rayons en dents de tapa,
 * debout dans le plan local x-y, face à +z, et son revers (à `off` de part et d'autre du plan) ; `R` : son rayon, au bout des
 * grands rayons
 */
export function sunDisc(F: Fr, u: number, v: number, w: number, R: number, c: number, ry = 0, off = 0.004) {
  for (const side of [0, Math.PI]) F.sub(u, v, w, ry + side).add(raShape().clone().scale(R, R, 1).translate(0, 0, off), 0, 0, 0, c);
}

/** Bannière des Septi sur sa hampe : la toile d'ocre pendue à sa traverse, le soleil au milieu ; `h` : la hauteur de la hampe */
export function sunBanner(F: Fr, u: number, w: number, h: number, ry = 0, s = 1) {
  const G = F.sub(u, 0, w, ry), cw = 0.22 * s, ch = 0.3 * s;
  G.cyl(0.011 * s, 0.014 * s, h, 4, 0, 0, 0, P0.postD);
  G.rod(0.007 * s, cw + 0.06 * s, 0, h - 0.02 * s, 0.012 * s, P0.post);
  G.box(cw, ch, 0.006, 0, h - 0.025 * s - ch, 0.014 * s, S.ochre);
  // le bas de la toile en dents
  const pos: number[] = [];
  for (let i = 0; i < 4; i++) {
    const x0 = -cw / 2 + (i * cw) / 4, x1 = x0 + cw / 4, y = h - 0.025 * s - ch;
    pos.push(x0, y, 0, (x0 + x1) / 2, y - 0.04 * s, 0, x1, y, 0, x1, y, 0, (x0 + x1) / 2, y - 0.04 * s, 0, x0, y, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  G.add(g, 0, 0, 0.014 * s, S.ochre);
  sunDisc(G, 0, h - 0.025 * s - ch / 2, 0.014 * s, 0.094 * s, S.turmeric, 0, 0.0045);
}

/**
 * Pirogue double des Septi à l'ancre, sa voile en pince de crabe au soleil des îles : deux coques, le pont, le mât, la voile
 * curcuma et le soleil d'ocre en son milieu, des deux côtés ; `s` : l'échelle (1 : 0,9 case de long)
 */
export function sunCanoe(F: Fr, u: number, v: number, w: number, ry: number, s = 1) {
  const G = F.sub(u, v, w, ry);
  for (const x of [-0.11, 0.11]) vaa(G, x * s, 0, 0, 0.9 * s, P0.postD);
  G.box(0.3 * s, 0.014, 0.34 * s, 0, 0.07 * s, 0, P0.post);
  G.cyl(0.008 * s, 0.01 * s, 0.6 * s, 4, 0, 0.07 * s, 0.05 * s, P0.postD);
  // la voile : deux vergues en pince de crabe, la toile tendue entre elles, de face (plan x-y)
  const a = 0.26 * s, h = 0.58 * s, y0 = 0.1 * s, pos = [0, y0, 0, -a, y0 + h, 0, a, y0 + h * 0.92, 0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...pos, pos[0], pos[1], pos[2], pos[6], pos[7], pos[8], pos[3], pos[4], pos[5]], 3));
  G.add(g, 0, 0, 0.05 * s, S.turmericL);
  for (const [x, y] of [[-a, y0 + h], [a, y0 + h * 0.92]]) {
    const L = Math.hypot(x, y - y0);
    G.add(new THREE.CylinderGeometry(0.005 * s, 0.006 * s, L, 4).translate(0, L / 2, 0), 0, y0, 0.05 * s, P0.postD, 0, false, -Math.atan2(x, y - y0));
  }
  sunDisc(G, 0, y0 + h * 0.62, 0.05 * s, 0.12 * s, S.ochre, 0, 0.003);
}

// ---------- Les petites formes ----------

/** Toit de palmes léger, arrondi aux deux bouts (celui des Mahina sans ses rangs de bottes) : la couverture, l'égout, la perche de faîte et ses ligatures */
export function roof(F: Fr, m: number, R: number, H: number, c: number, lash: number[]) {
  shell(F, 0, 0, 0, m, [[R, 0], [R * 0.55, H * 0.58], [0, H]], c, { segs: 4 });
  shell(F, 0, -0.022, 0, m, [[R + 0.016, 0], [R * 0.8, 0.045]], dark(c, 0.74), { segs: 4 });
  if (m < 0.02) { F.add(new THREE.ConeGeometry(0.03, 0.06, 5).translate(0, 0.03, 0), 0, H - 0.015, 0, dark(c, 0.78)); return; }
  const L = m + 0.1;
  F.rod(0.011, L, 0, H + 0.01, 0, P0.postD);
  for (const s of [-1, 1]) F.add(new THREE.CylinderGeometry(0.007, 0.011, 0.07, 4).translate(0, 0.035, 0), s * L / 2, H + 0.006, 0, P0.postD, 0, false, -s * 0.9);
  const n = Math.max(2, Math.round(L / 0.1));
  for (let i = 0; i <= n; i++) F.add(new THREE.CylinderGeometry(0.015, 0.015, 0.012, 5).rotateZ(Math.PI / 2), -L / 2 + 0.03 + (i * (L - 0.06)) / n, H + 0.01, 0, lash[i % lash.length]);
}

/** Cocotier : un tronc qui penche un peu, six palmes qui retombent, deux noix */
function palm(F: Fr, u: number, w: number, h: number, seed: number) {
  const lean = (hash2(seed, 1, 7) - 0.5) * 0.5, la = hash2(seed, 2, 7) * Math.PI * 2;
  const tx = u + Math.cos(la) * lean * h * 0.3, tz = w + Math.sin(la) * lean * h * 0.3;
  F.add(new THREE.CylinderGeometry(0.013, 0.02, h, 4).translate(0, h / 2, 0), u, 0, w, 0x8a7458, la, false, lean * 0.6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed;
    F.add(new THREE.BoxGeometry(0.05, 0.006, 0.26).translate(0, 0, 0.13).rotateX(0.55 + (i % 2) * 0.2), tx, h, tz, i % 2 ? 0x5f9442 : 0x4f8436, a);
  }
  for (const k of [0, 2.4]) F.sphere(0.018, tx + Math.cos(k) * 0.02, h - 0.03, tz + Math.sin(k) * 0.02, 0x6a4a2a);
}

/** Carré de taros, léger : la boue, l'eau, des touffes de feuilles en cœur tous les 15 cm */
function taro(F: Fr, u: number, w: number, wd: number, d: number, y: number, seed: number) {
  F.box(wd, 0.012 + y, d, u, 0, w, 0x4a3e30);
  F.box(wd - 0.03, 0.002, d - 0.03, u, 0.012 + y, w, WATER);
  const nx = Math.max(1, Math.round(wd / 0.15)), nz = Math.max(1, Math.round(d / 0.15));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = u - wd / 2 + ((i + 0.5) * wd) / nx, z = w - d / 2 + ((j + 0.5) * d) / nz;
    F.add(new THREE.ConeGeometry(0.045, 0.05, 4).rotateX(Math.PI), x, 0.075 + y, z, (i + j) % 2 ? TARO : dark(TARO, 0.85), hash2(i, j, seed) * 6);
  }
}

/** Étoffe de tapa qui sèche entre deux perches (immobile) : la toile, ses dents curcuma et ocre */
function tapaLine(F: Fr, u: number, w: number, ry: number) {
  const G = F.sub(u, 0, w, ry);
  for (const s of [-1, 1]) G.cyl(0.007, 0.009, 0.27, 4, s * 0.12, 0, 0, P0.postD);
  G.rod(0.006, 0.27, 0, 0.26, 0, P0.post);
  G.box(0.2, 0.15, 0.004, 0, 0.1, 0, P0.tapa);
  tapa(G, 0, 0.21, 0.003, 0.2, 0.024);
}

/** Torche de bambou plantée, sa flamme qui luit (sans le kit : un cône allumé) */
export function torch(F: Fr, u: number, w: number, h = 0.3) {
  F.cyl(0.008, 0.01, h, 4, u, 0, w, P0.bamboo);
  F.cyl(0.011, 0.011, 0.008, 4, u, h * 0.7, w, P0.postD);
  F.add(new THREE.ConeGeometry(0.018, 0.05, 5).translate(0, 0.025, 0), u, h, w, 0xffb15c, 0, true);
}

/** Banc de bois sous un auvent de palmes, au bord d'un jardin */
function shade(F: Fr, u: number, w: number, ry: number) {
  const G = F.sub(u, 0, w, ry);
  for (const [a, b] of [[-0.12, -0.08], [0.12, -0.08], [-0.12, 0.08], [0.12, 0.08]]) G.cyl(0.008, 0.009, 0.2, 4, a, 0, b, P0.post);
  G.box(0.3, 0.012, 0.22, 0, 0.2, 0, P0.thatch);
  G.box(0.22, 0.012, 0.06, 0, 0.06, 0, P0.post);
}

// ---------- Les maisons ----------

/**
 * Une maison des Septi (lot d'environ 1,2 × 1,1) : le fare sur son paepae (Antiquité), plus haut, aux poteaux sculptés et aux
 * ligatures curcuma et ocre (Médiéval) ; la maison de corail à véranda sous sa tôle peinte (Industriel) ; la maison au toit en
 * coque et brise-soleil (Moderne) ; la coque tressée sur pilotis (Futuriste). Autour, selon la variante : cocotier, noix,
 * pirogue, buisson fleuri, tapa qui sèche, grenier
 */
function house(p: Parts, age: number, v: number, w: number, d: number, y0 = 0) {
  const F = new Fr(p, 0, y0, 0), r = mulberry32(v * 13 + age * 7 + 3), R = (a: number, b: number) => a + (b - a) * r();
  const big = w > 1.05 && d > 0.95, zc = -d * 0.08;
  sand(F, v * 7 + age, 3, Math.min(w, d) * 0.36, age >= 4 ? 0xd8ccb0 : P0.sand);
  if (age <= 2) {
    const m = R(0.2, 0.34) * (big ? 1.2 : 1), rr = R(0.22, 0.26), ph = age === 1 ? 0.05 : 0.09;
    const G = F.sub(0, 0, zc);
    paepae(G, 0, 0, m + rr * 2 + 0.12, rr * 2 + 0.12, ph, v + 11, P0.basaltL, true);
    const H = G.sub(0, ph, 0), wh = age === 1 ? 0.19 : 0.22;
    shell(H, 0, 0, 0, m, [[rr, 0], [rr, wh]], age === 1 ? P1.mat : P0.tapa, { segs: 3 });
    shell(H, 0, wh * 0.5, 0, m, [[rr + 0.003, 0], [rr + 0.003, 0.01]], dark(age === 1 ? P1.mat : P0.tapa, 0.8), { segs: 3 });
    for (const [a, b] of stadium(m, rr + 0.006, 1)) H.cyl(0.011, 0.012, wh, 4, a, 0, b, P0.post);
    H.box(0.09, wh * 0.85, 0.02, 0, 0, rr - 0.004, P1.carvedD);
    tapa(H, 0, wh * 0.86, rr + 0.008, Math.min(0.3, m + 0.12), 0.024);
    roof(H, m, rr + 0.1, R(0.34, 0.42) * (age === 2 ? 1.1 : 1), P0.thatch, age === 2 ? [P2.lashRed, P2.lashBlack] : [P0.sennit]);
    if (age === 2) for (const s of [-1, 1]) carvedPost(H, s * 0.085, rr + 0.03, wh, 0.011, false);
  } else if (age === 3) {
    const W = R(0.48, 0.62) * (big ? 1.12 : 1), D = R(0.34, 0.42), Hh = 0.3, paint = v % 2 ? P3.paintRust : P3.paintBlue;
    F.box(W + 0.06, 0.05, D + 0.06, 0, 0, zc, P1.coralD);
    F.box(W, Hh, D, 0, 0.05, zc, P3.lime);
    F.box(W + 0.004, 0.024, D + 0.004, 0, 0.05 + Hh - 0.03, zc, P3.limeD);
    const fz = zc + D / 2 + 0.003;
    for (const s of [-1, 1]) {
      F.box(0.07, 0.09, 0.006, s * W * 0.3, 0.16, fz, P3.win, 0, true);
      for (const t of [-1, 1]) F.box(0.03, 0.09, 0.008, s * W * 0.3 + t * 0.052, 0.16, fz + 0.002, paint);
    }
    F.box(0.08, 0.17, 0.008, 0, 0.05, fz + 0.002, P1.carvedD);
    // la véranda : son plancher, ses poteaux, son auvent de tôle peinte
    F.box(W, 0.02, 0.15, 0, 0.05, fz + 0.075, P0.post);
    for (const x of [-W / 2 + 0.03, -W / 6, W / 6, W / 2 - 0.03]) F.cyl(0.008, 0.009, 0.2, 4, x, 0.07, fz + 0.14, P0.postD);
    F.add(new THREE.BoxGeometry(W + 0.04, 0.012, 0.2).rotateX(0.22), 0, 0.29, fz + 0.09, paint);
    ironRoof(F.sub(0, 0.05 + Hh, zc), Math.max(0.05, W - D), D / 2 + 0.05, 0.2, paint);
    tapa(F, 0, 0.27, fz + 0.002, W * 0.8, 0.022);
  } else if (age === 4) {
    const W = R(0.5, 0.64) * (big ? 1.12 : 1), D = R(0.36, 0.44), Hh = 0.28;
    F.box(W, Hh, D, 0, 0, zc, P4.concrete);
    const fz = zc + D / 2 + 0.002;
    F.box(W * 0.78, 0.13, 0.006, 0, 0.09, fz, P4.glass, 0, true);
    for (let i = 0; i < 6; i++) F.box(0.012, 0.2, 0.03, -W * 0.4 + (i * W * 0.8) / 5, 0.05, fz + 0.016, P4.glulam);
    F.box(0.09, 0.2, 0.008, W * 0.42, 0, fz + 0.002, P4.glulamD);
    hullRoof(F, 0, Hh, zc, Math.max(0.05, W - D * 0.8), D / 2 + 0.08, 0.17, P4.glulam, P4.glulamD);
    F.box(0.2, 0.01, 0.13, -W * 0.15, Hh + 0.1, zc - 0.03, P4.solar, 0.2);
    tapa(F, 0, Hh - 0.035, fz + 0.004, W * 0.9, 0.022);
  } else {
    const m = R(0.12, 0.24), rr = R(0.19, 0.24);
    stilts(F, 0, zc, m, rr * 0.75, 0.12, P5.shellD, 0.012, 1);
    F.box(m + rr * 1.7, 0.02, rr * 1.7, 0, 0.11, zc, P5.weave);
    nacreShell(F, 0, 0.13, zc, m, rr + 0.04, 0.3, P5.shell);
    F.box(0.08, 0.16, 0.008, 0, 0.13, zc + rr + 0.035, P5.shellD);
    F.box(0.3, 0.02, 0.1, w * 0.18, 0, d * 0.32, P5.algae);
    solarSail(F, -w * 0.34, 0, -d * 0.28, 0.3, 0.6);
  }
  // les abords, selon la variante
  const ex = (k: number) => hash2(v, k, age + 5);
  if (v % 3 === 1) palm(F, (ex(1) > 0.5 ? 1 : -1) * w * 0.36, -d * 0.36, 0.5 + ex(2) * 0.2, v);
  if (v % 3 === 0) cocos(F, w * 0.36, d * 0.3, 5);
  if (v % 2 === 0) bush(F, -w * 0.38, d * 0.32, 0.9, ex(3) > 0.5 ? 0xd8484a : 0xf4ecd8);
  if (v % 4 === 1 && age <= 3) vaa(F, 0.05, d * 0.42, 0.15, 0.34);
  if (v % 4 === 3) tapaLine(F, w * 0.3, -d * 0.36, 0.4);
}

/** Une maison des Septi posée à la hauteur `y0` : les fare de leur port, à la place des cabanes des Écumeurs (`pirate.ts`) */
export function septiFare(p: Parts, age: number, v: number, w: number, d: number, y0: number) { house(p, age, v, w, d, y0); }

/**
 * Un atelier des Septi : la pirogue sur ses tréteaux sous un abri de palmes (Antiquité, Médiéval) ; le séchoir à coprah sous sa
 * tôle (Industriel) ; le hangar à toit en coque et sa coque de bateau (Moderne) ; les bacs d'algues sous une demi-coque
 * tressée (Futuriste)
 */
function workshop(p: Parts, age: number, v: number, w: number, d: number) {
  const F = new Fr(p), zc = -d * 0.05;
  sand(F, v * 5 + age, 3, Math.min(w, d) * 0.36, age >= 4 ? 0xd8ccb0 : P0.sand);
  if (age <= 2) {
    const m = 0.34, rr = 0.22;
    for (const [a, b] of stadium(m, rr, 1)) F.cyl(0.011, 0.012, 0.24, 4, a, 0, zc + b, P0.post);
    roof(F.sub(0, 0.24, zc), m, rr + 0.08, 0.28, P0.thatch, age === 2 ? [P2.lashRed, P2.lashBlack] : [P0.sennit]);
    for (const s of [-1, 1]) F.box(0.04, 0.06, 0.12, s * 0.15, 0, zc, P0.postD);
    vaa(F, 0, zc, 0, 0.42, P0.post);
    F.box(0.14, 0.05, 0.08, -0.3, 0, zc + 0.3, P1.carved);
    for (let i = 0; i < 3; i++) F.rod(0.016, 0.3, 0.3, 0.016 + i * 0.026, -d * 0.32 + i * 0.01, P0.post, 0.2 * i);
    tapaLine(F, -w * 0.32, -d * 0.34, -0.5);
  } else if (age === 3) {
    F.box(0.62, 0.04, 0.3, 0, 0.12, zc, P0.postD);
    for (const x of [-0.28, 0, 0.28]) for (const z of [-0.12, 0.12]) F.cyl(0.01, 0.011, 0.12, 4, x, 0, zc + z, P0.postD);
    for (let i = 0; i < 7; i++) F.box(0.07, 0.012, 0.05, -0.27 + i * 0.09, 0.16, zc + (i % 2 ? 0.06 : -0.06), P3.copra);
    ironRoof(F.sub(0, 0.34, zc), 0.4, 0.2, 0.14, v % 2 ? P3.paintRust : P3.paintBlue);
    for (const x of [-0.3, 0.3]) F.cyl(0.009, 0.01, 0.34, 4, x, 0, zc, P0.post);
    for (let i = 0; i < 3; i++) F.box(0.08, 0.1, 0.07, 0.32 + (i % 2) * 0.05, 0, d * 0.3 - i * 0.09, 0xd8c49a);
    cocos(F, -0.34, d * 0.32, 6);
  } else if (age === 4) {
    F.box(0.6, 0.26, 0.4, 0, 0, zc - 0.05, P4.concreteD);
    hullRoof(F, 0, 0.26, zc - 0.05, 0.3, 0.26, 0.15, P4.glulam, P4.glulamD);
    F.box(0.3, 0.2, 0.006, 0, 0, zc + 0.152, P4.glass, 0, true);
    vaa(F, 0, d * 0.36, 0, 0.44, P4.glulam);
  } else {
    nacreShell(F, 0, 0, zc - 0.06, 0.3, 0.24, 0.28, P5.weave);
    for (let i = 0; i < 3; i++) F.cyl(0.07, 0.07, 0.06, 7, -0.25 + i * 0.25, 0, d * 0.32, P5.shellD);
    for (let i = 0; i < 3; i++) F.cyl(0.062, 0.062, 0.004, 7, -0.25 + i * 0.25, 0.06, d * 0.32, P5.algae, true);
  }
}

// ---------- Les jardins et les champs ----------

/** Un jardin des Septi (lot d'environ 2,2 × 2,2) : carrés de taros, bananiers, un arbre à pain, cocotiers, murets de basalte */
function garden(p: Parts, age: number, v: number, w: number, d: number) {
  const F = new Fr(p);
  F.box(w * 0.92, 0.008, d * 0.92, 0, 0, 0, 0x7a6a4a);
  taro(F, -w * 0.2, -d * 0.18, w * 0.42, d * 0.38, 0, v);
  taro(F, w * 0.22, -d * 0.18, w * 0.32, d * 0.38, 0, v + 3);
  for (const s of [-1, 1]) F.box(w * 0.9, 0.05, 0.05, 0, 0, s * d * 0.44, P0.basalt);
  // l'arbre à pain : un tronc, deux masses de feuillage
  F.cyl(0.03, 0.04, 0.3, 5, -w * 0.25, 0, d * 0.22, 0x6a5440);
  F.sphere(0.2, -w * 0.25, 0.38, d * 0.22, 0x3f7a34, 0.8);
  F.sphere(0.13, -w * 0.18, 0.5, d * 0.18, 0x4a8a3a, 0.8);
  for (let i = 0; i < 3; i++) {
    const x = w * (0.05 + i * 0.13), z = d * (0.2 + (i % 2) * 0.1);
    F.cyl(0.018, 0.022, 0.22, 4, x, 0, z, 0x8aa05a);
    for (let k = 0; k < 3; k++) F.add(new THREE.BoxGeometry(0.05, 0.004, 0.2).translate(0, 0, 0.1).rotateX(-0.4), x, 0.22, z, 0x6aa84a, k * 2.1 + i);
  }
  palm(F, w * 0.38, d * 0.36, 0.6, v + 1);
  shade(F, w * 0.3, -d * 0.04, 0.3 + v);
  if (v % 2) palm(F, -w * 0.4, -d * 0.38, 0.55, v + 2);
  if (age >= 5) F.box(w * 0.3, 0.02, d * 0.16, w * 0.25, 0, -d * 0.36, P5.algae);
  else bush(F, w * 0.1, -d * 0.38, 1, 0xd8484a);
}

/** Un champ des Septi (lot d'environ 3 × 2,5) : des tarodières en terrasses, bordées de basalte ; ou une cocoteraie */
function field(p: Parts, age: number, v: number, w: number, d: number) {
  const F = new Fr(p);
  if (v % 3 === 2) {
    F.box(w * 0.94, 0.006, d * 0.94, 0, 0, 0, 0x8a9a5a);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) palm(F, -w * 0.32 + i * w * 0.32, -d * 0.22 + j * d * 0.44, 0.55 + ((i + j) % 2) * 0.1, v * 7 + i * 3 + j);
    if (age >= 3) for (let i = 0; i < 4; i++) F.box(0.09, 0.08, 0.07, w * 0.4, 0, -d * 0.3 + i * 0.1, 0xd8c49a);
    return;
  }
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = (i - 0.5) * w * 0.48, z = (j - 0.5) * d * 0.48, y = (i + j) * 0.02;
    taro(F, x, z, w * 0.44, d * 0.42, y, v * 4 + i * 2 + j);
    F.box(w * 0.46, 0.03 + y, 0.03, x, 0, z + d * 0.22, P0.basalt);
  }
}

// ---------- Les défenses ----------

/** Une tour des remparts : la plate-forme de combat du pā ; la tour ronde de corail ; la tour de béton ; la tour en coque */
function tower(p: Parts, age: number, v: number) {
  const F = new Fr(p);
  if (age <= 2) {
    for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) F.cyl(0.02, 0.024, 0.6, 4, a, 0, b, P0.postD);
    F.box(0.5, 0.03, 0.5, 0, 0.6, 0, P0.post);
    for (const s of [-1, 1]) { F.rod(0.008, 0.5, 0, 0.7, s * 0.24, P0.post); F.rod(0.008, 0.5, s * 0.24, 0.7, 0, P0.post, Math.PI / 2); }
    for (let i = 0; i < 8; i++) F.cyl(0.012, 0.014, 0.16, 4, -0.21 + (i % 4) * 0.14, 0.6, i < 4 ? -0.24 : 0.24, P2.palisade);
    roof(F.sub(0, 0.82, 0), 0, 0.3, 0.24, P0.thatch, age === 2 ? [P2.lashRed, P2.lashBlack] : [P0.sennit]);
    for (const [a, b] of [[-0.2, -0.2], [0.2, 0.2]]) F.cyl(0.01, 0.01, 0.22, 4, a, 0.6, b, P0.postD);
    sunBanner(F, 0.2, -0.2, 1.15, 0.6, 0.7);
  } else if (age === 3) {
    F.cyl(0.3, 0.34, 0.6, 8, 0, 0, 0, P3.lime);
    F.cyl(0.33, 0.33, 0.04, 8, 0, 0.6, 0, P3.limeD);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; F.box(0.1, 0.08, 0.06, Math.cos(a) * 0.3, 0.64, Math.sin(a) * 0.3, P3.lime, -a + Math.PI / 2); }
    F.box(0.08, 0.12, 0.02, 0, 0.3, 0.33, P3.win, 0, true);
    sunBanner(F, 0, 0, 1.05, 0, 0.8);
  } else if (age === 4) {
    F.box(0.5, 0.7, 0.5, 0, 0, 0, P4.concrete);
    F.box(0.4, 0.05, 0.006, 0, 0.5, 0.252, P4.glass, 0, true);
    hullRoof(F, 0, 0.7, 0, 0.1, 0.3, 0.12, P4.concreteD, P4.concreteD);
    tapa(F, 0, 0.62, 0.254, 0.46, 0.024);
    sunBanner(F, 0.18, -0.18, 1.05, 0.4, 0.7);
  } else {
    stilts(F, 0, 0, 0, 0.22, 0.3, P5.shellD, 0.02, 2);
    nacreShell(F, 0, 0.3, 0, 0.05, 0.3, 0.45, P5.shell);
    F.cyl(0.006, 0.006, 0.3, 4, 0, 0.75, 0, P5.shellD);
    F.sphere(0.03, 0, 1.06, 0, S.gold, 1, 'neon');
  }
  void v;
}

/** Une porte de la ville (lot 2,4 × 1,4, le mur le long de x) : poteaux sculptés et linteau du pā ; arche de corail ; portique de béton ; arche tressée */
function gate(p: Parts, age: number, v: number) {
  const F = new Fr(p);
  if (age <= 2) {
    for (const s of [-1, 1]) {
      carvedPost(F, s * 0.42, 0, 0.85, 0.045);
      for (let i = 0; i < 4; i++) F.cyl(0.02, 0.024, 0.55, 4, s * (0.58 + i * 0.12), 0, 0, P2.palisade);
      torch(F, s * 0.42, 0.22, 0.32);
    }
    F.box(1.02, 0.08, 0.1, 0, 0.82, 0, P1.carved);
    tapa(F, 0, 0.83, 0.052, 0.96, 0.05);
    sunDisc(F, 0, 1.05, 0, 0.153, S.turmeric);
  } else if (age === 3) {
    for (const s of [-1, 1]) { F.box(0.24, 0.8, 0.4, s * 0.5, 0, 0, P3.lime); F.box(0.28, 0.05, 0.44, s * 0.5, 0.8, 0, P3.limeD); }
    F.box(1.24, 0.18, 0.4, 0, 0.66, 0, P3.lime);
    tapa(F, 0, 0.74, 0.202, 1.1, 0.04);
    for (const s of [-1, 1]) F.box(0.36, 0.5, 0.03, s * 0.19, 0, -0.1, v % 2 ? P3.paintRust : P3.paintBlue, s * 0.6);
    sunDisc(F, 0, 0.98, 0, 0.17, S.turmeric);
    for (const s of [-1, 1]) F.box(0.05, 0.06, 0.03, s * 0.5, 0.5, 0.215, LAMP, 0, true);
  } else if (age === 4) {
    for (const s of [-1, 1]) F.box(0.22, 0.7, 0.36, s * 0.5, 0, 0, P4.concrete);
    hullRoof(F, 0, 0.7, 0, 0.9, 0.24, 0.16, P4.glulam, P4.glulamD);
    tapa(F, 0, 0.6, 0.184, 0.9, 0.04);
    sunDisc(F, 0, 0.46, 0.19, 0.136, S.turmeric, 0, 0.002);
    for (const s of [-1, 1]) F.box(0.04, 0.4, 0.006, s * 0.36, 0.1, 0.19, LAMP, 0, true);
  } else {
    for (const s of [-1, 1]) nacreShell(F, s * 0.5, 0, 0, 0.02, 0.16, 0.8, P5.shell);
    F.box(1.0, 0.06, 0.16, 0, 0.78, 0, P5.weave);
    F.box(0.9, 0.02, 0.02, 0, 0.75, 0.09, S.gold, 0, 'neon');
    sunDisc(F, 0, 1.02, 0, 0.17, S.gold);
  }
  for (const s of [-1, 1]) sunBanner(F, s * 0.78, 0.4, age <= 2 ? 0.75 : 0.95, 0, 0.8);
}

/**
 * Un pan des remparts des Septi, le long de x (longueur `len`, `sink` sous le sol) : talus et palissade du pā (Antiquité,
 * Médiéval) ; mur de corail à la frise de tapa (Industriel) ; mur de béton (Moderne) ; mur tressé et son liseré d'or (Futuriste)
 */
export function septiWall(p: Parts, age: number, len: number, sink: number) {
  const F = new Fr(p);
  if (age <= 2) {
    F.box(len, 0.14 + sink, 0.34, 0, -sink, 0, P2.earth);
    const n = Math.max(2, Math.round(len / 0.11));
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + ((i + 0.5) * len) / n, h = 0.46 + hash2(i, 3, Math.round(len * 40)) * 0.08;
      F.cyl(0.018, 0.02, h, 4, x, 0.1, 0, P2.palisade);
      F.add(new THREE.ConeGeometry(0.02, 0.05, 4).translate(0, 0.025, 0), x, 0.1 + h, 0, dark(P2.palisade, 0.85));
    }
    F.rod(0.009, len, 0, 0.34, 0.026, P0.post);
    if (age === 2) F.rod(0.009, len, 0, 0.5, 0.026, P0.post);
    return;
  }
  // (les piliers, tous les 40 cm : ils rythment les pans de corail, de béton et de tresse)
  const n = Math.max(1, Math.round(len / 0.4)), xs = Array.from({ length: n + 1 }, (_, i) => -len / 2 + (i * len) / n);
  if (age === 3) {
    F.box(len, 0.08 + sink, 0.3, 0, -sink, 0, P0.basalt);
    F.box(len, 0.42, 0.26, 0, 0.08, 0, P3.lime);
    F.box(len, 0.04, 0.3, 0, 0.5, 0, P3.limeD);
    for (const x of xs) F.box(0.06, 0.5, 0.3, x, 0.04, 0, P3.limeD);
    tapa(F, 0, 0.4, 0.132, len, 0.04);
    return;
  }
  if (age === 4) {
    F.box(len, 0.56 + sink, 0.24, 0, -sink, 0, P4.concrete);
    F.box(len, 0.03, 0.27, 0, 0.56, 0, P4.concreteD);
    for (const x of xs) F.box(0.04, 0.56, 0.27, x, 0, 0, P4.concreteD);
    for (let i = 0; i < n; i++) F.box(len / n - 0.1, 0.12, 0.004, (xs[i] + xs[i + 1]) / 2, 0.16, 0.122, P4.glulam);
    tapa(F, 0, 0.42, 0.122, len, 0.04);
    return;
  }
  F.box(len, 0.54 + sink, 0.24, 0, -sink, 0, P5.weave);
  F.box(len, 0.03, 0.26, 0, 0.54, 0, P5.shell);
  for (const x of xs) F.add(new THREE.CylinderGeometry(0.035, 0.045, 0.56, 6), x, 0.28, 0, P5.shell);
  for (let i = 0; i < 3; i++) F.box(len, 0.012, 0.248, 0, 0.12 + i * 0.12, 0, P5.shellD);
  F.box(len, 0.016, 0.004, 0, 0.44, 0.122, S.gold, 0, 'neon');
}

// ---------- Les petits monuments ----------

/** Le portique des Septi (lot 1,8 × 0,5, à la place du paifang) : deux poteaux sculptés, le linteau à frise de tapa, le soleil */
function portal(p: Parts, age: number) {
  const F = new Fr(p);
  for (const s of [-1, 1]) carvedPost(F, s * 0.72, 0, 0.62, 0.035);
  F.box(1.6, 0.06, 0.08, 0, 0.62, 0, age >= 3 ? P3.lime : P1.carved);
  tapa(F, 0, 0.63, 0.042, 1.5, 0.04);
  sunDisc(F, 0, 0.84, 0, 0.17, age >= 5 ? S.gold : S.turmeric);
  for (const s of [-1, 1]) torch(F, s * 0.5, 0.12, 0.3);
}

/** La maison des conteurs de l'Antiquité (lot 1,8 × 1,6, à la place du salon de thé) : un fare ouvert, ses nattes, son tambour */
function pavilion(p: Parts, v: number) {
  const F = new Fr(p);
  sand(F, v + 41, 4, 0.6);
  for (const [a, b] of stadium(0.5, 0.42, 2)) F.cyl(0.013, 0.015, 0.26, 4, a, 0, b, P0.post);
  F.box(1.1, 0.012, 0.7, 0, 0, 0, P1.mat);
  roof(F.sub(0, 0.26, 0), 0.5, 0.52, 0.42, P0.thatch, [P0.sennit]);
  F.cyl(0.035, 0.028, 0.12, 7, 0.4, 0, 0.1, P1.carved);
  F.cyl(0.038, 0.038, 0.008, 7, 0.4, 0.12, 0.1, P0.tapa);
  for (const s of [-1, 1]) torch(F, s * 0.65, 0.55, 0.32);
  palm(F, -0.7, -0.6, 0.55, v);
}

/** Dessine un petit lot des Septi ; faux pour une sorte qu'ils prennent aux Mahina (`septiKin`) */
export function septiModel(p: Parts, kind: TownKind, age: number, v: number, w: number, d: number): boolean {
  switch (kind) {
    case 'house': house(p, age, v, w, d); return true;
    case 'workshop': workshop(p, age, v, w, d); return true;
    case 'garden': garden(p, age, v, w, d); return true;
    case 'field': field(p, age, v, w, d); return true;
    case 'tower': tower(p, age, v); return true;
    case 'gate': gate(p, age, v); return true;
    case 'paifang': portal(p, age); return true;
    case 'teahouse': if (age <= 1) { pavilion(p, v); return true; } return false;
  }
  return false;
}

/**
 * Le modèle des Mahina que prend un lot des Septi : la sorte, l'âge et la taille du modèle (cases). Le marae au centre, la
 * plateforme des chefs sur le point haut, la place des danses (puis le marché couvert), le port des pirogues, la maison des
 * conteurs ; les repères des âges récents : l'huilerie de coprah puis l'usine, la gare, le fale fono puis la tour-récif,
 * l'arcologie-récif. Null : un petit lot, dessiné ici (`septiModel`)
 */
export function septiKin(kind: TownKind, age: number): { kind: KindId; age: number; size: number } | null {
  const a = Math.max(1, Math.min(5, age));
  switch (kind) {
    case 'temple': return { kind: 'temple', age: a, size: 2 };
    case 'palace': case 'caravan': return { kind: 'acropolis', age: a, size: 3 };
    case 'market': case 'baths': return { kind: 'gather', age: a, size: 3 };
    case 'port': return { kind: 'harbor', age: a, size: 3 };
    case 'teahouse': return a >= 2 ? { kind: 'tavern', age: a, size: 1 } : null;
    case 'factory': return a <= 3 ? { kind: 'mill', age: Math.max(2, a), size: 2 } : { kind: 'carworks', age: a, size: 2 };
    case 'station': return { kind: 'station', age: Math.max(3, a), size: 2 };
    case 'skyscraper': return a >= 5 ? { kind: 'house', age: 5, size: 1 } : { kind: 'senate', age: 4, size: 2 };
    case 'arcology': return { kind: 'arcology', age: 5, size: 3 };
  }
  return null;
}
