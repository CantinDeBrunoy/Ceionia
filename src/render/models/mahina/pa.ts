import * as THREE from 'three';
import { hash2 } from '../../../core/rng';
import { Fr, P0, P1, P2, dark } from './kit';

/**
 * Les formes des pā, pour l'âge des Grands Voyages (Médiéval) des Mahina : il doit se lire d'un coup d'œil à côté des fare
 * ovales de l'Antiquité. Maisons à pignon et porche (whare), planches de rive rouges et tête de faîte aux yeux de nacre,
 * terrasses de terre, palissades de pieux pointus, grenier sur un seul poteau, grande pirogue double à voile en pince de
 * crabe. Fichier à part du kit pour ne pas croiser les vagues qui le retouchent
 */

/** Le rouge des bois sculptés des pā (ocre rouge), le roseau des toits, l'herbe des terrasses */
export const PA = { red: 0x9a3b26, redD: 0x6e2a1c, reed: 0x8a7652, reedD: 0x6e5c3e, plank: 0x7c6448, plankD: 0x5e4a34, grass: 0x6f8f4a };

/** Prisme triangulaire le long de z : base 2·hw au sol, pointe à ht, longueur len, centré */
function prism(hw: number, ht: number, len: number) {
  const a = [-hw, 0], b = [hw, 0], c = [0, ht], z0 = -len / 2, z1 = len / 2, p: number[] = [];
  const q = (x0: number[], x1: number[]) => p.push(x0[0], x0[1], z1, x1[0], x1[1], z1, x1[0], x1[1], z0, x0[0], x0[1], z1, x1[0], x1[1], z0, x0[0], x0[1], z0);
  p.push(a[0], a[1], z1, b[0], b[1], z1, c[0], c[1], z1, b[0], b[1], z0, a[0], a[1], z0, c[0], c[1], z0);
  q(b, c); q(c, a);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return g;
}

/**
 * Maison à pignon des pā (whare), faîte le long de z, porche ouvert vers +z sous l'avancée du toit. wd : largeur, d :
 * profondeur toit compris, h : hauteur des murs, porch : profondeur du porche (0 : pas de porche). `open` : un abri sur
 * poteaux, sans murs. Renvoie la hauteur du faîte
 */
export function whare(F: Fr, u: number, w: number, o: { wd: number; d: number; h: number; porch?: number; ry?: number; wall?: number; roof?: number; open?: boolean; eyes?: boolean }) {
  const G = F.sub(u, 0, w, o.ry ?? 0), { wd, d, h } = o, porch = o.porch ?? 0, wall = o.wall ?? PA.plank, roof = o.roof ?? PA.reed;
  const pitch = 0.62, s = wd / 2 + 0.025, rise = s * Math.tan(pitch), body = d - porch, zb = -d / 2 + body / 2;
  if (o.open) {
    for (const x of [-wd / 2 + 0.012, wd / 2 - 0.012]) for (const z of [-d / 2 + 0.015, 0, d / 2 - 0.015]) G.cyl(0.011, 0.012, h, 5, x, 0, z, P1.carved);
  } else {
    G.box(wd, h, body, 0, 0, zb, wall);
    // les planches des murs, la plinthe sombre, la porte basse et la petite fenêtre du porche
    for (let k = 1; k < 4; k++) G.box(0.006, h, body + 0.004, -wd / 2 + (k * wd) / 4, 0, zb, PA.plankD);
    G.box(wd + 0.006, 0.018, body + 0.006, 0, 0, zb, PA.plankD);
    G.box(wd * 0.22, h * 0.72, 0.008, -wd * 0.16, 0, zb + body / 2, 0x2a2220);
    G.box(wd * 0.16, h * 0.28, 0.008, wd * 0.2, h * 0.42, zb + body / 2, 0x2a2220);
    if (porch > 0) {
      // les parois du porche qui avancent, son plancher de nattes, les deux montants rouges (amo) devant
      for (const sx of [-1, 1]) G.box(0.016, h, porch, sx * (wd / 2 - 0.008), 0, d / 2 - porch / 2, wall);
      G.box(wd - 0.03, 0.006, porch, 0, 0, d / 2 - porch / 2, P1.mat);
      for (const sx of [-1, 1]) G.box(0.026, h + 0.01, 0.018, sx * (wd / 2 - 0.004), 0, d / 2, PA.red);
    }
  }
  // le pignon plein, puis les deux pans de roseaux qui débordent
  G.add(prism(wd / 2, rise * (wd / 2) / s, o.open ? d - 0.02 : body), 0, h, o.open ? 0 : zb, wall);
  if (o.open || porch > 0) G.add(prism(wd / 2, rise * (wd / 2) / s, 0.012), 0, h, d / 2 - 0.004, o.open ? PA.plankD : PA.plank);
  const pw = s / Math.cos(pitch) + 0.02;
  for (const sx of [-1, 1]) G.add(new THREE.BoxGeometry(pw, 0.024, d + 0.04), (sx * s) / 2, h + rise / 2 + 0.006, 0, dark(roof, 0.82), 0, false, -sx * pitch);
  reedRows(G, h + rise + 0.018, pw, d + 0.05, pitch, roof, Math.round((wd * 71 + d * 37 + h * 13) * 100));
  // le faîte qui dépasse devant, les planches de rive rouges (maihi) et leurs bouts recourbés, la tête de faîte
  G.add(new THREE.CylinderGeometry(0.01, 0.01, d + 0.1, 5).rotateX(Math.PI / 2), 0, h + rise + 0.012, 0.03, PA.redD);
  for (const sx of [-1, 1]) {
    G.add(new THREE.BoxGeometry(pw + 0.05, 0.03, 0.012), (sx * s) / 2 + sx * 0.012, h + rise / 2 + 0.018, d / 2 + 0.03, PA.red, 0, false, -sx * pitch);
    G.box(0.02, 0.04, 0.012, sx * (s + 0.03), h - 0.03, d / 2 + 0.03, PA.redD);
    for (let k = 1; k < 4; k++) G.add(new THREE.CircleGeometry(0.006, 5), sx * s * (k / 4.2), h + rise * (1 - k / 4.2) + 0.024, d / 2 + 0.037, P1.nacre);
  }
  G.box(0.022, 0.05, 0.02, 0, h + rise + 0.012, d / 2 + 0.035, PA.red);
  G.sphere(0.019, 0, h + rise + 0.075, d / 2 + 0.035, PA.redD, 1.15);
  if (o.eyes !== false) for (const sx of [-1, 1]) G.add(new THREE.CircleGeometry(0.005, 5), sx * 0.008, h + rise + 0.078, d / 2 + 0.054, P1.nacre);
  return h + rise;
}

/**
 * Les deux pans de roseaux d'un toit à pignon, en rangs de bottes inégales qui se chevauchent (comme le chaume européen) :
 * chaque botte montre son dessus et sa tranche vers l'égout. Origine au faîte, pans de longueur pw le long de la pente
 */
function reedRows(G: Fr, top: number, pw: number, len: number, pitch: number, roof: number, seed: number) {
  const rows = pw > 0.3 ? 4 : 3, tints = [roof, dark(roof, 0.9), new THREE.Color(roof).lerp(new THREE.Color(0xc8b080), 0.3).getHex(), dark(roof, 0.96)];
  for (const sx of [-1, 1]) for (let j = 0; j < rows; j++) {
    const x0 = (j * pw) / rows - (j ? 0.02 : 0), x1 = ((j + 1) * pw) / rows + (j === rows - 1 ? 0.015 : 0.01), th = 0.012 + j * 0.002;
    for (let z = -len / 2, i = 0; z < len / 2 - 0.01; i++) {
      const hh = (k: number) => hash2(i, j * 7 + k + (sx > 0 ? 0 : 40), seed), bw = Math.min(0.06 + hh(1) * 0.06, len / 2 - z), xe = x1 + (j === rows - 1 ? hh(2) * 0.02 : 0);
      const za = z + 0.002, zb = z + bw - 0.002, y = th + hh(3) * 0.004;
      const p = [x0, y, za, x0, y, zb, xe, y, zb, x0, y, za, xe, y, zb, xe, y, za, xe, y, za, xe, y, zb, xe, 0, zb, xe, y, za, xe, 0, zb, xe, 0, za];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      if (sx < 0) g.rotateY(Math.PI);
      g.rotateZ(-sx * pitch);
      G.add(g, 0, top, 0, tints[Math.floor(hh(4) * tints.length)]);
      z += bw;
    }
  }
}

/** Terrasse de terre du pā : son talus en deux gradins, l'herbe dessus, les marches de rondins devant */
export function terrace(F: Fr, u: number, w: number, wd: number, d: number, h: number, seed: number, steps = true) {
  F.box(wd + 0.06, h * 0.5, d + 0.06, u, 0, w, dark(P2.earth, 0.9));
  F.box(wd, h, d, u, 0, w, P2.earth);
  F.box(wd - 0.012, 0.008, d - 0.012, u, h, w, PA.grass);
  for (let i = 0; i < Math.round(wd / 0.14); i++) {
    const t = hash2(i, 4, seed);
    F.sphere(0.02 + t * 0.012, u - wd / 2 + 0.06 + i * 0.14, h * 0.55, w + d / 2 + 0.03, t > 0.5 ? PA.grass : dark(PA.grass, 0.8), 0.6);
  }
  if (steps) for (let k = 0; k < 2; k++) F.add(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 5).rotateZ(Math.PI / 2), u, h * (0.3 + k * 0.45), w + d / 2 + 0.06 - k * 0.04, P0.postD);
}

/**
 * Palissade de pieux pointus le long d'un chemin de points, ses deux lisses liées. Un pieu sur `every` est plus haut et
 * porte une tête sculptée rouge
 */
export function palisade(F: Fr, pts: [number, number][], h: number, step = 0.05, every = 7) {
  let n = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), k = Math.max(1, Math.round(len / step));
    for (let j = 0; j < k; j++, n++) {
      const t = j / k, x = x0 + dx * t, z = z0 + dz * t, big = n % every === 0, hh = big ? h * 1.35 : h * (0.92 + ((n * 7) % 3) * 0.04);
      F.cyl(0.009, 0.011, hh, 4, x, 0, z, n % 2 ? P2.palisade : dark(P2.palisade, 0.85));
      if (big) F.sphere(0.017, x, hh + 0.012, z, PA.red, 1.2);
      else F.add(new THREE.ConeGeometry(0.009, 0.03, 4).translate(0, 0.015, 0), x, hh, z, P2.palisade);
    }
    for (const y of [h * 0.3, h * 0.72]) F.add(new THREE.CylinderGeometry(0.005, 0.005, len, 4).rotateZ(Math.PI / 2), (x0 + x1) / 2, y, (z0 + z1) / 2 + 0.012, P0.sennit, Math.atan2(-dz, dx));
  }
}

/** Grenier sur un seul poteau (pātaka) : le gros poteau, la petite maison à pignon dessus, le tronc à encoches pour monter */
export function pataka(F: Fr, u: number, w: number, ry = 0, s = 1) {
  const G = F.sub(u, 0, w, ry), up = 0.16 * s;
  G.cyl(0.02 * s, 0.024 * s, up, 6, 0, 0, 0, P1.carved);
  G.box(0.15 * s, 0.012, 0.17 * s, 0, up, 0, P1.carvedD);
  whare(G.sub(0, up + 0.012, 0), 0, 0, { wd: 0.12 * s, d: 0.15 * s, h: 0.06 * s, porch: 0.03 * s, eyes: false });
  G.add(new THREE.BoxGeometry(0.022, up * 1.25, 0.014).translate(0, (up * 1.25) / 2, 0), 0.03, 0, 0.12 * s, P0.post, 0, false, 0.32);
}

/**
 * Grande pirogue double à voile en pince de crabe, le long de x, tournée de ry : deux coques, la plate-forme et son abri,
 * les étraves rouges qui remontent, le mât et la voile
 */
export function doubleCanoe(F: Fr, u: number, w: number, ry: number, len = 0.6, o: { sail?: boolean; hut?: boolean } = {}) {
  const G = F.sub(u, 0, w, ry), gap = len * 0.13;
  for (const sz of [-1, 1]) {
    G.add(new THREE.CylinderGeometry(0.03, 0.03, len * 0.74, 6).rotateZ(Math.PI / 2).scale(1, 0.8, 1), 0, 0.03, sz * gap, P0.post);
    G.box(len * 0.7, 0.004, 0.032, 0, 0.052, sz * gap, P0.postD);
    for (const sx of [-1, 1]) {
      G.add(new THREE.ConeGeometry(0.03, len * 0.14, 6).rotateZ(-sx * Math.PI / 2).scale(1, 0.8, 1), sx * len * 0.44, 0.03, sz * gap, P0.post);
      G.add(new THREE.BoxGeometry(0.014, 0.07, 0.016).translate(0, 0.035, 0), sx * len * 0.47, 0.03, sz * gap, PA.red, 0, false, -sx * 0.35);
    }
  }
  G.box(len * 0.42, 0.01, gap * 2 + 0.05, 0, 0.055, 0, P1.carvedD);
  if (o.hut !== false) whare(G.sub(-len * 0.1, 0.065, 0), 0, 0, { wd: 0.09, d: 0.1, h: 0.04, eyes: false, roof: PA.reedD });
  if (o.sail !== false) {
    const hs = len * 0.62;
    G.cyl(0.007, 0.009, hs * 0.9, 4, len * 0.1, 0.06, 0, P0.postD);
    const a = hs * 0.45, p = [0, 0.1 * hs, 0, a, hs, 0, -0.2 * a, hs * 1.05, 0];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...p, p[0], p[1], p[2], p[6], p[7], p[8], p[3], p[4], p[5]], 3));
    G.add(g, len * 0.1, 0.06, 0, P2.sail);
    // les deux vergues qui bordent la voile
    for (const [x0, y0, x1, y1] of [[p[0], p[1], p[3], p[4]], [p[0], p[1], p[6], p[7]]]) {
      const l = Math.hypot(x1 - x0, y1 - y0);
      G.add(new THREE.CylinderGeometry(0.004, 0.004, l, 4), len * 0.1 + (x0 + x1) / 2, 0.06 + (y0 + y1) / 2, 0.003, PA.redD, 0, false, -Math.atan2(x1 - x0, y1 - y0));
    }
  }
}

/** Buttes de patates douces (kūmara) en rangs, leurs feuilles */
export function kumara(F: Fr, u: number, w: number, nx: number, nz: number, seed: number) {
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = u + (i - (nx - 1) / 2) * 0.07, z = w + (j - (nz - 1) / 2) * 0.07;
    F.sphere(0.026, x, 0, z, P2.earth, 0.55);
    F.sphere(0.017, x, 0.016, z, hash2(i, j, seed) > 0.5 ? 0x5e8f3e : 0x4f7e36, 0.6);
  }
}
