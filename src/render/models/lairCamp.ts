import * as THREE from 'three';
import type { Parts } from '../parts';
import { Fr as F3, person } from '../frame';
import { Fr, P0 } from './mahina/kit';
import { P, lairFlag, lamp, reaver, canon } from './pirate';
import { S, sunBanner, sunDisc, roof, torch } from './septi';
import { septiPirogue } from './septiPirogue';
import { hash2 } from '../../core/rng';

/**
 * Les lots de la campagne autour du repaire de Coque-Noire (`world/pirateLair.ts`, `lairCampLots`). Pendant la guerre, à la
 * manière des Écumeurs : la barricade de caisses, de tonneaux et de pieux, la batterie du quai, le projecteur. Après la
 * victoire, à la manière des Septi : leurs bannières au soleil, leur marché sur le quai, leurs pirogues. Conventions du
 * repaire : origine au centre du lot, façade vers +z, 1 = une case, `a` de 2 (Médiéval) à 5 (Futuriste)
 */

const SEPTI_CLOTH = [S.turmeric, S.ochre, S.coral, S.algae, 0xd4ae62];
const R = (v: number, i: number) => hash2(v, i, 173);

/** Un Septi debout, à leurs couleurs (pagne curcuma, ocre, corail ou vert d'algue) */
function septi(p: Parts, x: number, z: number, ry: number, v: number, arms: 'down' | 'up' | 'out' | 'one' | 'front' = 'down', y = 0) {
  person(new F3(p, 0, 0, 0, 1, 0), x, z, ry, SEPTI_CLOTH[v % SEPTI_CLOTH.length], { y, legs: 0x7a5a3e, arms, hair: 0x1e1814, skin: 0x9a6a46 });
}

/** La barricade : des caisses, des tonneaux, des pieux croisés ; des sacs de sable (Industriel) ; des fils de fer (Moderne) ; de la tôle et du néon (Futuriste) */
function barricade(p: Parts, a: number, v: number, w: number, d: number) {
  const n = Math.max(2, Math.round(w / 0.42));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n), r = R(v, i);
    if (r < 0.45) {
      p.box(0.24, 0.2, 0.22, x, 0, (r - 0.2) * 0.2, [P.plank, P.plankL, P.plankD][i % 3], r);
      if (r < 0.2) p.box(0.18, 0.16, 0.18, x + 0.02, 0.2, 0, P.plankD, r * 3);
    } else if (r < 0.75) {
      for (const dz of [-0.06, 0.07]) p.cyl(0.075, 0.07, 0.2, 7, x + (r - 0.6) * 0.2, 0, dz, P.plankD);
      p.cyl(0.078, 0.078, 0.015, 7, x + (r - 0.6) * 0.2, 0.09, -0.06, P.iron);
    } else {
      // les pieux croisés, pointes vers l'extérieur
      p.add(new THREE.CylinderGeometry(0.015, 0.02, 0.36, 4).rotateZ(0.6).rotateX(0.5), x, 0.12, 0.06, P.plankD);
      p.add(new THREE.CylinderGeometry(0.015, 0.02, 0.36, 4).rotateZ(-0.6).rotateX(0.5), x, 0.12, 0.06, P.plankD);
      p.add(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 4).rotateZ(Math.PI / 2), x, 0.12, 0.02, P.plankD);
    }
  }
  // les sacs de sable devant, en deux rangs
  if (a >= 3) for (let row = 0; row < 2; row++) for (let i = 0; i < n * 2 - row; i++) {
    p.add(new THREE.IcosahedronGeometry(0.07, 0).scale(1.4, 0.55, 0.9), -w / 2 + 0.12 + row * 0.1 + i * (w / (n * 2)), 0.04 + row * 0.07, d / 2 - 0.12, a >= 4 ? 0x8a8a6a : 0xb8a27a);
  }
  // le fil de fer sur ses piquets
  if (a >= 4) {
    for (let i = 0; i <= n; i++) p.cyl(0.008, 0.008, 0.3, 4, -w / 2 + i * (w / n), 0, -d / 2 + 0.08, P.iron);
    for (const y of [0.12, 0.24]) p.add(new THREE.TorusGeometry(0.06, 0.004, 3, 8).scale(w / 0.12, 1, 1), 0, y, -d / 2 + 0.08, 0x5a5a5e, 0, false, 0, Math.PI / 2);
  }
  // la tôle rouillée et une barre de néon
  if (a >= 5) { p.box(w * 0.5, 0.28, 0.03, -w * 0.2, 0, -0.08, P.rust, 0.1); p.box(w * 0.4, 0.02, 0.02, w * 0.15, 0.26, -0.02, P.neon, 0, 'neon'); }
  // une lanterne sur un pieu, un drapeau, et deux écumeurs qui montent la garde
  p.cyl(0.012, 0.014, 0.42, 4, w / 2 - 0.1, 0, -0.1, P.plankD);
  lamp(p, a, w / 2 - 0.1, 0.42, -0.1, 0.8);
  if (w > 1.5) lairFlag(p, -w / 2 + 0.12, 0, -0.12, 0.55, 0.9);
  reaver(p, a, -w * 0.15, -0.3, Math.PI, 0, v, 'front');
  if (w > 1.5) reaver(p, a, w * 0.25, -0.34, Math.PI + 0.4, 0, v + 3, 'one');
}

/** La batterie du quai : la plate-forme, ses deux canons vers le large, la poudre, les boulets, les servants, le pavillon */
function battery(p: Parts, a: number, v: number, w: number, d: number) {
  const floor = a >= 4 ? P.concrete : a === 3 ? P.stone : P.plank;
  p.box(w, 0.06, d, 0, 0, 0, floor);
  // le parapet devant, en pierre (Industriel), en béton et ses meurtrières (Moderne)
  p.box(w, 0.16, 0.1, 0, 0.06, d / 2 - 0.05, a >= 4 ? P.concreteD : a === 3 ? P.stoneD : P.plankD);
  if (a === 2) for (let i = 0; i < 5; i++) p.cyl(0.02, 0.024, 0.26, 4, -w / 2 + 0.1 + i * ((w - 0.2) / 4), 0.06, d / 2 - 0.05, P.plankD);
  for (const s of [-1, 1]) canon(p, a, s * w * 0.24, 0.06, d * 0.05, 0);
  // les tonneaux de poudre et leur bâche, la pyramide de boulets
  for (let i = 0; i < 3; i++) p.cyl(0.05, 0.045, 0.12, 7, -w / 2 + 0.1 + i * 0.1, 0.06, -d / 2 + 0.12, P.plankD);
  p.box(0.34, 0.02, 0.14, -w / 2 + 0.2, 0.18, -d / 2 + 0.12, P.sailG, 0.08);
  for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 3 - lv; i++) for (let j = 0; j < 3 - lv; j++)
    p.sphere(0.028, w / 2 - 0.2 + (i - (2 - lv) / 2) * 0.055, 0.09 + lv * 0.045, -d / 2 + 0.18 + (j - (2 - lv) / 2) * 0.055, 0x2e2e2e);
  // le mât au pavillon, la lanterne, les servants
  lairFlag(p, w / 2 - 0.06, 0.06, d / 2 - 0.14, 0.7, 1, Math.PI);
  lamp(p, a, -w / 2 + 0.06, 0.24, d / 2 - 0.06, 0.8);
  reaver(p, a, -w * 0.24, -0.16, 0, 0.06, v, 'front');
  reaver(p, a, w * 0.24, -0.2, 0.3, 0.06, v + 1, 'one');
  reaver(p, a, 0, -d / 2 + 0.2, -0.6, 0.06, v + 2, 'up');
}

/** Le projecteur : sa tour de bois (ou de béton, ou de ferraille), le phare qui balaie la passe, ses haubans */
function searchlight(p: Parts, a: number, v: number) {
  const H = 0.9, col = a >= 5 ? P.rust : P.iron;
  if (a >= 4) p.box(0.42, 0.12, 0.42, 0, 0, 0, P.concreteD);
  // le muret de sacs de sable autour du pied, l'échelle, le coffre du groupe électrogène
  for (let i = 0; i < 14; i++) {
    const t = (i / 14) * Math.PI * 2;
    p.add(new THREE.IcosahedronGeometry(0.06, 0).scale(1.4, 0.6, 0.9), Math.cos(t) * 0.34, 0.03 + (i % 2) * 0.05, Math.sin(t) * 0.34, i % 3 ? 0x8a8a6a : 0x9a9474, -t);
  }
  for (const s of [-1, 1]) p.cyl(0.008, 0.008, H, 4, s * 0.05, 0.12, 0.16, col);
  for (let k = 1; k < 8; k++) p.box(0.1, 0.008, 0.008, 0, 0.12 + (k * H) / 8, 0.16, col);
  p.box(0.16, 0.12, 0.12, 0.3, 0, -0.18, a >= 5 ? P.tin2 : 0x5a6a5a, 0.3);
  p.cyl(0.012, 0.012, 0.1, 4, 0.34, 0.12, -0.2, P.iron);
  for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) p.add(new THREE.CylinderGeometry(0.02, 0.026, H, 5).translate(0, H / 2, 0), x * 0.8, 0.12, z * 0.8, col, 0, false, x * -0.08, z * 0.08);
  for (const y of [0.35, 0.65]) for (const r of [0, Math.PI / 2]) p.box(0.26, 0.012, 0.012, 0, 0.12 + y, 0, col, r, false, 0.5);
  p.box(0.36, 0.03, 0.36, 0, 0.12 + H, 0, a >= 4 ? P.concrete : P.plankD);
  // la rambarde, le projecteur sur sa fourche, sa lentille qui luit, le guetteur
  for (const s of [-1, 1]) { p.box(0.36, 0.012, 0.012, 0, 0.27 + H, s * 0.17, col); p.box(0.012, 0.012, 0.36, s * 0.17, 0.27 + H, 0, col); }
  p.box(0.12, 0.06, 0.04, 0, 0.15 + H, 0, col);
  p.add(new THREE.CylinderGeometry(0.075, 0.07, 0.16, 10).rotateX(Math.PI / 2 - 0.2), 0, 0.26 + H, 0.02, 0x3e4044);
  p.add(new THREE.CircleGeometry(0.068, 10).rotateX(-0.2), 0, 0.28 + H, 0.105, a >= 5 ? P.neon : 0xfff2c4, 0, a >= 5 ? 'neon' : true);
  reaver(p, a, -0.1, -0.08, 0.4, 0.15 + H, v, 'front');
  if (a >= 5) p.box(0.4, 0.015, 0.015, 0, 0.13 + H, 0.18, P.neon, 0, 'neon');
}

/** La bannière des Septi plantée : leur hampe, la toile ocre au soleil, un cairn de basalte, une torche, une garde */
function septiFlag(p: Parts, a: number, v: number) {
  const F = new Fr(p);
  for (let i = 0; i < 6; i++) F.sphere(0.06 - i * 0.004, Math.cos(i * 1.7) * 0.07, i < 4 ? 0 : 0.06, Math.sin(i * 1.7) * 0.07, i % 2 ? P0.basalt : P0.basaltL, 0.7);
  sunBanner(F, 0, 0, 0.95, 0, 1.4);
  torch(F, 0.22, 0.12, 0.32);
  if (a >= 4) F.cyl(0.03, 0.03, 0.02, 8, 0, 0.95, 0, S.gold, true);
  septi(p, -0.18, 0.18, 0.2, v, 'one');
}

/** Le marché des Septi sur le quai : deux étals sous leurs toits de palmes, les poissons, les fruits, les nattes, les marchandes */
function septiMarket(p: Parts, a: number, v: number) {
  const F = new Fr(p);
  F.box(0.92, 0.01, 0.8, 0, 0, 0, a >= 4 ? 0xd8c8a8 : P0.sand);
  for (const [k, x, z, ry] of [[0, -0.22, -0.12, 0.1], [1, 0.24, 0.14, -0.2]] as [number, number, number, number][]) {
    const G = F.sub(x, 0, z, ry);
    for (const [a2, b] of [[-0.16, -0.12], [0.16, -0.12], [-0.16, 0.12], [0.16, 0.12]]) G.cyl(0.009, 0.011, 0.3, 4, a2, 0, b, P0.post);
    roof(G.sub(0, 0.3, 0), 0.2, 0.22, 0.16, P0.thatch, [S.turmeric, S.ochre]);
    // la table, et dessus : des poissons en rang ou des régimes de bananes, des noix de coco, des paniers
    G.box(0.34, 0.02, 0.2, 0, 0.11, 0, P0.postD);
    G.box(0.36, 0.004, 0.22, 0, 0.13, 0, k ? S.coral : S.turmericL);
    if (k === 0) for (let i = 0; i < 5; i++) G.add(new THREE.IcosahedronGeometry(0.022, 0).scale(2.2, 0.6, 1), -0.12 + i * 0.06, 0.14, 0.02, i % 2 ? 0x8aa4b0 : 0x6a8a9a);
    else { for (let i = 0; i < 4; i++) G.sphere(0.025, -0.12 + i * 0.07, 0.15, -0.02, i % 2 ? 0x6a4a2a : 0xe0b43a); G.cyl(0.05, 0.04, 0.05, 6, 0.1, 0.135, 0.05, P0.sennit); }
    for (let i = 0; i < 2; i++) G.cyl(0.045, 0.038, 0.06, 6, -0.2 + i * 0.4, 0, 0.18, P0.sennit);
  }
  // une natte et ses perles, le soleil sur un poteau, les marchandes et leurs clients
  F.box(0.24, 0.006, 0.16, 0.26, 0.01, -0.26, 0xd4ae62);
  for (let i = 0; i < 6; i++) F.sphere(0.012, 0.18 + (i % 3) * 0.05, 0.02, -0.29 + Math.floor(i / 3) * 0.05, S.coral);
  F.cyl(0.012, 0.014, 0.5, 4, -0.4, 0, 0.3, P0.postD);
  sunDisc(F, -0.4, 0.5, 0.3, 0.07, S.turmeric);
  septi(p, -0.22, -0.32, 0, v, 'front');
  septi(p, 0.24, 0.0, Math.PI, v + 1, 'front');
  septi(p, -0.05, 0.3, Math.PI + 0.3, v + 2, 'one');
  person(new F3(p, 0, 0, 0, 1, 0), 0.4, 0.32, -2.4, 0x2b3a5e, { legs: 0x3a3a48 });
}

/** Une grande pirogue double des Septi à l'ancre dans leur port, sa voile au soleil, son équipage à bord */
function septiCanoe(p: Parts, v: number) {
  septiPirogue(p, 0, 0, 0, (R(v, 1) - 0.5) * 0.3, 2.4, { crew: 2 + (v % 3), seed: v });
}

/** Dessine un lot de la campagne du repaire ; faux pour une sorte qui n'en est pas une */
export function lairCampModel(p: Parts, kind: string, a: number, v: number, w: number, d: number): boolean {
  switch (kind) {
    case 'barricade': barricade(p, a, v, w, d); return true;
    case 'battery': battery(p, a, v, w, d); return true;
    case 'searchlight': searchlight(p, a, v); return true;
    case 'septiFlag': septiFlag(p, a, v); return true;
    case 'septiMarket': septiMarket(p, a, v); return true;
    case 'septiCanoe': septiCanoe(p, v); return true;
  }
  return false;
}
