import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, GRASS, LEAF, IRON, dk, mason } from './maquette';
import { TEAM_FLAG } from './teamPaint';

/**
 * La gare maglev (2 × 2, âge futuriste) façon maquette (chantier des bâtiments détaillés, lot 2, 22 déc. 2026), de -1 à 1,
 * façade vers +z. Une gare comme les autres pour le chemin de fer : la voie des trains du jeu passe devant le quai en
 * z = 0,34, les rails à 0,046 au-dessus du sol, le quai d'en face de z = 0,58 à 0,9 (voir station.ts), et rien ne passe
 * au-dessus de la voie sous la caténaire. Ce qui la distingue de la gare à grande vitesse : la navette à sustentation
 * magnétique qui file sans bruit sur son anneau suspendu autour de la tour d'ascenseur de verre (l'âme de l'ancien modèle),
 * la passerelle qui relie la tour au hall à deux niveaux et sa terrasse, l'auvent en feuille qui flotte au-dessus du quai,
 * les portiques d'embarquement en lumière, le miroir d'eau de la place.
 */
const LIT = 0xffe2a0, WHITE = 0xf4f2ee, PEARL = 0xe8ecf0, DARK = 0x2a3040, GLASS2 = 0x7aa8c8;
const NEON = [0x5ae0f0, 0xf05ab8, 0x7af0b0];

/** Voyageur debout, sa valise à côté */
function traveller(f: Fr, x: number, z: number, ry: number, c: number, bag: number | null, y = 0.078, arms: 'down' | 'up' | 'one' | 'front' = 'down') {
  person(f, x, z, ry, c, { y, hat: 'none', arms });
  if (bag !== null) { f.box(0.036, 0.05, 0.024, x + Math.cos(ry) * 0.045, y, z - Math.sin(ry) * 0.045, bag, false, 0, ry); f.box(0.004, 0.035, 0.004, x + Math.cos(ry) * 0.045, y + 0.05, z - Math.sin(ry) * 0.045, IRON); }
}
/** Arbre rond dans un bac blanc */
function potTree(f: Fr, x: number, z: number, y = 0, s = 1) {
  f.cyl(0.05 * s, 0.045 * s, 0.05 * s, 8, x, y, z, WHITE);
  f.cyl(0.008 * s, 0.01 * s, 0.12 * s, 4, x, y + 0.05 * s, z, C.darkwood);
  f.ball(0.08 * s, x, y + 0.2 * s, z, LEAF, false, 1, 1.1, 1);
}

function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), ne = NEON[v], ne2 = NEON[(v + 1) % 3], ne3 = NEON[(v + 2) % 3];
  // la place de l'autre côté, la voie (ballast clair, traverses, rails, le fil de lumière), les deux quais
  f.box(1.94, 0.004, 0.78, 0, -0.004, -0.6, 0xdfe4e8);
  f.box(1.96, 0.012, 0.36, 0, -0.008, 0.34, 0x9a9ea6);
  for (let x = -0.95; x <= 0.96; x += 0.1) f.box(0.04, 0.016, 0.24, x, -0.002, 0.34, 0xb8b4ac);
  for (const z of [0.28, 0.4]) f.box(1.96, 0.02, 0.014, 0, 0.014, z, C.metal);
  for (const z of [0.3, 0.38]) f.box(1.96, 0.003, 0.008, 0, 0.012, z, ne, 'neon');
  f.box(1.94, 0.078, 0.38, 0, 0, -0.03, PEARL); f.box(1.94, 0.078, 0.32, 0, 0, 0.74, PEARL);
  f.box(1.94, 0.006, 0.03, 0, 0.076, 0.14, ne, 'neon'); f.box(1.94, 0.006, 0.03, 0, 0.076, 0.6, ne, 'neon');
  for (let k = 0; k < 20; k++) f.box(0.05, 0.002, 0.012, -0.92 + k * 0.097, 0.078, 0.1, 0xc8ced6);

  // l'auvent en feuille au-dessus du quai : la dalle elliptique, son liseré, ses mâts inclinés, les lumières en dessous
  const AY = 0.38;
  f.add(new THREE.CylinderGeometry(1, 1, 0.02, 24).scale(0.9, 1, 0.2), -0.05, AY, -0.04, WHITE);
  f.add(new THREE.TorusGeometry(1, 0.012, 3, 24).rotateX(PI / 2).scale(0.9, 1, 0.2), -0.05, AY, -0.04, ne, 'neon');
  for (const x of [-0.6, -0.05, 0.5]) { f.tube([x - 0.06, 0.078, -0.14], [x, AY, -0.06], 0.01, WHITE, false, 6); f.tube([x + 0.06, 0.078, -0.14], [x, AY, -0.06], 0.01, WHITE, false, 6); }
  for (let k = 0; k < 6; k++) f.box(0.08, 0.006, 0.02, -0.7 + k * 0.26, AY - 0.006, -0.02, LIT, true);
  // les portiques d'embarquement en lumière, au bord du quai
  for (const x of [-0.6, 0.0, 0.6]) {
    for (const s of [-1, 1]) f.box(0.012, 0.18, 0.012, x + s * 0.08, 0.078, 0.11, WHITE);
    f.box(0.18, 0.012, 0.012, x, 0.258, 0.11, WHITE);
    f.box(0.16, 0.004, 0.006, x, 0.25, 0.104, ne, 'neon'); for (const s of [-1, 1]) f.box(0.004, 0.16, 0.006, x + s * 0.074, 0.09, 0.104, ne, 'neon');
  }

  // le hall à deux niveaux : rez de verre allumé, étage en retrait, terrasse et son café, toit débordant
  const hx = -0.4, hz = -0.6, HW = 1.0, HD = 0.42, G = 0.2, zf = hz + HD / 2;
  f.box(HW, G, HD, hx, 0, hz, DARK);
  f.box(HW - 0.04, 0.15, 0.006, hx, 0.03, zf + 0.002, GLASS2, true);
  for (let k = 0; k <= 9; k++) f.box(0.008, 0.16, 0.008, hx - HW / 2 + 0.02 + k * (HW - 0.04) / 9, 0.025, zf + 0.005, WHITE);
  f.box(HW + 0.04, 0.02, HD + 0.04, hx, G, hz, WHITE); f.box(HW + 0.04, 0.006, 0.006, hx, G + 0.012, zf + 0.022, ne, 'neon');
  f.box(0.6, 0.16, 0.26, hx - 0.18, G + 0.02, hz - 0.07, PEARL);
  f.box(0.56, 0.11, 0.006, hx - 0.18, G + 0.04, hz + 0.062, LIT, true);
  for (let k = 0; k <= 5; k++) f.box(0.006, 0.12, 0.006, hx - 0.46 + k * 0.112, G + 0.035, hz + 0.066, WHITE);
  f.box(0.7, 0.02, 0.36, hx - 0.18, G + 0.18, hz - 0.04, WHITE);
  for (let k = 0; k < 6; k++) f.ball(0.03, hx - 0.46 + k * 0.11, G + 0.21, hz - 0.08 + (k % 2) * 0.07, k % 2 ? LEAF : 0x5a8a3a, false, 1, 0.6, 1);
  // la terrasse : garde-corps de verre, tables et parasols, convives
  f.box(HW, 0.05, 0.006, hx, G + 0.02, zf + 0.012, 0xbfe0ee);
  for (const x of [hx + 0.2, hx + 0.38]) {
    f.cyl(0.03, 0.03, 0.006, 8, x, G + 0.07, zf - 0.06, WHITE); f.cyl(0.004, 0.004, 0.05, 4, x, G + 0.02, zf - 0.06, 0xc4cad2);
    f.cyl(0.004, 0.004, 0.14, 4, x, G + 0.02, zf - 0.06, 0xc4cad2); f.cone(0.08, 0.035, 8, x, G + 0.16, zf - 0.06, x > hx + 0.3 ? ne2 : WHITE);
    person(f, x - 0.05, zf - 0.06, PI / 2, x > hx + 0.3 ? 0xd8a84a : 0x6a88a8, { y: G + 0.0, hat: 'none', arms: 'front' });
  }
  // l'enseigne qui coiffe le hall, la porte, le tableau des départs
  f.box(0.42, 0.07, 0.012, hx - 0.18, G + 0.21, hz + 0.14, DARK); f.box(0.38, 0.03, 0.004, hx - 0.18, G + 0.23, hz + 0.147, ne, 'neon');
  f.box(0.14, 0.15, 0.008, hx + 0.32, 0, zf + 0.006, 0x1e2430); f.box(0.15, 0.006, 0.004, hx + 0.32, 0.15, zf + 0.01, ne, 'neon');
  f.box(0.26, 0.11, 0.01, -0.62, 0.12, -0.14, DARK); for (let k = 0; k < 4; k++) f.box(0.22, 0.012, 0.004, -0.62, 0.14 + k * 0.02, -0.134, [ne, LIT, ne2, LIT][k], 'neon');
  f.box(0.012, 0.04, 0.012, -0.62, 0.078, -0.14, 0xc4cad2);

  // la tour d'ascenseur de verre, sa cabine allumée, ses anneaux, et la passerelle qui la relie à l'étage du hall
  const cx = 0.5, cz = -0.56, R = 0.3, Y = 0.7;
  f.cyl(0.075, 0.075, Y + 0.06, 12, cx, 0, cz, GLASS2, true);
  for (let y = 0.12; y < Y; y += 0.12) f.cyl(0.078, 0.078, 0.01, 12, cx, y, cz, WHITE);
  f.box(0.06, 0.07, 0.06, cx, 0.42, cz, LIT, true);
  f.cyl(0.004, 0.004, Y, 4, cx, 0, cz, 0x9aa3ad);
  f.cyl(0.1, 0.1, 0.03, 12, cx, Y + 0.06, cz, WHITE); f.add(new THREE.TorusGeometry(0.1, 0.005, 3, 16).rotateX(PI / 2), cx, Y + 0.09, cz, ne3, 'neon');
  f.box(0.34, 0.03, 0.09, 0.26, G + 0.1, cz + 0.02, WHITE); f.box(0.34, 0.05, 0.004, 0.26, G + 0.13, cz + 0.064, 0xbfe0ee); f.box(0.34, 0.05, 0.004, 0.26, G + 0.13, cz - 0.024, 0xbfe0ee);
  f.box(0.34, 0.004, 0.004, 0.26, G + 0.1, cz + 0.068, ne, 'neon');
  person(f, 0.3, cz + 0.02, PI / 2, 0xd84a8a, { y: G + 0.13, hat: 'none' });
  // l'anneau suspendu, ses pylônes évasés, et la navette de trois voitures qui y tourne
  f.add(new THREE.TorusGeometry(R, 0.028, 4, 32).rotateX(PI / 2).scale(1, 0.55, 1), cx, Y, cz, WHITE);
  f.add(new THREE.TorusGeometry(R, 0.005, 3, 32).rotateX(PI / 2), cx, Y - 0.018, cz, ne, 'neon');
  for (const a of [0.5, 1.75, 3.0, 4.25, 5.5]) {
    const px = cx + Math.cos(a) * R, pz = cz + Math.sin(a) * R;
    f.cyl(0.016, 0.04, Y - 0.04, 6, px, 0, pz, WHITE); f.cyl(0.05, 0.05, 0.012, 8, px, 0, pz, 0xc8ced6);
  }
  const sp = f.w(cx, Y + 0.03, cz), sh = f.on(K.turn(sp, [0, 1, 0], 0.18), sp);
  for (let k = 0; k < 3; k++) {
    const a = k * 0.3, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, ry = -a;
    sh.add(new THREE.SphereGeometry(0.04, 8, 4).scale(1, 0.75, k === 0 ? 2.5 : 2.1), x, Y + 0.04, z, WHITE, false, 0, 0, ry);
    sh.box(0.082, 0.02, 0.14, x, Y + 0.04, z, GLASS2, true, 0, ry);
    sh.box(0.085, 0.005, 0.15, x, Y + 0.012, z, ne, 'neon', 0, ry);
  }

  // le drone qui tourne au-dessus de l'auvent
  const dp = f.w(-0.05, 0.62, -0.04), dr = f.on(K.turn(dp, [0, 1, 0], -0.3), dp);
  dr.box(0.06, 0.02, 0.06, -0.55, 0.62, -0.04, WHITE); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dr.cyl(0.018, 0.018, 0.003, 8, -0.55 + a * 0.035, 0.635, -0.04 + b * 0.035, ne2, 'neon');

  // les voyageurs sur le quai, le robot porteur, la technicienne, le pilier d'information
  traveller(f, -0.78, -0.08, 0.2, 0x3a6ab8, 0xd84a3e);
  traveller(f, -0.4, -0.04, -0.3, WHITE, null, 0.078, 'one');
  traveller(f, -0.22, -0.1, 0.4, 0x8a5ad8, 0xf2f4f6);
  traveller(f, 0.2, -0.04, 0.1, 0xf2c23a, 0x3a4250);
  person(f, 0.26, -0.06, 0.1, 0x4fa860, { y: 0.078, hat: 'none', arms: 'up' });
  traveller(f, 0.74, -0.1, -0.5, 0x2a2a2e, 0x3c3c40, 0.078, 'front'); f.box(0.03, 0.02, 0.004, 0.72, 0.19, -0.07, ne, 'neon');
  f.box(0.08, 0.05, 0.1, 0.42, 0.09, -0.12, 0xc8ced6); f.box(0.07, 0.006, 0.09, 0.42, 0.14, -0.12, ne, 'neon'); f.box(0.04, 0.05, 0.026, 0.42, 0.146, -0.12, 0xd8a84a);
  mason(K, f, 0.9, -0.04, -PI / 2, WHITE, 0.4, 0.078, 'none');
  f.cyl(0.03, 0.03, 0.22, 8, 0.02, 0.078, -0.16, DARK); f.box(0.04, 0.12, 0.004, 0.02, 0.15, -0.128, ne2, 'neon'); f.cyl(0.034, 0.034, 0.008, 8, 0.02, 0.298, -0.16, ne, 'neon');

  // le quai d'en face : l'abri de verre courbe, le banc lumineux, les voyageurs, l'écran, les bacs plantés
  f.add(new THREE.CylinderGeometry(0.16, 0.16, 0.62, 10, 1, true, 0, PI).rotateZ(PI / 2).scale(1, 1.3, 1), -0.3, 0.078, 0.8, 0x9fd0e4, true);
  for (const x of [-0.61, 0.01]) f.add(new THREE.TorusGeometry(0.16, 0.008, 3, 10, PI).rotateY(PI / 2).scale(1, 1.3, 1), x, 0.078, 0.8, WHITE);
  f.box(0.4, 0.012, 0.05, -0.3, 0.12, 0.84, WHITE); f.box(0.4, 0.004, 0.006, -0.3, 0.116, 0.816, ne2, 'neon');
  traveller(f, -0.4, 0.82, PI, 0x6a88a8, null, 0.06); traveller(f, -0.22, 0.82, PI, 0xd84a8a, null, 0.06);
  traveller(f, 0.3, 0.72, PI + 0.4, 0x4a6a8a, 0xf2c23a);
  f.box(0.2, 0.12, 0.012, 0.6, 0.12, 0.86, DARK); for (const s of [-1, 1]) f.box(0.18, 0.1, 0.004, 0.6, 0.13, 0.86 + s * 0.008, ne3, 'neon');
  f.box(0.012, 0.05, 0.012, 0.6, 0.078, 0.86, 0xc4cad2);
  for (const x of [-0.86, 0.86]) potTree(f, x, 0.72, 0.078, 0.9);
  for (const x of [-0.7, 0.12]) { f.cyl(0.012, 0.014, 0.08, 6, x, 0.078, 0.86, WHITE); f.cyl(0.013, 0.013, 0.012, 6, x, 0.158, 0.86, ne, 'neon'); }

  // la place : le miroir d'eau et ses jets, les arbres en bac, la capsule-taxi, les bornes, le mât au pavillon du village
  f.box(0.6, 0.02, 0.14, -0.5, 0, -0.9, WHITE); f.box(0.56, 0.004, 0.11, -0.5, 0.02, -0.9, 0x6ab0d8, true);
  for (let k = 0; k < 5; k++) f.cyl(0.004, 0.004, 0.05 + (k % 2) * 0.04, 4, -0.7 + k * 0.1, 0.02, -0.9, 0xbff0ff, 'neon');
  for (const x of [-0.92, 0.0]) potTree(f, x, -0.88, 0, 1);
  f.box(0.12, 0.06, 0.08, 0.84, 0.02, -0.92, WHITE); f.box(0.1, 0.04, 0.082, 0.84, 0.05, -0.92, GLASS2, true); f.box(0.12, 0.004, 0.082, 0.84, 0.03, -0.92, ne, 'neon');
  for (const x of [0.8, 0.88]) for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 8).rotateX(PI / 2), x, 0.018, -0.92 + s * 0.04, 0x2a2a2e);
  for (const z of [-0.3, -0.7]) { f.cyl(0.012, 0.014, 0.07, 6, 0.94, 0, z, WHITE); f.cyl(0.013, 0.013, 0.012, 6, 0.94, 0.07, z, ne, 'neon'); }
  f.box(0.3, 0.006, 0.12, 0.2, -0.002, -0.92, GRASS);
  f.cyl(0.006, 0.008, 0.4, 5, -0.94, 0, -0.3, 0xc4cad2); f.box(0.004, 0.08, 0.13, -0.94, 0.32, -0.235, TEAM_FLAG);
  // le chat robot sur le banc et l'enfant qui le regarde
  f.box(0.03, 0.02, 0.014, -0.34, 0.14, 0.84, 0x3a3a40); f.box(0.014, 0.014, 0.014, -0.32, 0.15, 0.84, 0x3a3a40); f.box(0.006, 0.006, 0.004, -0.312, 0.156, 0.848, ne2, 'neon');
  person(f, 0.1, 0.72, PI - 0.6, 0xf2c23a, { y: 0.078, hat: 'cap', hatColor: dk(ne2, 0.7), arms: 'up' });
}

/** Version de loin : les grandes masses */
function far(q: Parts, v: number) {
  const f = new Fr(q), ne = NEON[v];
  f.box(1.96, 0.012, 0.36, 0, -0.008, 0.34, 0x9a9ea6);
  f.box(1.94, 0.078, 0.38, 0, 0, -0.03, PEARL); f.box(1.94, 0.078, 0.32, 0, 0, 0.74, PEARL);
  f.add(new THREE.CylinderGeometry(1, 1, 0.02, 8).scale(0.9, 1, 0.2), -0.05, 0.38, -0.04, WHITE);
  f.box(1.0, 0.2, 0.42, -0.4, 0, -0.6, DARK); f.box(0.96, 0.15, 0.01, -0.4, 0.03, -0.39, GLASS2, true); f.box(0.7, 0.18, 0.36, -0.58, 0.2, -0.64, PEARL);
  f.cyl(0.075, 0.075, 0.78, 6, 0.5, 0, -0.56, GLASS2, true);
  f.add(new THREE.TorusGeometry(0.3, 0.03, 3, 10).rotateX(PI / 2), 0.5, 0.7, -0.56, ne, 'neon');
  f.box(0.62, 0.2, 0.16, -0.3, 0.078, 0.8, 0x9fd0e4, true);
}

/** La gare maglev et sa version de loin si le kit la prend */
export function maglevModel(p: Parts, K: ModelKit, v = 0) {
  const vv = ((v % 3) + 3) % 3;
  age5(p, K, vv);
  if (K.far) far(K.far(), vv);
}
