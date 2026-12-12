import * as THREE from 'three';
import { Parts, setKinTint } from '../parts';
import { hash2 } from '../../core/rng';
import { Fr, P0, P1, dark, paepae, tapa, carvedPost, vaa, cocos, bush, sand, cloth, HAIR, TARO, WATER } from './mahina/kit';
import { S, SEPTI_TINT, sunBanner, roof, torch } from './septi';
import type { LandKind } from '../../world/septiLands';

/**
 * Les objets des terres des Septi, hors du village (`world/septiLands.ts`) : pirogues tirées sur la plage, séchoir à
 * poissons, filets, four de terre, bosquets, habitants, le marae du promontoire, la tour de guet, le tiki de la forêt, les
 * pêcheurs du lagon, les cases et les tarodières des hameaux. Mêmes conventions que `septi.ts` : origine au pied de l'objet,
 * façade vers +z, 1 = une case. On les voit surtout de loin et il y en a des dizaines : des formes simples, des couleurs
 * franches (le chaume, le bandeau d'ocre), quelques centaines de triangles chacun
 */

const SKIN = 0x8a5a3c, FISH = 0xa8b8bc, NET = 0x5a4a3a;

/**
 * Un habitant immobile (sans le kit des personnages : quelques boîtes), tourné de `ry`. `pose` : 0 debout, 1 un panier sur la
 * tête, 2 une lance de pêche, 3 un enfant, 4 assis, 5 une conque aux lèvres
 */
export function villager(F: Fr, u: number, w: number, ry: number, i: number, pose = 0, v = 0) {
  const G = F.sub(u, v, w, ry), c = cloth(2, i), k = pose === 3 ? 0.68 : 0.92 + (i % 3) * 0.06;
  const sit = pose === 4, y0 = sit ? -0.05 * k : 0;
  if (sit) G.box(0.054, 0.022, 0.07 * k, 0, 0, 0.03, SKIN);
  else G.box(0.054, 0.07 * k, 0.024, 0, 0, 0, SKIN);
  G.box(0.06 * k / 0.95, 0.05 * k, 0.036, 0, y0 + 0.065 * k, 0, c);
  G.box(0.056 * k / 0.95, 0.04 * k, 0.032, 0, y0 + 0.112 * k, 0, i % 2 ? c : SKIN);
  const up = pose === 1 || pose === 5;
  for (const s of [-1, 1]) G.box(0.016, 0.07 * k, 0.018, s * 0.038 * k / 0.95, y0 + (up ? 0.13 : 0.08) * k, up ? 0.01 : 0, SKIN, 0, false, s * (up ? 2.6 : 0.12));
  G.box(0.036 * k, 0.036 * k, 0.034 * k, 0, y0 + 0.152 * k, 0, SKIN);
  G.box(0.04 * k, 0.016 * k, 0.038 * k, 0, y0 + 0.184 * k, -0.002, HAIR);
  if (pose === 1) { G.cyl(0.04, 0.03, 0.03, 6, 0, y0 + 0.2 * k, 0, P1.mat); G.sphere(0.016, 0.01, y0 + 0.235 * k, 0, TARO); G.sphere(0.014, -0.012, y0 + 0.232 * k, 0.01, 0x6a4a2a); }
  if (pose === 2) G.add(new THREE.CylinderGeometry(0.004, 0.004, 0.34, 4).translate(0, 0.17, 0), 0.045, 0.02, 0.02, P0.postD, 0, false, -0.25);
  if (pose === 5) G.add(new THREE.ConeGeometry(0.014, 0.05, 6).rotateX(Math.PI / 2), 0, y0 + 0.155 * k, 0.04, 0xf2e2c8);
}

/** Une pirogue tirée sur le sable, la proue vers la mer (+z) : la coque et son balancier, les pagaies, une nasse */
function canoe(F: Fr, v: number) {
  sand(F, v + 77, 3, 0.36);
  const G = F.sub(0, 0, 0, Math.PI / 2 + ((v % 3) - 1) * 0.12), hull = v % 3 ? P0.postD : P0.post;
  vaa(G, 0, 0, 0, 0.62, hull);
  for (const s of [-1, 1]) G.rod(0.005, 0.16, s * 0.1 - 0.05, 0.05, 0.02, P0.post, Math.PI / 2 + s * 0.2);
  G.rod(0.012, 0.36, 0.02, 0.012, -0.16, P0.post);
  if (v % 2 === 0) { F.cyl(0.03, 0.02, 0.06, 6, 0.2, 0, -0.12, P1.mat); for (let i = 0; i < 3; i++) F.box(0.04, 0.008, 0.012, 0.2 + (i - 1) * 0.012, 0.03, -0.12, FISH, i); }
  if (v % 4 === 1) villager(F, -0.2, -0.15, 0.4 + v, v, 2);
}

/** Le séchoir à poissons : deux chevalets, la perche, les poissons pendus ; un panier, une natte */
function rack(F: Fr, v: number) {
  sand(F, v + 13, 3, 0.36);
  for (const s of [-1, 1]) for (const t of [-1, 1]) F.add(new THREE.CylinderGeometry(0.006, 0.008, 0.32, 4).translate(0, 0.16, 0), s * 0.38, 0, t * 0.06, P0.postD, 0, false, t * 0.22);
  F.rod(0.007, 0.86, 0, 0.3, 0, P0.post);
  F.rod(0.005, 0.86, 0, 0.22, 0, P0.bamboo);
  for (let i = 0; i < 12; i++) {
    const x = -0.36 + (i % 6) * 0.145, y = i < 6 ? 0.3 : 0.22;
    F.box(0.002, 0.03, 0.002, x, y - 0.03, 0, NET);
    F.add(new THREE.ConeGeometry(0.014, 0.07, 4).rotateX(Math.PI), x, y - 0.065, 0, hash2(i, v, 3) > 0.5 ? FISH : dark(FISH, 0.78), i);
  }
  F.cyl(0.04, 0.03, 0.05, 6, 0.3, 0, 0.2, P1.mat);
  F.box(0.3, 0.004, 0.2, -0.2, 0, 0.2, P1.mat, 0.3);
  if (v % 2) villager(F, -0.1, 0.18, Math.PI + 0.3, v, 4);
}

/** Les filets qui sèchent sur leur cadre, les flotteurs, un tas de filet roulé */
function nets(F: Fr, v: number) {
  const N = F.sub(0, 0, 0, 0);
  for (const s of [-1, 1]) N.cyl(0.006, 0.008, 0.3, 4, s * 0.3, 0, 0, P0.postD);
  N.rod(0.006, 0.64, 0, 0.29, 0, P0.post);
  for (let i = 0; i < 8; i++) N.box(0.003, 0.22, 0.003, -0.26 + i * 0.074, 0.06, 0, NET);
  for (let i = 0; i < 4; i++) N.box(0.58, 0.003, 0.003, 0, 0.09 + i * 0.055, 0, NET);
  for (let i = 0; i < 6; i++) N.sphere(0.012, -0.25 + i * 0.1, 0.285, 0.008, i % 2 ? S.turmeric : P0.tapa);
  F.sphere(0.07, 0.12, 0, 0.14, NET, 0.35);
  if (v % 3 === 0) villager(F, -0.12, 0.14, Math.PI + 0.5, v, 0);
}

/** Cocotier léger : un tronc à quatre pans qui penche, quatre palmes */
function lightPalm(F: Fr, u: number, w: number, h: number, seed: number) {
  const lean = (hash2(seed, 1, 7) - 0.5) * 0.4, la = hash2(seed, 2, 7) * Math.PI * 2;
  const tx = u + Math.cos(la) * lean * h * 0.3, tz = w + Math.sin(la) * lean * h * 0.3;
  F.add(new THREE.CylinderGeometry(0.014, 0.022, h, 4).translate(0, h / 2, 0), u, 0, w, 0x8a7458, la, false, lean * 0.6);
  for (let i = 0; i < 4; i++) F.add(new THREE.BoxGeometry(0.07, 0.006, 0.3).translate(0, 0, 0.15).rotateX(0.5 + (i % 2) * 0.2), tx, h, tz, i % 2 ? 0x5f9442 : 0x4f8436, (i / 4) * Math.PI * 2 + seed);
}

/** Toit en croupe de chaume : une pyramide à quatre pans, `W` × `D` à sa base, `H` de haut, posée à `y` */
function hip(F: Fr, W: number, D: number, H: number, y: number, c: number) {
  F.add(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).scale(W, H, D).translate(0, H / 2, 0), 0, y, 0, c);
}

/**
 * Une case des hameaux : la longue case basse sous son toit en croupe, la case ronde au toit conique, le fare ouvert sur ses
 * poteaux (une natte, quelqu'un à l'ombre), la case sur pilotis. Un bandeau d'ocre, la porte sculptée. Aux âges récents, la
 * chaux de corail et la tôle peinte au curcuma ou à l'ocre ; au dernier, un panneau solaire
 */
function hut(F: Fr, v: number, age: number) {
  const shape = v % 4, modern = age >= 4;
  const roofC = modern ? (v % 2 ? S.turmeric : S.ochre) : [P0.thatch, P0.thatchL, P0.thatchD][v % 3], wall = modern ? 0xf4e2c0 : v % 2 ? P0.tapa : P1.mat;
  sand(F, v, 2, 0.38);
  let top = 0;
  if (shape === 1) {
    F.cyl(0.25, 0.26, 0.22, 7, 0, 0, 0, wall);
    F.cyl(0.262, 0.262, 0.03, 7, 0, 0.13, 0, S.ochre);
    F.add(new THREE.ConeGeometry(0.44, 0.44, 7).translate(0, 0.22, 0), 0, 0.2, 0, roofC);
    F.box(0.08, 0.15, 0.02, 0, 0, 0.25, P1.carvedD);
    top = 0.64;
  } else if (shape === 2) {
    for (const [a, b] of [[-0.3, -0.18], [0.3, -0.18], [-0.3, 0.18], [0.3, 0.18]]) F.cyl(0.013, 0.015, 0.24, 4, a, 0, b, P0.post);
    F.box(0.5, 0.006, 0.3, 0, 0, 0, P1.mat);
    hip(F, 0.82, 0.56, 0.36, 0.22, roofC);
    villager(F, 0.1, 0.02, 0.4 + v, v, 4);
    top = 0.58;
  } else {
    const W = shape === 0 ? 0.66 : 0.44, D = shape === 0 ? 0.38 : 0.36, y0 = shape === 3 ? 0.16 : 0;
    if (shape === 3) for (const [a, b] of [[-0.18, -0.14], [0.18, -0.14], [-0.18, 0.14], [0.18, 0.14]]) F.cyl(0.012, 0.014, 0.17, 4, a, 0, b, P0.postD);
    F.box(W, 0.22, D, 0, y0, 0, wall);
    F.box(W + 0.006, 0.03, D + 0.006, 0, y0 + 0.13, 0, S.ochre);
    F.box(0.08, 0.15, 0.012, 0, y0, D / 2 + 0.002, P1.carvedD);
    hip(F, W + 0.22, D + 0.22, 0.38, y0 + 0.2, roofC);
    F.rod(0.01, W * 0.5, 0, y0 + 0.57, 0, P0.postD);
    if (shape === 3) F.box(0.06, 0.01, 0.18, 0, 0.08, D / 2 + 0.1, P0.post, 0, false, 0);
    top = y0 + 0.58;
  }
  if (age >= 5) F.box(0.18, 0.01, 0.12, 0, top - 0.12, -0.12, 0x2e4a6a, 0.3);
  if (v % 3 === 0) lightPalm(F, 0.42, -0.3, 0.8 + hash2(v, 3, 9) * 0.3, v);
  else if (v % 3 === 1) bush(F, -0.42, 0.3, 1.1, v % 2 ? 0xd8484a : 0xf4ecd8);
}

/** La tarodière : la boue, l'eau, des touffes de feuilles en cœur ; quelqu'un qui y travaille, une fois sur deux */
function taroField(F: Fr, v: number) {
  F.box(1.2, 0.03, 1.0, 0, 0, 0, 0x6a5a40);
  F.box(1.1, 0.004, 0.9, 0, 0.03, 0, WATER);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
    F.add(new THREE.ConeGeometry(0.08, 0.08, 4).rotateX(Math.PI), -0.42 + i * 0.28, 0.12, -0.3 + j * 0.3, (i + j) % 2 ? TARO : dark(TARO, 0.85), hash2(i, j, v) * 6);
  if (v % 2) villager(F, 0.1, 0.05, v, v, 0, 0.02);
}

/** Le four de terre (umu) : le tertre de feuilles sur les pierres chaudes, le bois, une femme qui veille ; la fumée est posée par la vue */
function oven(F: Fr, v: number) {
  F.sphere(0.07, 0, 0, 0, 0x6f8a3e, 0.45);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; F.sphere(0.02, Math.cos(a) * 0.085, 0.006, Math.sin(a) * 0.085, i % 2 ? P0.basalt : P0.basaltL, 0.7); }
  for (let i = 0; i < 2; i++) F.rod(0.008, 0.14, -0.15, 0.01 + i * 0.014, 0.08 + i * 0.01, P0.post, 0.3 * i);
  villager(F, 0.12, 0.1, -2.2 + v, v + 1, 4);
}

/** Un bosquet : deux ou trois cocotiers, un bananier ou un buisson fleuri */
function grove(F: Fr, v: number) {
  const n = 2 + (v % 2);
  for (let i = 0; i < n; i++) { const a = i * 2.4 + v, r = i ? 0.28 : 0.05; lightPalm(F, Math.cos(a) * r, Math.sin(a) * r, 0.85 + hash2(v, i, 5) * 0.35, v + i * 7); }
  if (v % 3 === 0) {
    F.cyl(0.02, 0.026, 0.24, 5, 0.3, 0, -0.2, 0x8aa05a);
    for (let i = 0; i < 5; i++) F.add(new THREE.BoxGeometry(0.06, 0.004, 0.24).translate(0, 0, 0.12).rotateX(-0.45), 0.3, 0.24, -0.2, i % 2 ? 0x6aa84a : 0x5a9a3e, i * 1.3 + v);
  } else bush(F, -0.3, 0.22, 1.1, v % 2 ? 0xd8484a : 0xf4ecd8);
}

/** Des passants : un, deux ou trois, en poses variées */
function folk(F: Fr, v: number) {
  const n = 1 + (v % 3);
  for (let i = 0; i < n; i++) villager(F, (i - (n - 1) / 2) * 0.09, (i % 2) * 0.05, ((v + i) % 5) * 0.6, v + i, [0, 1, 3, 0, 2][(v + i) % 5]);
}

/**
 * Le marae du promontoire, face à la mer (+z) : la cour pavée sur son paepae, l'ahu de pierre au fond en deux gradins, ses
 * pierres levées et le tiki du milieu, les bannières du soleil, les torches, les offrandes ; un prêtre devant l'ahu
 */
function marae(F: Fr, v: number) {
  paepae(F, 0, 0, 2.3, 1.7, 0.1, v + 3, 0xcfc6b0, true);
  const T = F.sub(0, 0.1, 0);
  sand(T, v + 9, 6, 0.8, 0xe8e0cc);
  // l'ahu : deux gradins de basalte au fond, les pierres levées dessus
  T.box(2.0, 0.16, 0.4, 0, 0, -0.6, P0.basalt);
  T.box(1.6, 0.14, 0.26, 0, 0.16, -0.64, dark(P0.basaltL, 0.9));
  for (let i = 0; i < 5; i++) T.box(0.12, 0.2 + hash2(i, v, 4) * 0.12, 0.05, -0.6 + i * 0.3, 0.3, -0.64, i % 2 ? P0.basalt : P0.basaltL, (hash2(i, v, 5) - 0.5) * 0.3);
  carvedPost(T, 0, -0.45, 0.42, 0.034);
  T.box(0.1, 0.06, 0.02, 0, 0.3, -0.41, P1.carvedD);
  for (const s of [-1, 1]) {
    sunBanner(T, s * 1.0, -0.4, 0.9, 0, 1.2);
    torch(T, s * 1.0, 0.65, 0.34);
    torch(T, s * 0.45, 0.72, 0.3);
    carvedPost(T, s * 0.7, -0.35, 0.3, 0.02, true);
  }
  // les offrandes au pied de l'ahu, les fleurs, la tapa
  cocos(T, -0.25, -0.3, 6);
  cocos(T, 0.3, -0.32, 4);
  for (const s of [-1, 1]) bush(T, s * 0.55, -0.28, 0.9, s > 0 ? S.turmeric : 0xd8484a);
  tapa(T, 0, 0.18, -0.47, 1.4, 0.026);
  villager(T, 0, 0.1, Math.PI, v, 0);
  villager(T, -0.35, 0.35, Math.PI + 0.4, v + 1, 4);
}

/**
 * La tour de guet du haut de la colline : quatre perches de bambou et leurs croisillons, l'échelle, la plate-forme et son
 * garde-corps, le toit de palmes et la bannière du soleil ; le guetteur et sa conque
 */
function watch(F: Fr, v: number) {
  const H = 1.4, L = 0.24;
  F.cyl(0.36, 0.4, 0.05, 8, 0, 0, 0, P0.basalt);
  for (const [a, b] of [[-L, -L], [L, -L], [-L, L], [L, L]]) F.add(new THREE.CylinderGeometry(0.017, 0.022, H, 5).translate(0, H / 2, 0), a, 0.04, b, P0.bamboo, 0, false, 0);
  // les croisillons, sur les quatre faces, en deux étages
  for (const y of [0.45, 0.95]) for (let f = 0; f < 4; f++) {
    const G = F.sub(0, 0, 0, (f * Math.PI) / 2);
    G.add(new THREE.CylinderGeometry(0.006, 0.006, 0.66, 4).rotateZ(0.95), 0, y, L, P0.post);
    G.add(new THREE.CylinderGeometry(0.006, 0.006, 0.66, 4).rotateZ(-0.95), 0, y, L, P0.post);
  }
  // l'échelle, appuyée sur la face avant
  const E = F.sub(0, 0, L + 0.25, 0);
  for (const s of [-1, 1]) E.add(new THREE.CylinderGeometry(0.008, 0.008, 1.5, 4).translate(0, 0.75, 0), s * 0.07, 0, 0, P0.post);
  for (let i = 0; i < 9; i++) E.rod(0.005, 0.15, 0, 0.12 + i * 0.15, -i * 0.026, P0.postD);
  // la plate-forme, le garde-corps, le toit
  F.box(0.66, 0.04, 0.66, 0, H, 0, P0.post);
  for (let f = 0; f < 4; f++) { const G = F.sub(0, H, 0, (f * Math.PI) / 2); G.rod(0.006, 0.62, 0, 0.16, 0.31, P0.bamboo); G.box(0.6, 0.08, 0.004, 0, 0.04, 0.315, P1.mat); }
  for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) F.cyl(0.008, 0.008, 0.42, 4, a, H, b, P0.postD);
  roof(F.sub(0, H + 0.42, 0), 0.01, 0.46, 0.34, P0.thatch, [P0.sennit]);
  sunBanner(F, 0.3, -0.3, H + 1.05, Math.PI / 4, 1);
  tapa(F, 0, H + 0.13, 0.32, 0.5, 0.026);
  villager(F, 0.05, 0.12, 0.3 + v, v, 5, H + 0.04);
  // au pied : un tas de bois pour le feu d'alarme, une jarre
  for (let i = 0; i < 5; i++) F.rod(0.012, 0.22, -0.45, 0.06 + (i % 2) * 0.02, 0.1 + i * 0.025, P0.post, 0.4 * i);
  F.cyl(0.04, 0.03, 0.08, 6, 0.45, 0.05, 0.2, 0x8a5a3a);
}

/** Le tiki de la forêt, dans sa clairière : la statue sur sa pierre, son collier de fleurs, les offrandes, deux torches, un cercle de pierres */
function tiki(F: Fr, v: number) {
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; F.sphere(0.04, Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55, i % 2 ? P0.basalt : P0.basaltL, 0.6); }
  F.box(0.36, 0.08, 0.3, 0, 0, -0.1, P0.basaltL);
  const T = F.sub(0, 0.08, -0.1), W = P1.carved, D = P1.carvedD;
  // les jambes fléchies, le corps, les mains sur le ventre, la grosse tête
  for (const s of [-1, 1]) { T.box(0.07, 0.12, 0.09, s * 0.06, 0, 0, W); T.box(0.08, 0.03, 0.12, s * 0.06, 0, 0.02, D); }
  T.box(0.22, 0.26, 0.15, 0, 0.12, 0, W);
  for (const s of [-1, 1]) { T.box(0.05, 0.16, 0.05, s * 0.12, 0.2, 0.03, W); T.box(0.09, 0.04, 0.04, s * 0.05, 0.2, 0.08, D); }
  T.box(0.3, 0.26, 0.22, 0, 0.38, 0, W);
  T.box(0.32, 0.05, 0.24, 0, 0.62, 0, D);
  for (const s of [-1, 1]) {
    T.add(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 10).rotateX(Math.PI / 2), s * 0.07, 0.52, 0.11, 0xf2ecdc);
    T.add(new THREE.CylinderGeometry(0.018, 0.018, 0.024, 8).rotateX(Math.PI / 2), s * 0.07, 0.52, 0.115, 0x2a2420);
    T.box(0.03, 0.08, 0.02, s * 0.17, 0.42, 0.02, D);
  }
  T.box(0.18, 0.05, 0.02, 0, 0.41, 0.11, 0x3a2418);
  T.box(0.14, 0.015, 0.022, 0, 0.43, 0.112, 0xf2ecdc);
  for (let i = 0; i < 9; i++) { const a = -1.3 + (i / 8) * 2.6; T.sphere(0.018, Math.sin(a) * 0.13, 0.27 - Math.cos(a) * 0.02, Math.cos(a) * 0.09, i % 2 ? S.turmeric : 0xd8484a); }
  // les offrandes, les torches, les fleurs
  cocos(F, 0.25, 0.15, 5);
  F.box(0.12, 0.02, 0.08, -0.2, 0, 0.18, 0x9aa83a, 0.4);
  for (const s of [-1, 1]) { torch(F, s * 0.38, 0.05, 0.36); bush(F, s * 0.3, -0.35, 1.1, s > 0 ? S.turmeric : 0xf4ecd8); }
  if (v % 2) villager(F, 0.05, 0.42, Math.PI + 0.2, v, 4);
}

/** Les pêcheurs du lagon : la pirogue à balancier sur l'eau, le pêcheur debout à la lance, le pagayeur assis, le filet en rond */
function boat(F: Fr, v: number) {
  vaa(F, 0, 0, 0, 0.7, v % 2 ? P0.postD : P0.post);
  villager(F, 0.18, 0, Math.PI / 2 + 0.4, v, 2, 0.02);
  villager(F, -0.2, 0, -Math.PI / 2, v + 1, 4, 0.06);
  F.add(new THREE.CylinderGeometry(0.004, 0.004, 0.32, 4).translate(0, 0.16, 0), -0.32, 0.04, 0.03, P0.post, 0, false, 1.1);
  if (v % 2 === 0) for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; F.box(0.07, 0.004, 0.004, 0.1 + Math.cos(a) * 0.22, 0.004, 0.36 + Math.sin(a) * 0.22, NET, -a + Math.PI / 2); }
  if (v % 2 === 0) for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; F.sphere(0.012, 0.1 + Math.cos(a) * 0.22, 0.006, 0.36 + Math.sin(a) * 0.22, S.turmeric); }
}

/** La pirogue du lac, tirée sur la rive, et ses pagaies */
function lakeCanoe(F: Fr, v: number) {
  vaa(F, 0, 0, Math.PI / 2, 0.55, P0.post);
  F.rod(0.005, 0.2, 0.14, 0.01, 0.1, P0.postD, 0.4);
  if (v % 2) cocos(F, -0.12, 0.08, 3);
}

/** Dessine un objet des terres ; `age` : l'âge des modèles du village (les cases le suivent) */
export function landGeo(kind: LandKind, v: number, age = 2): Parts {
  const p = new Parts(), F = new Fr(p);
  setKinTint(SEPTI_TINT);
  try {
    switch (kind) {
      case 'house': hut(F, v, age); break;
      case 'garden': taroField(F, v); break;
      case 'canoe': canoe(F, v); break;
      case 'rack': rack(F, v); break;
      case 'nets': nets(F, v); break;
      case 'oven': oven(F, v); break;
      case 'grove': grove(F, v); break;
      case 'folk': folk(F, v); break;
      case 'marae': marae(F, v); break;
      case 'watch': watch(F, v); break;
      case 'tiki': tiki(F, v); break;
      case 'boat': boat(F, v); break;
      case 'lakeCanoe': lakeCanoe(F, v); break;
    }
  } finally { setKinTint(null); }
  return p;
}

/** Les objets dessinés plus grands que nature, pour qu'on les lise de loin (pirogues, pêcheurs, passants) */
export const LAND_SCALE: Partial<Record<LandKind, number>> = { house: 1.35, canoe: 1.5, boat: 1.6, lakeCanoe: 1.4, folk: 1.25, rack: 1.2, nets: 1.2, grove: 1.7 };

/** Les variantes d'un objet (au-delà, le cache les replie) */
export const LAND_VARIANTS = 8;

