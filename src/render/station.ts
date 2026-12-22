import * as THREE from 'three';
import { Parts } from './parts';
import { Fr, person, type ModelKit, PI } from './frame';
import { C, GRASS, LEAF, IRON, H, dk, mason, tiledRoof, lantern, CREW } from './maquette';
import { TEAM_FLAG } from './teamPaint';

/**
 * La petite gare (2 × 2) façon maquette (chantier des bâtiments détaillés, lot 2, 22 déc. 2026), de -1 à 1, façade vers +z.
 * La voie des trains du jeu passe devant le quai, le long de x, en z = 0,34 (`Stop` de sim/railway.ts), les rails à 0,046
 * au-dessus du sol comme avant ; le quai d'en face court de z = 0,58 à 0,9. Rien ne passe au-dessus de la voie sous la
 * caténaire que `railway.ts` tend aux âges moderne et futuriste (entre 0,4 et 0,6 au-dessus des rails, portiques aux bouts
 * du quai) : la passerelle n'enjambe la voie qu'à l'âge industriel.
 * - Âge industriel : le bâtiment des voyageurs de brique, son fronton à horloge et sa cheminée qui fume, la salle d'attente,
 *   la marquise de fonte et de verre à lambrequins, la passerelle de fer qui enjambe la voie, la halle aux marchandises et
 *   son quai de chargement où le porteur charge des caisses, la grue à eau, le chef de gare au drapeau rouge, le fiacre qui
 *   attend dans la cour.
 * - Époque moderne : le bâtiment de béton et de verre et son bloc de bureaux à l'enseigne lumineuse, l'auvent en papillon,
 *   les escaliers du passage souterrain, le tableau des départs, les automates, le kiosque à journaux, l'abribus, le taxi
 *   et le parking de la cour, l'agent d'entretien.
 * - Âge futuriste, la gare à grande vitesse : la grande voûte blanche sur ses arcs, les portes palières de verre au bord du
 *   quai, le hall vitré au toit planté, le totem de lumière qui signale la gare de loin, la navette autonome, les robots
 *   de nettoyage, le drone qui tourne au-dessus de la voûte.
 */
const BALLAST = 0xa39a8e, LIT = 0xffe2a0, STONE = 0xc8c0b0, WHITE = 0xf4f2ee, GLASS = 0x6a8aa8;
const NEON = [0x5ae0f0, 0xf05ab8, 0x7af0b0];
/** couleur de la compagnie de chemin de fer selon la variante (bois peint, enseigne) */
const RAIL_CO = [0x3f5a4a, 0x7a3a34, 0x2f4a7a];

/** La voie à quai, ballast, traverses et rails (dessus des rails à 0,046 au-dessus du sol) */
function track(f: Fr, age: number) {
  f.box(1.96, 0.012, 0.36, 0, -0.008, 0.34, age >= 5 ? 0x9a9ea6 : BALLAST);
  for (let x = -0.95; x <= 0.96; x += 0.1) f.box(0.04, 0.016, 0.24, x, -0.002, 0.34, age >= 4 ? 0xb8b4ac : C.darkwood);
  for (const z of [0.28, 0.4]) f.box(1.96, 0.02, 0.014, 0, 0.014, z, C.metal);
  if (age >= 5) f.box(1.96, 0.003, 0.012, 0, 0.012, 0.34, NEON[0], 'neon');
}
/** Les deux quais (dessus à 0,09 au-dessus du sol) et leur bordure peinte */
function quais(f: Fr, top: number, edge: number) {
  f.box(1.94, 0.078, 0.38, 0, 0, -0.03, top);
  f.box(1.94, 0.078, 0.32, 0, 0, 0.74, top);
  f.box(1.94, 0.004, 0.035, 0, 0.078, 0.14, edge); f.box(1.94, 0.004, 0.03, 0, 0.078, 0.6, edge);
}
/** Banc de quai, tourné de ry */
function bench(f: Fr, x: number, z: number, ry: number, c: number, y = 0.078) {
  const g = f.sub(x, z, ry);
  g.box(0.15, 0.012, 0.045, 0, y + 0.04, 0, c); g.box(0.15, 0.045, 0.008, 0, y + 0.055, -0.02, c);
  for (const s of [-1, 1]) g.box(0.01, 0.04, 0.04, s * 0.065, y, 0, IRON);
}
/** Réverbère : mât, lanterne allumée la nuit (à gaz, ou moderne) */
function lamp(f: Fr, x: number, z: number, y: number, h: number, pole: number, gas: boolean) {
  f.cyl(0.007, 0.009, h, 5, x, y, z, pole);
  if (gas) { f.box(0.034, 0.04, 0.034, x, y + h, z, LIT, true); f.cone(0.026, 0.025, 4, x, y + h + 0.04, z, pole); }
  else { f.box(0.012, 0.012, 0.07, x, y + h - 0.006, z - 0.03, pole); f.box(0.03, 0.012, 0.05, x, y + h - 0.016, z - 0.05, LIT, true); }
}
/** Voyageur debout sur un quai, sa valise ou son sac à côté */
function traveller(f: Fr, x: number, z: number, ry: number, c: number, bag: number | null, o: { hat?: 'top' | 'brim' | 'cap' | 'none'; hatColor?: number; arms?: 'down' | 'up' | 'one' | 'front'; y?: number } = {}) {
  const y = o.y ?? 0.078;
  person(f, x, z, ry, c, { y, hat: o.hat ?? 'none', hatColor: o.hatColor, arms: o.arms });
  if (bag !== null) f.box(0.04, 0.05, 0.026, x + Math.cos(ry) * 0.045, y, z - Math.sin(ry) * 0.045, bag, false, 0, ry);
}
/** Arbre feuillu (tronc et houppier) */
function tree(f: Fr, x: number, z: number, s: number, leaf = LEAF) {
  f.cyl(0.014 * s, 0.02 * s, 0.16 * s, 5, x, 0, z, C.darkwood);
  f.ball(0.11 * s, x, 0.22 * s, z, leaf, false, 1, 0.9, 1);
  f.ball(0.08 * s, x + 0.05 * s, 0.3 * s, z - 0.03 * s, dk(leaf, 1.08));
}
/** Voiture (tournée de ry, l'avant vers +x local) */
function car(f: Fr, x: number, z: number, ry: number, c: number) {
  const g = f.sub(x, z, ry);
  g.box(0.16, 0.04, 0.075, 0, 0.012, 0, c); g.box(0.09, 0.035, 0.068, -0.01, 0.052, 0, 0x9fc4dc); g.box(0.092, 0.006, 0.07, -0.01, 0.087, 0, c);
  for (const dx of [-0.05, 0.05]) for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 8).rotateX(PI / 2), dx, 0.018, s * 0.038, 0x2a2a2e);
}

/** Âge industriel : la petite gare de brique */
function age3(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), co = RAIL_CO[v], crew = CREW[3], BRICK = [0xb4685c, 0xa86048, 0xb87a5c][v];
  // la cour de gravier derrière, la voie, les quais de pierre et leur bordure blanche
  f.box(1.94, 0.004, 0.78, 0, -0.004, -0.6, 0xc8b89a);
  track(f, 3); quais(f, STONE, 0xece4d4);
  // le bâtiment des voyageurs : socle de pierre, deux niveaux de brique, chaînages, cordons, fenêtres cintrées allumées
  const bx = -0.36, bz = -0.53, BW = 0.6, BD = 0.36, BH = 0.5, zf = bz + BD / 2;
  f.box(BW, 0.08, BD, bx, 0, bz, C.darkstone);
  f.box(BW, BH - 0.08, BD, bx, 0.08, bz, BRICK);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) f.box(0.04, 0.035, 0.008, bx + s * (BW / 2 - 0.02), 0.1 + k * 0.08, zf + 0.002, C.cream);
  for (const y of [0.08, 0.3, BH - 0.02]) f.box(BW + 0.01, 0.02, BD + 0.01, bx, y, bz, C.cream);
  for (const x of [-0.2, -0.08, 0.08, 0.2]) for (const y of [0.1, 0.32]) {
    f.box(0.06, 0.12, 0.006, bx + x, y, zf + 0.002, LIT, true);
    f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 8, 1, false, -PI / 2, PI).rotateX(PI / 2), bx + x, y + 0.12, zf + 0.003, C.cream);
  }
  f.box(0.1, 0.17, 0.008, bx, 0.08, zf + 0.004, co);
  tiledRoof(p, f.X(bx, bz), 0.012 + BH, f.Z(bx, bz), BW + 0.04, BD + 0.04, 0.2, C.slate, BRICK, 0, 5);
  // le fronton à horloge, l'enseigne au nom de la gare, la cheminée qui fume
  f.add(new THREE.CylinderGeometry(0.0, 0.16, 0.12, 3, 1).rotateY(PI / 6).scale(1, 1, 0.12), bx, BH, zf + 0.01, BRICK);
  f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 14).rotateX(PI / 2), bx, BH + 0.05, zf + 0.022, WHITE);
  f.box(0.004, 0.032, 0.004, bx, BH + 0.05, zf + 0.03, 0x2a2a2a); f.box(0.026, 0.004, 0.004, bx + 0.01, BH + 0.05, zf + 0.03, 0x2a2a2a);
  f.box(0.34, 0.05, 0.01, bx, 0.26, zf + 0.006, co); for (let k = 0; k < 6; k++) f.box(0.03, 0.022, 0.004, bx - 0.11 + k * 0.044, 0.274, zf + 0.012, C.gold);
  for (const x of [bx - 0.18, bx + 0.18]) { f.box(0.05, 0.16, 0.05, x, BH + 0.06, bz - 0.06, C.darkbrick); f.box(0.06, 0.02, 0.06, x, BH + 0.22, bz - 0.06, C.cream); }
  K.smoke(...f.w(bx + 0.18, BH + 0.26, bz - 0.06), 0);
  // la salle d'attente, à droite : un niveau, grandes fenêtres, toit d'ardoise ; l'horloge pendue au bout
  const wx = 0.18, ww = 0.48, wd = 0.3;
  f.box(ww, 0.3, wd, wx, 0, bz + 0.03, BRICK);
  f.box(ww + 0.01, 0.02, wd + 0.01, wx, 0.28, bz + 0.03, C.cream);
  for (const x of [-0.16, -0.05, 0.06, 0.17]) { f.box(0.07, 0.14, 0.006, wx + x, 0.1, bz + 0.03 + wd / 2 + 0.002, LIT, true); f.box(0.08, 0.016, 0.01, wx + x, 0.24, bz + 0.03 + wd / 2 + 0.004, C.cream); }
  tiledRoof(p, f.X(wx, bz + 0.03), 0.012 + 0.3, f.Z(wx, bz + 0.03), ww + 0.04, wd + 0.04, 0.14, C.slate, BRICK, 0, 4);
  // la marquise : colonnes de fonte, consoles, toit de verre sur fermes, lambrequin découpé, lanternes
  const mz = -0.06, MY = 0.36;
  for (let i = 0; i < 4; i++) { const x = -0.78 + i * 0.4; f.cyl(0.01, 0.014, MY - 0.078, 6, x, 0.078, mz - 0.1, co); f.box(0.012, 0.012, 0.12, x, MY - 0.03, mz - 0.04, co, false, 0.5); f.box(0.02, 0.02, 0.02, x, MY - 0.02, mz - 0.1, co); }
  f.add(new THREE.BoxGeometry(1.3, 0.012, 0.34), -0.2, MY, mz, 0xa8c4cc, true, 0, 0.12);
  for (let i = 0; i < 9; i++) f.add(new THREE.BoxGeometry(0.01, 0.018, 0.34), -0.84 + i * 0.16, MY + 0.006, mz, co, false, 0, 0.12);
  f.box(1.3, 0.012, 0.012, -0.2, MY - 0.02, mz + 0.17, co);
  for (let k = 0; k < 13; k++) f.add(new THREE.ConeGeometry(0.026, 0.045, 3).rotateX(PI), -0.8 + k * 0.1, MY - 0.06, mz + 0.172, C.cream);
  for (const x of [-0.6, 0.2]) lantern(p, f.X(x, mz + 0.1), 0.012 + MY - 0.01, f.Z(x, mz + 0.1));
  // la passerelle de fer : escalier du quai, tablier à croisillons au-dessus de la voie, escalier du quai d'en face
  const px = 0.78, PY = 0.46;
  for (const s of [-1, 1]) {
    f.tube([px - 0.26, 0.078, -0.1 + s * 0.05], [px - 0.02, PY, -0.1 + s * 0.05], 0.006, co, false, 4);
    f.tube([px + 0.02, PY, 0.66 + s * 0.05], [px + 0.2, 0.078, 0.66 + s * 0.05], 0.006, co, false, 4);
  }
  for (let k = 0; k < 7; k++) { f.box(0.03, 0.008, 0.1, px - 0.25 + k * 0.035, 0.09 + k * 0.053, -0.1, dk(co, 1.2)); f.box(0.03, 0.008, 0.1, px + 0.19 - k * 0.027, 0.09 + k * 0.053, 0.66, dk(co, 1.2)); }
  for (const z of [-0.1, 0.66]) for (const s of [-1, 1]) f.box(0.012, PY - 0.078, 0.012, px, 0.078, z + s * 0.05, co);
  f.box(0.12, 0.012, 0.86, px, PY, 0.28, dk(co, 1.15));
  for (const s of [-1, 1]) {
    f.box(0.008, 0.008, 0.86, px + s * 0.06, PY + 0.1, 0.28, co); f.box(0.008, 0.008, 0.86, px + s * 0.06, PY + 0.012, 0.28, co);
    for (let k = 0; k < 8; k++) f.add(new THREE.BoxGeometry(0.006, 0.13, 0.006), px + s * 0.06, PY + 0.056, -0.1 + 0.054 + k * 0.108, co, false, 0, k % 2 ? 0.7 : -0.7);
  }
  person(f, px, 0.3, PI / 2, 0x8a5a8a, { y: PY + 0.012, hat: 'brim', hatColor: 0x4a3426, arms: 'one' });
  // la halle aux marchandises, à droite : bardage de bois, quai de chargement, porte ouverte, caisses, sacs, le porteur
  const gx = 0.74, gz = -0.62;
  f.box(0.4, 0.26, 0.36, gx, 0, gz, dk(co, 1.6));
  for (let k = 0; k < 9; k++) f.box(0.006, 0.26, 0.004, gx - 0.18 + k * 0.045, 0, gz + 0.182, dk(co, 1.3));
  tiledRoof(p, f.X(gx, gz), 0.012 + 0.26, f.Z(gx, gz), 0.46, 0.42, 0.12, 0x8a6a50, dk(co, 1.6), 0, 3);
  f.box(0.16, 0.18, 0.006, gx, 0.06, gz + 0.183, 0x2a2420);
  f.box(0.44, 0.06, 0.12, gx, 0, gz + 0.24, C.darkstone);
  for (const [x, y, s] of [[gx - 0.14, 0.06, 0.07], [gx - 0.06, 0.06, 0.06], [gx - 0.11, 0.116, 0.05]]) { f.box(s, s * 0.8, s, x, y, gz + 0.24, C.wood); f.box(s + 0.004, 0.006, s + 0.004, x, y + s * 0.8 - 0.004, gz + 0.24, dk(C.wood, 0.8)); }
  for (const x of [gx + 0.1, gx + 0.16]) f.ball(0.034, x, 0.09, gz + 0.25, 0xd9c4a0, false, 1, 0.8, 1);
  mason(K, f, gx + 0.02, gz + 0.3, PI, crew.body[v % 4], 0.2, 0.06, 'cap', 0x2a2a30);
  f.box(0.06, 0.012, 0.1, gx - 0.02, 0.05, -0.12, C.wood); f.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8).rotateZ(PI / 2), gx - 0.02, 0.098, -0.07, IRON);
  // la grue à eau des locomotives au bout du quai, son bras le long de la voie
  f.cyl(0.03, 0.035, 0.04, 8, -0.88, 0.078, 0.04, co); f.cyl(0.014, 0.016, 0.32, 6, -0.88, 0.118, 0.04, co);
  f.add(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 6).rotateZ(PI / 2), -0.79, 0.44, 0.04, co); f.cyl(0.012, 0.008, 0.05, 6, -0.69, 0.39, 0.04, IRON);
  // les voyageurs : la dame à l'ombrelle, le monsieur en haut-de-forme et sa malle, la nourrice et l'enfant ; le chef de
  // gare au drapeau rouge au bord du quai ; le crieur de journaux
  traveller(f, -0.5, -0.06, 0.1, 0x8a5a8a, null, { hat: 'brim', hatColor: 0x4a3426 });
  f.cyl(0.003, 0.003, 0.08, 4, -0.47, 0.2, -0.06, 0x2a2a2a); f.cone(0.045, 0.025, 8, -0.47, 0.28, -0.06, 0xf2c8d8);
  traveller(f, -0.3, -0.1, -0.2, 0x2a2a30, 0x6a4a2a, { hat: 'top', hatColor: 0x1e1e22 });
  traveller(f, -0.08, -0.04, 0.3, 0x3a5a7a, null, { hat: 'brim', hatColor: 0xe8e0d0 });
  person(f, -0.02, -0.02, 0.3, 0xd84a3e, { y: 0.078, hat: 'cap', hatColor: 0xd84a3e, arms: 'up' });
  person(f, 0.36, 0.08, -PI / 2, 0x1e2a48, { y: 0.078, hat: 'cap', hatColor: 0x1e2a48, arms: 'one' }); f.box(0.004, 0.03, 0.03, 0.35, 0.29, 0.1, 0xd84a3e);
  person(f, -0.72, -0.12, 0.6, 0x6a5a48, { y: 0.078, hat: 'cap', hatColor: 0x4a3a2a, arms: 'front' }); f.box(0.05, 0.004, 0.04, -0.68, 0.19, -0.09, WHITE);
  // le chariot à bagages, les malles, le chien ; bancs et panneau du quai
  f.box(0.14, 0.012, 0.08, 0.14, 0.1, -0.12, C.wood); for (const s of [-1, 1]) f.cyl(0.02, 0.02, 0.008, 8, 0.14 + s * 0.05, 0.078, -0.12, IRON);
  for (const [x, c] of [[0.11, 0x8a5a3a], [0.18, 0x4a6aa8], [0.14, 0x6a3a2a]] as [number, number][]) f.box(0.05, 0.035, 0.04, x, 0.112 + (x === 0.14 ? 0.035 : 0), -0.12, c);
  f.box(0.05, 0.022, 0.016, -0.2, 0.1, 0.02, 0xc8a070); f.box(0.018, 0.02, 0.016, -0.17, 0.12, 0.02, 0xc8a070);
  bench(f, -0.62, -0.17, 0, co);
  f.box(0.01, 0.2, 0.01, 0.5, 0.078, 0.06, co); f.box(0.18, 0.06, 0.012, 0.5, 0.26, 0.06, WHITE); f.box(0.14, 0.02, 0.014, 0.5, 0.28, 0.06, co);
  // le quai d'en face : l'abri de bois, le banc, deux voyageurs, les becs de gaz, l'affiche
  for (const x of [-0.5, -0.1]) f.cyl(0.01, 0.012, 0.22, 6, x, 0.078, 0.84, co);
  f.add(new THREE.BoxGeometry(0.5, 0.014, 0.22), -0.3, 0.31, 0.78, 0x8a5a44, false, 0, -0.18);
  for (let k = 0; k < 4; k++) f.box(0.46, 0.03, 0.008, -0.3, 0.1 + k * 0.045, 0.87, dk(C.wood, 0.95 + (k % 2) * 0.08));
  bench(f, -0.3, 0.82, PI, co);
  traveller(f, -0.36, 0.8, PI, 0x6a3a5a, null, { y: 0.06 }); traveller(f, -0.22, 0.78, PI, 0x4a6a4a, 0x6a4a2a, { hat: 'brim', hatColor: 0x3a3a30 });
  for (const x of [-0.84, 0.2]) lamp(f, x, 0.8, 0.078, 0.28, co, true);
  f.box(0.12, 0.08, 0.006, 0.4, 0.14, 0.88, 0xe8d8b0); f.box(0.08, 0.03, 0.004, 0.4, 0.16, 0.876, 0xd84a3e);
  for (const x of [-0.9, 0.9]) lamp(f, x, 0.02, 0.078, 0.3, co, true);
  // la cour : le fiacre, son cheval et son cocher ; les bacs de fleurs ; le poteau du télégraphe ; un arbre sur le côté
  const fx = -0.4, fz = -0.86;
  f.box(0.14, 0.08, 0.1, fx, 0.04, fz, 0x2c3e3a); f.box(0.15, 0.012, 0.11, fx, 0.12, fz, 0x1e1e22);
  for (const x of [fx - 0.05, fx + 0.05]) for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 8).rotateX(PI / 2), x, 0.035, fz + s * 0.055, 0x2a2a2e);
  const hz = f.sub(fx - 0.2, fz, PI);
  hz.box(0.13, 0.06, 0.055, 0, 0.06, 0, 0x6a4a34); hz.box(0.035, 0.06, 0.04, 0.075, 0.09, 0, 0x6a4a34); hz.box(0.05, 0.025, 0.032, 0.1, 0.13, 0, 0x6a4a34);
  for (const dx of [-0.05, 0.05]) for (const s of [-1, 1]) hz.box(0.014, 0.06, 0.014, dx, 0, s * 0.018, 0x4a3426);
  person(f, fx + 0.04, fz, PI / 2, 0x2a2a30, { y: 0.06, hat: 'top', hatColor: 0x1e1e22 });
  for (const x of [-0.9, 0.12]) { f.box(0.14, 0.04, 0.05, x, 0, -0.28, C.wood); for (let k = 0; k < 4; k++) f.ball(0.018, x - 0.045 + k * 0.03, 0.05, -0.28, [0xf2c8d8, 0xf2e2a0, 0xd84a3e, 0xb8a0e0][k], false, 1, 0.8, 1); }
  f.cyl(0.008, 0.01, 0.7, 5, 0.95, 0, -0.95, C.darkwood); f.box(0.12, 0.008, 0.008, 0.95, 0.66, -0.95, C.darkwood);
  for (const s of [-1, 1]) f.box(0.008, 0.016, 0.008, 0.95 + s * 0.05, 0.672, -0.95, 0xe8e8e0);
  tree(f, -0.9, -0.62, 1.1);
  for (const [x, z] of [[-0.96, -0.4], [0.96, -0.3], [-0.2, -0.97]]) f.cone(0.024, 0.05, 4, x, 0, z, GRASS);
  // le mât au pavillon du village sur le pignon (immobile)
  f.cyl(0.005, 0.007, 0.2, 5, bx - 0.26, BH + 0.05, bz, IRON); f.box(0.004, 0.07, 0.11, bx - 0.26, BH + 0.18, bz + 0.055, TEAM_FLAG);
}

/** Époque moderne : la gare de béton et de verre */
function age4(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), ACC = [0x2f6fb0, 0xd84a3e, 0x2f8a5a][v], CONC = 0xd8d6d0, crew = CREW[4];
  // la cour de l'autre côté : asphalte, places de parking, trottoir
  f.box(1.94, 0.004, 0.76, 0, -0.004, -0.6, 0x6a6e74);
  for (let k = 0; k < 4; k++) f.box(0.006, 0.002, 0.18, 0.18 + k * 0.2, 0, -0.88, WHITE);
  f.box(1.94, 0.012, 0.1, 0, -0.004, -0.27, 0xc4c2bc);
  track(f, 4); quais(f, 0xc8c4bc, 0xf2c84b);
  for (let k = 0; k < 24; k++) f.box(0.03, 0.002, 0.012, -0.92 + k * 0.08, 0.078, 0.11, 0xe8e4dc);
  // le bâtiment : socle vitré allumé, bandeau de béton, toit plat débordant ; le bloc des bureaux et son enseigne verticale
  const bx = -0.28, bz = -0.55, BW = 1.0, BD = 0.4, BH = 0.28, zf = bz + BD / 2;
  f.box(BW, BH, BD, bx, 0, bz, CONC);
  f.box(BW - 0.04, 0.17, 0.006, bx, 0.078, zf + 0.002, GLASS, true);
  for (let k = 0; k <= 10; k++) f.box(0.01, 0.17, 0.01, bx - BW / 2 + 0.02 + k * (BW - 0.04) / 10, 0.078, zf + 0.005, 0x5d6878);
  f.box(BW + 0.08, 0.03, BD + 0.1, bx, BH, bz + 0.02, 0xe8e6e0); f.box(BW + 0.08, 0.008, 0.006, bx, BH + 0.012, zf + 0.072, ACC);
  for (const k of [0, 1]) f.box(0.12, 0.16, 0.008, bx + 0.12 + k * 0.13, 0.078, zf + 0.008, 0x3a4a5a);
  const ox = -0.78, oz = -0.66;
  f.box(0.3, 0.66, 0.3, ox, 0, oz, CONC);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) f.box(0.07, 0.07, 0.006, ox - 0.09 + k * 0.09, 0.3 + r * 0.09, oz + 0.152, H(r, k + v) < 0.6 ? LIT : GLASS, H(r, k + v) < 0.6);
  f.box(0.32, 0.03, 0.32, ox, 0.66, oz, 0xb8b6b0);
  f.box(0.06, 0.4, 0.02, ox + 0.17, 0.24, oz + 0.12, ACC); for (let k = 0; k < 4; k++) f.box(0.04, 0.06, 0.006, ox + 0.17, 0.27 + k * 0.09, oz + 0.132, WHITE, true);
  // la grande horloge en façade, l'enseigne du hall
  f.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 16).rotateX(PI / 2), ox, 0.5, oz + 0.16, WHITE);
  f.box(0.004, 0.044, 0.004, ox, 0.5, oz + 0.168, 0x2a2a2a); f.box(0.03, 0.004, 0.004, ox + 0.012, 0.5, oz + 0.168, 0x2a2a2a);
  f.box(0.4, 0.05, 0.012, bx + 0.25, BH - 0.06, zf + 0.01, ACC); f.box(0.34, 0.02, 0.004, bx + 0.25, BH - 0.045, zf + 0.017, WHITE, true);
  // l'auvent en papillon au-dessus du quai, sur ses poteaux en V, et le panneau au nom de la gare qui y pend
  const MY = 0.34;
  for (let i = 0; i < 4; i++) { const x = -0.72 + i * 0.44; f.cyl(0.012, 0.014, MY - 0.078, 6, x, 0.078, -0.04, 0x8a96a2); for (const s of [-1, 1]) f.tube([x, MY - 0.05, -0.04], [x, MY, -0.04 + s * 0.12], 0.006, 0x8a96a2, false, 4); }
  for (const s of [-1, 1]) f.add(new THREE.BoxGeometry(1.6, 0.014, 0.18), -0.06, MY + 0.012, -0.04 + s * 0.09, 0xdde4ea, false, 0, -s * 0.12);
  f.box(1.6, 0.012, 0.012, -0.06, MY - 0.008, 0.14, ACC);
  for (const x of [-0.4, 0.28]) { f.box(0.004, 0.04, 0.004, x, MY - 0.04, 0.05, 0x5d6878); f.box(0.24, 0.05, 0.01, x, MY - 0.09, 0.05, ACC); f.box(0.2, 0.016, 0.004, x, MY - 0.072, 0.056, WHITE, true); }
  for (let k = 0; k < 4; k++) f.box(0.05, 0.008, 0.03, -0.7 + k * 0.44 + 0.2, MY - 0.004, -0.04, LIT, true);
  // l'escalier du passage souterrain, sur chaque quai, ses murets et son panneau
  for (const z of [-0.08, 0.74]) {
    f.box(0.26, 0.006, 0.11, 0.76, 0.074, z, 0x2a2e34);
    for (let k = 0; k < 4; k++) f.box(0.05, 0.004, 0.1, 0.66 + k * 0.06, 0.075 - k * 0.0, z, 0x5a5e64);
    for (const s of [-1, 1]) f.box(0.26, 0.05, 0.012, 0.76, 0.078, z + s * 0.06, 0xb8b6b0);
    f.box(0.012, 0.012, 0.012, 0.88, 0.13, z, 0x5d6878); f.box(0.06, 0.04, 0.008, 0.88, 0.14, z + 0.012, ACC); f.box(0.03, 0.02, 0.004, 0.88, 0.15, z + 0.018, WHITE, true);
  }
  // le tableau des départs, les automates, la poubelle, les sièges de plastique
  f.box(0.01, 0.12, 0.01, 0.48, 0.078, -0.12, 0x5d6878); f.box(0.22, 0.08, 0.014, 0.48, 0.2, -0.12, 0x2e3c48);
  for (let k = 0; k < 3; k++) f.box(0.18, 0.012, 0.004, 0.48, 0.215 + k * 0.02, -0.112, 0xffb84a, true);
  f.box(0.06, 0.15, 0.05, -0.08, 0.078, -0.18, 0xd8553c); f.box(0.04, 0.03, 0.006, -0.08, 0.17, -0.152, 0x9de0ff, true);
  f.box(0.07, 0.17, 0.05, 0.0, 0.078, -0.18, 0x3a4a5a); f.box(0.05, 0.1, 0.006, 0.0, 0.11, -0.152, LIT, true);
  f.cyl(0.018, 0.016, 0.05, 6, 0.6, 0.078, -0.16, 0x4fa860);
  for (const x of [-0.6, -0.36]) { for (let k = 0; k < 3; k++) { f.box(0.04, 0.008, 0.04, x - 0.045 + k * 0.045, 0.12, -0.17, 0xf28a3c); f.box(0.04, 0.04, 0.006, x - 0.045 + k * 0.045, 0.128, -0.19, 0xf28a3c); } f.box(0.14, 0.04, 0.01, x, 0.078, -0.17, 0x5d6878); }
  // le kiosque à journaux sur le quai d'en face, l'abri vitré, les bancs, les lampadaires, la publicité
  f.box(0.16, 0.16, 0.12, 0.36, 0.078, 0.78, 0x2f8a5a); f.box(0.18, 0.02, 0.14, 0.36, 0.238, 0.78, 0xe8e4dc); f.box(0.12, 0.06, 0.006, 0.36, 0.13, 0.717, 0xf2e8d0, true);
  for (let k = 0; k < 3; k++) f.box(0.03, 0.04, 0.006, 0.31 + k * 0.05, 0.14, 0.714, [0xd84a3e, 0x3a6ab8, 0xf2c23a][k]);
  f.box(0.5, 0.012, 0.2, -0.3, 0.33, 0.78, 0xdde4ea); for (const x of [-0.53, -0.07]) f.box(0.012, 0.24, 0.012, x, 0.078, 0.86, 0x5d6878);
  f.box(0.46, 0.18, 0.006, -0.3, 0.1, 0.875, GLASS, true);
  bench(f, -0.3, 0.8, PI, 0x8a96a2);
  traveller(f, -0.38, 0.8, PI, 0x3a6ab8, null, { y: 0.06 }); traveller(f, -0.66, 0.7, PI - 0.3, 0x4a4a52, 0x2a2a2e, { arms: 'front' });
  for (const x of [-0.86, 0.06, 0.84]) lamp(f, x, 0.66, 0.078, 0.3, 0x5d6878, false);
  for (const x of [-0.86, 0.06]) lamp(f, x, 0.0, 0.078, 0.3, 0x5d6878, false);
  f.box(0.2, 0.12, 0.012, 0.62, 0.1, 0.88, 0x2e3c48); f.box(0.18, 0.1, 0.004, 0.62, 0.11, 0.874, [0xf2c23a, 0x5ac0e0, 0xe88aa8][v], true);
  // les voyageurs : l'homme pressé à la mallette, la routarde, la mère et sa poussette, le contrôleur ; l'agent d'entretien
  traveller(f, -0.5, -0.02, 0.2, 0x2a2a2e, 0x3c3c40, { arms: 'one' });
  traveller(f, -0.18, -0.06, -0.3, 0x4fa860, null); f.box(0.046, 0.07, 0.03, -0.18, 0.16, -0.09, 0xd84a3e);
  traveller(f, 0.14, -0.02, 0.4, 0xd8786c, null, { arms: 'front' });
  f.box(0.06, 0.04, 0.09, 0.2, 0.1, 0.04, 0x3a6ab8); for (const s of [-1, 1]) f.cyl(0.014, 0.014, 0.006, 8, 0.2 + s * 0.025, 0.078, 0.04, IRON);
  person(f, 0.34, 0.06, -PI / 2, 0x1e2a48, { y: 0.078, hat: 'cap', hatColor: 0x1e2a48, arms: 'one' });
  mason(K, f, -0.86, -0.12, 0.6, crew.body[3], 0.4, 0.078, 'none');
  f.box(0.06, 0.07, 0.05, -0.78, 0.078, -0.16, 0x4fa860); f.box(0.004, 0.1, 0.004, -0.82, 0.078, -0.1, C.wood);
  // la cour : l'abribus, le bus qui attend, le taxi, les voitures garées, les vélos, les arbres en bac
  f.box(0.3, 0.012, 0.12, 0.62, 0.22, -0.9, 0xdde4ea); f.box(0.3, 0.2, 0.006, 0.62, 0.02, -0.96, GLASS, true); f.box(0.012, 0.2, 0.012, 0.48, 0.02, -0.9, 0x5d6878);
  traveller(f, 0.6, -0.88, 0, 0x8a5a8a, null, { y: 0.0 });
  car(f, 0.2, -0.7, 0, 0xf2c23a); f.box(0.04, 0.012, 0.02, 0.2, 0.112, -0.7, WHITE, true);
  car(f, 0.2, -0.88, PI / 2, 0x3a6ab8); car(f, 0.4, -0.88, PI / 2, 0xd8d8d8);
  for (let k = 0; k < 4; k++) { const x = -0.12 + k * 0.06; for (const s of [-1, 1]) f.add(new THREE.TorusGeometry(0.024, 0.005, 3, 8).rotateY(PI / 2), x, 0.026, -0.82 + s * 0.035, 0x3c3c40); f.box(0.006, 0.006, 0.07, x, 0.04, -0.82, [0xd8553c, 0x3c7fd8, 0x4fa860, 0xf2c23a][k]); }
  for (const [x, z] of [[-0.94, -0.32], [0.94, -0.32]]) { f.box(0.1, 0.06, 0.1, x, 0, z, 0x8a8f96); f.ball(0.07, x, 0.12, z, LEAF, false, 1, 0.85, 1); }
  f.cyl(0.006, 0.008, 0.36, 5, 0.94, 0, -0.56, 0x9aa3ad); f.box(0.004, 0.08, 0.13, 0.94, 0.28, -0.495, TEAM_FLAG);
  // seconde passe : le toit des bureaux (machinerie, antenne), les fenêtres du flanc, le bus derrière la gare, l'horloge du
  // quai, les bandes podotactiles, les bacs de fleurs et le distributeur du quai d'en face, le pigeon, le garçon au ballon
  f.box(0.12, 0.06, 0.1, ox - 0.05, 0.69, oz - 0.04, 0x9aa3ad); f.cyl(0.004, 0.004, 0.2, 4, ox + 0.08, 0.69, oz - 0.08, 0x8a8f96); f.box(0.012, 0.012, 0.012, ox + 0.08, 0.89, oz - 0.08, 0xff4a3a, true);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) f.box(0.006, 0.07, 0.07, ox + 0.152, 0.3 + r * 0.09, oz - 0.06 + k * 0.1, H(r + 5, k + v) < 0.5 ? LIT : GLASS, H(r + 5, k + v) < 0.5);
  f.box(0.5, 0.11, 0.1, -0.42, 0.02, -0.89, ACC); f.box(0.46, 0.045, 0.102, -0.42, 0.07, -0.89, 0x9fc4dc); f.box(0.5, 0.012, 0.1, -0.42, 0.13, -0.89, WHITE);
  for (const x of [-0.6, -0.24]) for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 8).rotateX(PI / 2), x, 0.022, -0.89 + s * 0.05, 0x2a2a2e);
  f.box(0.006, 0.08, 0.006, -0.2, MY - 0.08, -0.04, 0x5d6878); f.add(new THREE.CylinderGeometry(0.036, 0.036, 0.024, 12).rotateX(PI / 2), -0.2, MY - 0.11, -0.04, 0x2e3c48);
  for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 12).rotateX(PI / 2), -0.2, MY - 0.11, -0.04 + s * 0.013, WHITE, true);
  f.box(1.94, 0.003, 0.03, 0, 0.078, 0.57, 0xe8e4dc);
  for (const x of [-0.84, 0.18, 0.86]) { f.box(0.1, 0.05, 0.06, x, 0.078, 0.86, 0x8a8f96); for (let k = 0; k < 3; k++) f.ball(0.022, x - 0.03 + k * 0.03, 0.135, 0.86, [0xd84a3e, 0xf2c23a, 0xf28ab8][(k + v) % 3], false, 1, 0.8, 1); }
  f.box(0.07, 0.17, 0.05, 0.62, 0.078, 0.66, 0xd8553c); f.box(0.05, 0.06, 0.004, 0.62, 0.17, 0.633, 0x9de0ff, true);
  f.box(0.06, 0.15, 0.05, 0.07, 0.078, 0.7, 0x3a4a5a); f.box(0.04, 0.08, 0.004, 0.07, 0.11, 0.673, LIT, true);
  traveller(f, 0.46, 0.68, PI + 0.5, 0x6a5a8a, 0xd8553c, { arms: 'front' });
  person(f, -0.1, 0.72, PI - 0.4, 0xf2c23a, { y: 0.078, hat: 'cap', hatColor: 0xd84a3e, arms: 'up' }); f.ball(0.02, -0.12, 0.3, 0.7, WHITE);
  f.box(0.018, 0.016, 0.012, 0.26, 0.09, 0.66, 0x8a8f96); f.box(0.01, 0.01, 0.01, 0.272, 0.1, 0.66, 0x6a7280);
}

/** Âge futuriste : la gare à grande vitesse */
function age5(p: Parts, K: ModelKit, v: number) {
  const f = new Fr(p), ne = NEON[v], ne2 = NEON[(v + 1) % 3], PEARL = 0xe8ecf0, DARK = 0x2a3040;
  // la place de l'autre côté : dalle claire, pelouse, joints lumineux
  f.box(1.94, 0.004, 0.78, 0, -0.004, -0.6, 0xdfe4e8);
  f.box(0.6, 0.006, 0.3, 0.6, -0.002, -0.82, GRASS);
  track(f, 5); quais(f, PEARL, ne);
  // les portes palières de verre au bord du quai, leurs montants et leur liseré
  for (let k = 0; k < 9; k++) {
    const x = -0.84 + k * 0.21;
    f.box(0.02, 0.12, 0.014, x, 0.078, 0.12, WHITE);
    if (k < 8) { f.box(0.16, 0.1, 0.004, x + 0.105, 0.078, 0.12, 0x9fd0e4, true); f.box(0.16, 0.004, 0.008, x + 0.105, 0.19, 0.12, ne, 'neon'); }
  }
  // la grande voûte blanche : ses arcs, sa couverture, son liseré lumineux
  const VY = 0.4, VR = 0.5, vz = -0.32;
  f.add(new THREE.CylinderGeometry(VR, VR, 1.84, 14, 1, true, PI / 2 - 0.95, 1.9).rotateZ(PI / 2).scale(1, 0.7, 1), 0, VY - VR * 0.7 * Math.cos(0.95) + 0.06, vz, WHITE);
  for (let k = 0; k < 5; k++) {
    const x = -0.88 + k * 0.44, g = f.sub(x, vz, PI / 2);
    g.add(new THREE.TorusGeometry(VR + 0.01, 0.012, 3, 14, 1.9).rotateZ(PI / 2 - 0.95).scale(1, 0.7, 1), 0, VY - VR * 0.7 * Math.cos(0.95) + 0.06, 0, PEARL);
    for (const s of [-1, 1]) f.cyl(0.012, 0.018, VY + 0.04 - 0.078, 6, x, 0.078 * (s > 0 ? 1 : 0), vz + s * VR * Math.sin(0.95), PEARL);
  }
  f.box(1.84, 0.006, 0.006, 0, VY + 0.04, vz + VR * Math.sin(0.95), ne, 'neon');
  // le hall vitré sous la voûte, au fond : verre allumé, toit planté, porte, tableau des départs en lumière
  const hx = -0.3, hz = -0.62, HW = 1.1, HD = 0.3, HH = 0.22;
  f.box(HW, HH, HD, hx, 0, hz, DARK);
  f.box(HW - 0.04, 0.17, 0.006, hx, 0.03, hz + HD / 2 + 0.002, 0x7aa8c8, true);
  for (let k = 0; k <= 10; k++) f.box(0.008, 0.18, 0.008, hx - HW / 2 + 0.02 + k * (HW - 0.04) / 10, 0.025, hz + HD / 2 + 0.005, WHITE);
  f.box(HW + 0.02, 0.02, HD + 0.02, hx, HH, hz, WHITE);
  for (let k = 0; k < 8; k++) f.ball(0.03, hx - 0.45 + k * 0.13, HH + 0.03, hz + (k % 2 ? 0.05 : -0.05), k % 3 ? LEAF : 0x5a8a3a, false, 1, 0.6, 1);
  f.box(0.26, 0.11, 0.01, 0.35, 0.12, -0.14, DARK); for (let k = 0; k < 4; k++) f.box(0.22, 0.012, 0.004, 0.35, 0.14 + k * 0.02, -0.134, [ne, LIT, ne2, LIT][k], 'neon');
  f.box(0.012, 0.04, 0.012, 0.35, 0.078, -0.14, 0xc4cad2);
  // le totem de lumière qui signale la gare : fût blanc, anneaux, l'enseigne en haut
  const tx = 0.84, tz = -0.6;
  f.cyl(0.05, 0.07, 1.1, 6, tx, 0, tz, PEARL);
  for (const y of [0.3, 0.6, 0.9]) f.add(new THREE.TorusGeometry(0.07, 0.008, 3, 12).rotateX(PI / 2), tx, y, tz, ne, 'neon');
  f.box(0.2, 0.12, 0.03, tx, 1.06, tz, DARK); f.box(0.16, 0.08, 0.004, tx, 1.08, tz + 0.017, ne, 'neon'); f.box(0.16, 0.08, 0.004, tx, 1.08, tz - 0.017, ne2, 'neon');
  f.cyl(0.004, 0.004, 0.16, 4, tx, 1.18, tz, 0x9aa3ad); f.box(0.016, 0.016, 0.016, tx, 1.34, tz, 0xff4a5a, true);
  // le drone qui tourne au-dessus de la voûte
  const dp = f.w(0, 0.74, vz), dr = f.on(K.turn(dp, [0, 1, 0], 0.35), dp);
  dr.box(0.06, 0.02, 0.06, 0.5, 0.74, vz, WHITE); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dr.cyl(0.018, 0.018, 0.003, 8, 0.5 + a * 0.035, 0.755, vz + b * 0.035, ne, 'neon');
  // les voyageurs sur le quai, la famille, le robot porteur, le robot qui lave le quai, la technicienne
  traveller(f, -0.62, -0.04, 0.1, 0x8a5ad8, 0xf2f4f6);
  traveller(f, -0.42, -0.08, -0.2, WHITE, null, { arms: 'one' });
  traveller(f, -0.08, -0.02, 0.3, 0xd84a8a, 0x3a6ab8);
  person(f, 0.0, -0.06, 0.3, 0x4fa860, { y: 0.078, hat: 'none', arms: 'up' });
  traveller(f, 0.54, -0.04, -0.4, 0x3a4250, null, { arms: 'front' }); f.box(0.03, 0.02, 0.004, 0.52, 0.19, -0.01, ne, 'neon');
  f.box(0.08, 0.05, 0.1, 0.24, 0.09, -0.1, 0xc8ced6); f.box(0.07, 0.006, 0.09, 0.24, 0.14, -0.1, ne, 'neon'); f.box(0.04, 0.05, 0.026, 0.24, 0.146, -0.1, 0xd84a3e);
  f.cyl(0.04, 0.045, 0.024, 10, -0.86, 0.078, -0.12, WHITE); f.cyl(0.03, 0.03, 0.004, 10, -0.86, 0.102, -0.12, ne2, 'neon');
  mason(K, f, 0.74, -0.06, -PI / 2, 0xf2f4f6, 0.5, 0.078, 'none');
  f.box(0.06, 0.08, 0.04, 0.82, 0.078, -0.12, DARK); f.box(0.04, 0.04, 0.004, 0.82, 0.12, -0.099, ne, 'neon');
  // le quai d'en face : l'abri de verre au liseré lumineux, le banc, les bornes, les voyageurs
  f.box(0.6, 0.012, 0.18, -0.3, 0.33, 0.78, WHITE); f.box(0.6, 0.004, 0.006, -0.3, 0.336, 0.69, ne, 'neon');
  for (const x of [-0.58, -0.02]) f.box(0.012, 0.25, 0.012, x, 0.078, 0.85, WHITE);
  f.box(0.56, 0.2, 0.006, -0.3, 0.1, 0.87, 0x9fd0e4, true);
  bench(f, -0.3, 0.8, PI, WHITE);
  traveller(f, -0.36, 0.8, PI, 0x3a6ab8, null, { y: 0.06 }); traveller(f, 0.3, 0.72, PI + 0.3, 0xf2c23a, 0x2a3040);
  for (const x of [-0.84, 0.1, 0.6]) { f.cyl(0.012, 0.014, 0.08, 6, x, 0.078, 0.84, WHITE); f.cyl(0.013, 0.013, 0.012, 6, x, 0.158, 0.84, ne, 'neon'); }
  f.box(0.2, 0.12, 0.012, 0.84, 0.12, 0.86, DARK); f.box(0.18, 0.1, 0.004, 0.84, 0.13, 0.853, ne2, 'neon');
  // la place : la navette autonome qui attend, la borne, les arbres, les bancs courbes, le mât au pavillon du village
  const sx = -0.6, sz = -0.88;
  f.box(0.28, 0.1, 0.12, sx, 0.02, sz, WHITE); f.box(0.24, 0.06, 0.124, sx, 0.06, sz, 0x7aa8c8, true); f.box(0.28, 0.006, 0.124, sx, 0.034, sz, ne, 'neon');
  for (const x of [sx - 0.09, sx + 0.09]) for (const s of [-1, 1]) f.add(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateX(PI / 2), x, 0.022, sz + s * 0.06, 0x2a2a2e);
  traveller(f, sx + 0.22, sz + 0.02, PI / 2, 0xd8a84a, 0x3a6ab8, { y: 0 });
  for (const x of [0.4, 0.62, 0.84]) tree(f, x, -0.84, 0.9, LEAF);
  f.add(new THREE.TorusGeometry(0.1, 0.018, 3, 8, PI).rotateX(-PI / 2), 0.2, 0.04, -0.82, WHITE);
  for (let k = 0; k < 3; k++) { f.box(0.05, 0.006, 0.1, -0.06 + k * 0.07, 0.02, -0.86, 0xc4cad2); f.box(0.006, 0.05, 0.006, -0.06 + k * 0.07, 0.02, -0.82, [ne, ne2, LIT][k], 'neon'); }
  f.cyl(0.006, 0.008, 0.4, 5, -0.94, 0, -0.32, 0xc4cad2); f.box(0.004, 0.08, 0.13, -0.94, 0.32, -0.255, TEAM_FLAG);
  // seconde passe : l'écran du quai d'en face lisible des deux côtés, les bacs plantés, le café sous la voûte et ses
  // tabourets, les flèches de lumière au sol, le distributeur, le chat, le second drone posé sur le hall
  f.box(0.18, 0.1, 0.004, 0.84, 0.13, 0.867, ne2, 'neon');
  for (const x of [-0.84, 0.36]) { f.box(0.1, 0.06, 0.1, x, 0.078, 0.66, WHITE); f.ball(0.06, x, 0.18, 0.66, LEAF, false, 1, 1.1, 1); f.cyl(0.006, 0.008, 0.06, 4, x, 0.138, 0.66, C.darkwood); }
  f.box(0.2, 0.12, 0.1, -0.78, 0.078, -0.48, WHITE); f.box(0.2, 0.04, 0.004, -0.78, 0.16, -0.428, ne2, 'neon'); f.box(0.22, 0.012, 0.12, -0.78, 0.2, -0.48, ne, 'neon');
  for (const x of [-0.84, -0.72]) { f.cyl(0.004, 0.004, 0.05, 4, x, 0.078, -0.36, 0xc4cad2); f.cyl(0.016, 0.016, 0.008, 8, x, 0.128, -0.36, ne); }
  traveller(f, -0.66, -0.32, -PI / 2 - 0.4, 0xf2c23a, null, { arms: 'front' }); f.cyl(0.008, 0.008, 0.016, 6, -0.7, 0.19, -0.34, WHITE);
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) f.box(0.04, 0.002, 0.008, -0.3 + k * 0.2 + s * 0.014, 0.079, -0.18, ne, 'neon', 0, s * 0.7 + PI / 2);
  f.box(0.07, 0.16, 0.05, 0.14, 0.078, 0.66, DARK); f.box(0.05, 0.08, 0.004, 0.14, 0.12, 0.633, ne, 'neon'); f.box(0.07, 0.01, 0.05, 0.14, 0.238, 0.66, WHITE);
  f.box(0.04, 0.02, 0.016, 0.62, 0.09, 0.84, 0x3a3a40); f.box(0.018, 0.018, 0.016, 0.645, 0.1, 0.84, 0x3a3a40); f.box(0.004, 0.024, 0.004, 0.598, 0.1, 0.84, 0x3a3a40);
  f.box(0.07, 0.02, 0.07, 0.1, 0.24, -0.62, WHITE); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.cyl(0.02, 0.02, 0.003, 8, 0.1 + a * 0.042, 0.262, -0.62 + b * 0.042, ne2, 'neon');
  traveller(f, 0.36, 0.76, PI - 0.2, 0x8a5ad8, 0xf2f4f6);
}

/** Version de loin : les grandes masses */
function far(q: Parts, age: number, v: number) {
  const f = new Fr(q);
  f.box(1.96, 0.012, 0.36, 0, -0.008, 0.34, BALLAST);
  if (age === 3) {
    f.box(1.94, 0.078, 0.38, 0, 0, -0.03, STONE); f.box(1.94, 0.078, 0.32, 0, 0, 0.74, STONE);
    const BR = [0xb4685c, 0xa86048, 0xb87a5c][v];
    f.box(0.6, 0.5, 0.36, -0.36, 0, -0.53, BR); f.gable(0.64, 0.2, 0.4, -0.36, 0.5, -0.53, C.slate);
    f.box(0.48, 0.3, 0.3, 0.18, 0, -0.5, BR); f.gable(0.52, 0.14, 0.34, 0.18, 0.3, -0.5, C.slate);
    f.box(0.4, 0.26, 0.36, 0.74, 0, -0.62, dk(RAIL_CO[v], 1.6)); f.gable(0.46, 0.12, 0.42, 0.74, 0.26, -0.62, 0x8a6a50);
    f.box(1.3, 0.02, 0.34, -0.2, 0.35, -0.06, 0xa8c4cc);
    f.box(0.12, 0.1, 0.86, 0.78, 0.4, 0.28, RAIL_CO[v]);
  } else if (age === 4) {
    f.box(1.94, 0.078, 0.38, 0, 0, -0.03, 0xc8c4bc); f.box(1.94, 0.078, 0.32, 0, 0, 0.74, 0xc8c4bc);
    f.box(1.0, 0.28, 0.4, -0.28, 0, -0.55, 0xd8d6d0); f.box(0.96, 0.17, 0.01, -0.28, 0.078, -0.35, GLASS, true);
    f.box(0.3, 0.68, 0.3, -0.78, 0, -0.66, 0xd8d6d0);
    f.box(1.6, 0.02, 0.36, -0.06, 0.34, -0.04, 0xdde4ea); f.box(0.5, 0.02, 0.2, -0.3, 0.33, 0.78, 0xdde4ea);
  } else {
    f.box(1.94, 0.078, 0.38, 0, 0, -0.03, 0xe8ecf0); f.box(1.94, 0.078, 0.32, 0, 0, 0.74, 0xe8ecf0);
    f.add(new THREE.CylinderGeometry(0.5, 0.5, 1.84, 6, 1, true, PI / 2 - 0.95, 1.9).rotateZ(PI / 2).scale(1, 0.7, 1), 0, 0.4 - 0.35 * Math.cos(0.95) + 0.06, -0.32, WHITE);
    f.box(1.1, 0.22, 0.3, -0.3, 0, -0.62, 0x2a3040); f.box(1.06, 0.17, 0.01, -0.3, 0.03, -0.46, 0x7aa8c8, true);
    f.cyl(0.06, 0.07, 1.1, 4, 0.84, 0, -0.6, 0xe8ecf0); f.box(0.2, 0.12, 0.04, 0.84, 1.06, -0.6, NEON[v], 'neon');
    f.box(0.6, 0.02, 0.18, -0.3, 0.33, 0.78, WHITE);
  }
}

/** La petite gare des âges 3 à 5 et sa version de loin si le kit la prend */
export function stationModel(p: Parts, age: number, K: ModelKit, v = 0) {
  const a = Math.min(5, Math.max(3, age)), vv = ((v % 3) + 3) % 3;
  if (a === 3) age3(p, K, vv); else if (a === 4) age4(p, K, vv); else age5(p, K, vv);
  if (K.far) far(K.far(), a, vv);
}
