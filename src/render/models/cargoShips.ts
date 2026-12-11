import * as THREE from 'three';
import { Parts } from '../parts';
import { freighter } from '../models';
import { TEAM_FLAG_R } from '../teamPaint';
import { currentCiv } from '../../civ';
import { civCargoDims } from './civShips';

/**
 * Le cargo d'une route de commerce (voir docs/routes-maritimes.md) : le navire marchand de l'époque (`freighter` : cogue au
 * Médiéval, vapeur à l'Industriel, porte-conteneurs ensuite), proue vers +z, flottaison à y = 0, et ce qui fait de lui le
 * cargo d'une route : ses feux de route (rouge à bâbord, vert à tribord, blanc en tête de mât, qui luisent la nuit), la longue
 * flamme de la route au mât, le liseré lumineux du Futuriste, et sa cargaison sur le pont au retour (`load`) : grumes, blocs
 * de pierre, minerai, palettes de briques, tonneaux ou citernes de carburant, coffres d'or et ballots
 */

/** Ce que porte le cargo sur son pont : les ressources de sa cargaison (rien à l'aller) */
export type Load = 'wood' | 'stone' | 'ore' | 'brick' | 'fuel' | 'gold';

/** Où poser la cargaison sur le pont, selon l'âge : (x, z) et la hauteur du pont ; et la taille des pièces */
interface Deck { slots: [number, number][]; y: number; k: number }
const DECKS: Record<number, Deck> = {
  // la cogue : le pont entre ses deux châteaux, le long du bord libre (ses deux caisses sont à tribord)
  2: { slots: [[-0.065, -0.1], [-0.065, 0.0], [-0.065, 0.1], [0.0, 0.14], [0.065, 0.15], [0.0, -0.115]], y: 0.075, k: 0.62 },
  // le vapeur : sur ses panneaux de cale, à l'avant et à l'arrière
  3: { slots: [[-0.035, 0.17], [0.035, 0.17], [-0.035, 0.31], [0.035, 0.31], [-0.035, -0.24], [0.035, -0.24]], y: 0.085, k: 0.6 },
  // le porte-conteneurs : un rang de plus sur les piles basses
  4: { slots: [[-0.092, -0.33], [0.092, -0.33], [0, -0.23], [-0.092, -0.13], [0.092, -0.13], [0, -0.03], [-0.092, 0.07], [0.092, 0.07], [0, 0.17], [-0.092, 0.27], [0.092, 0.27]], y: 0.197, k: 1 },
};

/** Une pièce de cargaison, posée en (x, y, z), à l'échelle k (1 : la taille d'un conteneur, 0,086 × 0,092) */
function piece(p: Parts, r: Load, x: number, y: number, z: number, k: number, age: number, i: number) {
  const s = k;
  if (age >= 4) {
    // (le porte-conteneurs : des conteneurs de la ressource, qui se lisent de loin)
    const W = 0.084, H = 0.054, D = 0.09;
    if (r === 'fuel') {
      // conteneur-citerne : cadre d'acier, cuve blanche couchée, plaque orange
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.006, H, 0.006, x + sx * (W / 2 - 0.003), y, z + sz * (D / 2 - 0.003), 0x3a3c40);
      p.add(new THREE.CylinderGeometry(0.025, 0.025, D * 0.86, 10).rotateX(Math.PI / 2), x, y + H / 2, z, 0xe8e4dc);
      p.box(0.012, 0.012, 0.002, x, y + H / 2, z + D * 0.43 + 0.003, 0xf28a3c);
      return;
    }
    if (r === 'wood' || r === 'stone' || r === 'ore') {
      // plateau ouvert à ranchers : grumes, blocs, ou benne de minerai
      p.box(W, 0.008, D, x, y, z, 0x4a5260);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box(0.005, H * 0.8, 0.005, x + sx * (W / 2 - 0.003), y, z + sz * (D / 2 - 0.004), 0xf2c23a);
      if (r === 'wood') for (let j = 0; j < 3; j++) for (let l = 0; l < (j === 2 ? 1 : 2); l++) {
        const lx = x + (j === 2 ? 0 : (l - 0.5) * 0.034), ly = y + 0.026 + j * 0.019;
        p.add(new THREE.CylinderGeometry(0.0115, 0.0115, D * 0.92, 7).rotateX(Math.PI / 2), lx, ly - 0.008, z, 0x7a5236);
        for (const e of [-1, 1]) p.add(new THREE.CylinderGeometry(0.0095, 0.0095, 0.002, 7).rotateX(Math.PI / 2), lx, ly - 0.008, z + e * D * 0.46, 0xd8b88a);
      }
      else if (r === 'stone') for (let j = 0; j < 2; j++) p.box(W * 0.8, 0.032, D * 0.42, x, y + 0.008, z + (j - 0.5) * D * 0.48, j ? 0xb8b4ac : 0xa8a49c);
      else {
        for (const sx of [-1, 1]) p.box(0.004, 0.03, D, x + sx * (W / 2 - 0.002), y + 0.008, z, 0x8a3a2a);
        for (const sz of [-1, 1]) p.box(W, 0.03, 0.004, x, y + 0.008, z + sz * (D / 2 - 0.002), 0x8a3a2a);
        p.add(new THREE.IcosahedronGeometry(0.036, 0).scale(1, 0.55, 1.2), x, y + 0.03, z, 0x7a4a3a);
      }
      return;
    }
    // conteneur fermé à nervures et portes : brique pour les briques, or et bleu nuit pour l'or (le marché de l'allié)
    const c = r === 'brick' ? 0xb8503a : 0xe8c66a;
    p.box(W, H, D, x, y, z, c);
    for (let j = 0; j < 5; j++) p.box(W + 0.002, H * 0.9, 0.003, x, y + H * 0.05, z - D / 2 + 0.01 + j * 0.0175, r === 'brick' ? 0x9a3e2c : 0xc8a64a);
    p.box(W * 0.9, H * 0.8, 0.002, x, y + H * 0.1, z + D / 2 + 0.001, r === 'brick' ? 0x8a3626 : 0x23305a);
    return;
  }
  const rot = (i * 0.37) % 0.4 - 0.2;
  if (r === 'wood') {
    // grumes liées, leurs bouts clairs
    for (let j = 0; j < 3; j++) {
      const lx = x + (j === 2 ? 0 : (j - 0.5) * 0.03 * s), ly = y + (j === 2 ? 0.026 : 0.011) * s;
      p.add(new THREE.CylinderGeometry(0.012 * s, 0.012 * s, 0.1 * s, 6).rotateX(Math.PI / 2), lx, ly, z, 0x7a5236, rot);
      for (const e of [-1, 1]) p.add(new THREE.CylinderGeometry(0.0095 * s, 0.0095 * s, 0.002, 6).rotateX(Math.PI / 2), lx + Math.sin(rot) * e * 0.05 * s, ly, z + Math.cos(rot) * e * 0.05 * s, 0xd8b88a, rot);
    }
    p.box(0.07 * s, 0.004, 0.005, x, y + 0.03 * s, z, 0x4a3a2c, rot);
  } else if (r === 'stone') {
    // blocs taillés sur un madrier
    p.box(0.06 * s, 0.008 * s, 0.08 * s, x, y, z, 0x6a4a34, rot);
    p.box(0.05 * s, 0.035 * s, 0.035 * s, x, y + 0.008 * s, z - 0.018 * s, 0xc9c1b0, rot);
    p.box(0.05 * s, 0.03 * s, 0.035 * s, x, y + 0.008 * s, z + 0.02 * s, 0xb0a898, rot);
  } else if (r === 'ore') {
    // un bac de planches plein de minerai rouille
    p.box(0.07 * s, 0.03 * s, 0.07 * s, x, y, z, 0x6a4a34, rot);
    p.add(new THREE.IcosahedronGeometry(0.035 * s, 0).scale(1, 0.5, 1), x, y + 0.03 * s, z, 0x8a4a3a, rot);
    p.sphere(0.012 * s, x + 0.015 * s, y + 0.04 * s, z - 0.01 * s, 0x5a5a62);
  } else if (r === 'brick') {
    // une palette de briques rouges, en assises croisées
    p.box(0.07 * s, 0.008 * s, 0.07 * s, x, y, z, 0x8a6040, rot);
    for (let j = 0; j < 3; j++) p.box(0.064 * s, 0.014 * s, 0.064 * s, x, y + (0.008 + j * 0.015) * s, z, j % 2 ? 0xa8483a : 0xb8503a, rot + (j % 2) * 0.03);
  } else if (r === 'fuel') {
    // trois tonneaux cerclés (le vapeur en porte de pétrole)
    for (let j = 0; j < 3; j++) {
      const bx = x + (j - 1) * 0.024 * s;
      p.cyl(0.011 * s, 0.011 * s, 0.032 * s, 7, bx, y, z, 0x4a3a2c);
      for (const h of [0.006, 0.024]) p.cyl(0.0118 * s, 0.0118 * s, 0.003, 7, bx, y + h * s, z, 0x2a2a2c);
    }
  } else {
    // l'or : un coffre cerclé de dorures, couvercle bombé, et des ballots d'étoffes du marché
    p.box(0.05 * s, 0.03 * s, 0.035 * s, x, y, z, 0x6a3a22, rot);
    p.add(new THREE.CylinderGeometry(0.0175 * s, 0.0175 * s, 0.05 * s, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), x, y + 0.03 * s, z, 0x6a3a22, rot);
    for (const e of [-1, 1]) p.box(0.006 * s, 0.05 * s, 0.037 * s, x + Math.cos(rot) * e * 0.016 * s, y, z - Math.sin(rot) * e * 0.016 * s, 0xe8c66a, rot);
    p.box(0.01 * s, 0.01 * s, 0.003, x, y + 0.02 * s, z + 0.018 * s, 0xf2d478, rot);
    p.add(new THREE.CapsuleGeometry(0.01 * s, 0.03 * s, 2, 6).rotateZ(Math.PI / 2), x, y + 0.01 * s, z + 0.035 * s, i % 2 ? 0x2c4a9a : 0xb8322c, rot);
  }
}

/**
 * Le cargo d'une route, à l'âge `age` (2 à 5), et sa cargaison (`load` : vide à l'aller). Renvoie la bouche de sa cheminée
 * (la fumée du vapeur et du porte-conteneurs)
 */
export function cargoShip(p: Parts, age: number, load: Load[]): [number, number, number] | null {
  // (une partie mahina : leur navire de l'époque jusqu'au Futuriste, ses mesures dans civShips.ts, sans le liseré cyan)
  const civ = currentCiv() === 'polynesiens' ? civCargoDims(age) : null;
  const a = Math.max(2, Math.min(4, age)), fut = age >= 5 && !civ;
  const top = freighter(p, civ ? Math.max(2, Math.min(5, age)) : a);
  // les dimensions de la coque de l'époque : demi-largeur, bout avant, bout arrière, hauteur du plat-bord, du mât
  const [half, bow, stern, rail, mast] = civ ? [civ.half, civ.bow, civ.stern, civ.rail, civ.mast] : a === 2 ? [0.13, 0.36, -0.28, 0.08, 0.66] : a === 3 ? [0.125, 0.42, -0.42, 0.075, 0.46] : [0.16, 0.56, -0.58, 0.09, 0.52];
  // les feux de route : rouge à bâbord (+x), vert à tribord, blanc en tête de mât et à la poupe (des néons : ils luisent la nuit)
  const lamp = (x: number, y: number, z: number, c: number) => { p.box(0.014, 0.012, 0.014, x, y, z, 0x2a2a2c); p.box(0.011, 0.011, 0.011, x, y + 0.008, z, c, 0, 'neon'); };
  const fz = bow * 0.55;
  lamp(half * 0.95, rail + 0.01, fz, 0xff3a2a);
  lamp(-half * 0.95, rail + 0.01, fz, 0x3aff7a);
  lamp(0, rail + 0.02, stern + 0.02, 0xfff4d8);
  const mz = civ ? civ.mz : a === 2 ? 0.01 : a === 3 ? 0.24 : -0.47, mh = civ ? mast : a === 4 ? 0.41 : mast;
  p.box(0.012, 0.012, 0.012, 0, mh + 0.01, mz, 0xfff4d8, 0, 'neon');
  // la flamme de la route : un long guidon or et rouge qui flotte au mât (le cargo d'une route se distingue des autres)
  const fy = (civ ? mast : a === 4 ? 0.39 : mast) - 0.03, fx = 0.004;
  for (let k = 0; k < 4; k++) p.add(new THREE.BoxGeometry(0.003, 0.016 - k * 0.003, 0.05), fx, fy - k * 0.004, mz - 0.03 - k * 0.048, k % 2 ? 0xb8322c : 0xe8c66a, 0, false, 0, -0.08 * k);
  p.box(0.003, 0.02, 0.022, fx, fy - 0.004, mz - 0.006, TEAM_FLAG_R);
  // le Futuriste : un liseré lumineux le long des flancs et une coupole de verre sur la passerelle
  if (fut) {
    for (const s of [-1, 1]) p.box(0.004, 0.008, (bow - stern) * 0.8, s * (half + 0.004), 0.035, (bow + stern) / 2, 0x6ae4ff, 0, 'neon');
    p.add(new THREE.SphereGeometry(0.04, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, a === 4 ? 0.385 : 0.2, a === 4 ? -0.45 : -0.05, 0x9fd8ec);
  }
  // la cargaison au retour, une ressource par pièce, chacune à son tour sur les emplacements du pont
  const deck = civ ? { slots: civ.slots, y: civ.deckY, k: civ.k } : DECKS[a];
  if (load.length) deck.slots.forEach(([x, z], i) => piece(p, load[i % load.length], x, deck.y, z, deck.k, a, i));
  return top;
}

const geos = new Map<string, { geo: THREE.BufferGeometry; glow: THREE.BufferGeometry | null; funnel: [number, number, number] | null }>();
/** Le modèle du cargo (géométrie partagée par âge et cargaison) */
export function cargoModel(age: number, load: Load[]) {
  const key = `${Math.max(2, Math.min(5, age))}|${load.join(',')}${currentCiv() === 'polynesiens' ? '|m' : ''}`;
  let g = geos.get(key);
  if (!g) { const p = new Parts(); const funnel = cargoShip(p, age, load); const b = p.build(false); g = { geo: b.body, glow: b.glow, funnel }; geos.set(key, g); }
  return g;
}
